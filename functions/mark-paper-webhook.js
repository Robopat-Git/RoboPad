/**
 * RoboPad Tutor Portal — Offline Paper Marking Webhook (serverless scaffold)
 *
 * Deploy as a Firebase Cloud Function (Node.js 20, 2nd gen) or adapt to a
 * Cloudflare Worker / Vercel Function. This is a SCAFFOLD: fill in the
 * forwarding targets and secrets before deploying.
 *
 * Flow
 *   1. The portal uploads pages to the private temporary path
 *        temp-uploads/{studentId}/{submissionId}/{fileName}
 *      and creates students/{studentId}/submissions/{submissionId}
 *      (metadata only, status: "uploaded", imagesDeleted: false).
 *   2. The portal POSTs the submission metadata to this HTTPS endpoint
 *      (webhookUrl in js/firebase-config.js) with the user's Firebase ID token.
 *   3. This function verifies the caller owns the student, creates short-lived
 *      (15-minute) signed read URLs, and forwards them to:
 *        Phase 1 — TUTOR_BOT_WEBHOOK_URL   (Zofie's Tutor marks & analyses)
 *        Phase 2 — VISION_AI_ENDPOINT_URL  (dedicated serverless Vision-AI marker)
 *      Set MARKING_PHASE=1 or 2.
 *   4. The marker returns structured JSON only (assessment, topicMastery,
 *      followUpQuestions). ONLY that structured data is written to Firestore.
 *   5. In a finally block, every object under the submission prefix is deleted
 *      and the submission is flagged imagesDeleted: true with imagesDeletedAt.
 *
 * If the marker works asynchronously, it calls back POST /complete with the
 * structured result; the same guaranteed purge runs there. Even if every worker
 * crashes, storage-lifecycle.json deletes anything left under temp-uploads/
 * after 1 day.
 *
 * Required packages: firebase-admin, firebase-functions
 * Secrets / env: MARKING_PHASE, TUTOR_BOT_WEBHOOK_URL, VISION_AI_ENDPOINT_URL,
 *                MARKING_SHARED_SECRET
 */

const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const bucket = admin.storage().bucket();

const SIGNED_URL_TTL_MS = 15 * 60 * 1000;
const MAX_PAGES = 20;

function submissionRef(studentId, submissionId) {
  return db.doc("students/" + studentId + "/submissions/" + submissionId);
}

function prefixFor(studentId, submissionId) {
  return "temp-uploads/" + studentId + "/" + submissionId + "/";
}

function safeId(v) {
  return typeof v === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(v);
}

async function verifyCallerOwnsStudent(req, studentId) {
  const header = req.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return false;
  const decoded = await admin.auth().verifyIdToken(token);
  const snap = await db.doc("students/" + studentId).get();
  if (!snap.exists) return false;
  const s = snap.data();
  return s.ownerUid === decoded.uid || (Array.isArray(s.guardianUids) && s.guardianUids.includes(decoded.uid));
}

async function signedUrlsFor(prefix) {
  const [files] = await bucket.getFiles({ prefix: prefix });
  const expires = Date.now() + SIGNED_URL_TTL_MS;
  const out = [];
  for (const file of files.slice(0, MAX_PAGES + 5)) {
    const [url] = await file.getSignedUrl({ action: "read", expires: expires, version: "v4" });
    out.push({ name: file.name.slice(prefix.length), url: url });
  }
  return out;
}

/** Defence in depth: strip anything that looks like image data before writing. */
function structuredOnly(value) {
  if (Array.isArray(value)) return value.map(structuredOnly);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (/^(image|images|imageData|base64|dataUrl|pages|files)$/i.test(k)) continue;
      if (typeof v === "string" && /^\s*data:(image|application\/pdf)/i.test(v)) continue;
      out[k] = structuredOnly(v);
    }
    return out;
  }
  return value;
}

async function writeStructuredResults(studentId, submissionId, result) {
  const clean = structuredOnly(result || {});
  const a = clean.assessment || clean;
  const assessmentId = a.assessmentId || "assess-" + submissionId;
  const studentDoc = db.doc("students/" + studentId);
  const batch = db.batch();

  batch.set(studentDoc.collection("assessments").doc(assessmentId), {
    assessmentId: assessmentId,
    title: a.paperTitle || a.title || "Offline paper",
    date: a.completedDate || a.date || new Date().toISOString().slice(0, 10),
    type: "offline-paper",
    subject: a.subject || "Maths",
    level: a.level || "Primary 5",
    score: Number(a.score) || 0,
    maxScore: Number(a.maxScore) || 0,
    scorePct: a.maxScore ? Math.round((Number(a.score) / Number(a.maxScore)) * 100) : 0,
    sectionBreakdown: a.sectionBreakdown || {},
    strengths: a.strengths || [],
    focusAreas: a.focusAreas || [],
    mistakePatterns: a.mistakePatterns || [],
    markedBy: a.markedBy || "",
    imagesDeleted: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  const topics = Array.isArray(clean.topicMastery) ? clean.topicMastery : [];
  for (const t of topics) {
    if (!t || !t.topicId) continue;
    const score = Math.max(0, Math.min(100, Math.round(Number(t.masteryScore) || 0)));
    batch.set(studentDoc.collection("topicMastery").doc(t.topicId), {
      topicId: t.topicId,
      paperMasteryScore: score,
      paperStatus: t.status || (score >= 80 ? "strength" : score >= 40 ? "developing" : "focus"),
      paperNote: t.note || "",
      paperAssessedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  const followUps = Array.isArray(clean.followUpQuestions) ? clean.followUpQuestions : [];
  for (const q of followUps) {
    if (!q || !q.prompt) continue;
    const qid = q.questionId || studentDoc.collection("followUpQuestions").doc().id;
    batch.set(studentDoc.collection("followUpQuestions").doc(qid), {
      questionId: qid,
      assessmentId: assessmentId,
      topicId: q.topicId || null,
      title: q.title || "",
      prompt: q.prompt,
      answer: q.answer || "",
      method: q.method || "",
      addedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }

  batch.set(submissionRef(studentId, submissionId), {
    status: "results-saved",
    assessmentId: assessmentId,
    score: Number(a.score) || 0,
    maxScore: Number(a.maxScore) || 0
  }, { merge: true });

  await batch.commit();
  return assessmentId;
}

/** Guaranteed cleanup: delete every raw page for this submission. */
async function purgeRawImages(studentId, submissionId) {
  await bucket.deleteFiles({ prefix: prefixFor(studentId, submissionId) });
  const [left] = await bucket.getFiles({ prefix: prefixFor(studentId, submissionId) });
  await submissionRef(studentId, submissionId).set({
    status: left.length === 0 ? "purged" : "results-saved",
    imagesDeleted: left.length === 0,
    imagesDeletedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

function markerTarget() {
  return process.env.MARKING_PHASE === "2"
    ? process.env.VISION_AI_ENDPOINT_URL
    : process.env.TUTOR_BOT_WEBHOOK_URL;
}

async function forwardToMarker(payload) {
  const target = markerTarget();
  if (!target) throw new Error("No marking target configured.");
  const resp = await fetch(target, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RoboPad-Secret": process.env.MARKING_SHARED_SECRET || ""
    },
    body: JSON.stringify(payload)
  });
  if (!resp.ok) throw new Error("Marker responded with HTTP " + resp.status);
  const text = await resp.text();
  try { return text ? JSON.parse(text) : null; } catch (e) { return null; }
}

exports.markPaperWebhook = onRequest({ region: "asia-southeast1", cors: true }, async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const body = req.body || {};
  const studentId = body.studentId;
  const submissionId = body.submissionId;
  if (!safeId(studentId) || !safeId(submissionId)) {
    return res.status(400).json({ error: "Invalid studentId or submissionId" });
  }

  const isCallback = /\/complete\/?$/.test(req.path || "");
  let purge = true;

  try {
    if (!isCallback) {
      if (!(await verifyCallerOwnsStudent(req, studentId))) {
        purge = false; // never delete another family's files on an unauthorised call
        return res.status(403).json({ error: "Not authorised for this student" });
      }
      await submissionRef(studentId, submissionId).set({ status: "analysing" }, { merge: true });

      const pages = await signedUrlsFor(prefixFor(studentId, submissionId));
      const markerReply = await forwardToMarker({
        studentId: studentId,
        submissionId: submissionId,
        paperTitle: body.paperTitle || "",
        subject: body.subject || "Maths",
        level: body.level || "Primary 5",
        completedDate: body.completedDate || "",
        answerKeyIncluded: Boolean(body.answerKeyIncluded),
        pages: pages, // 15-minute signed URLs; never stored
        callbackHint: "POST structured JSON to this function's /complete path when marking is asynchronous"
      });

      if (markerReply && (markerReply.assessment || markerReply.paperTitle || markerReply.title)) {
        const assessmentId = await writeStructuredResults(studentId, submissionId, markerReply);
        return res.status(200).json({ ok: true, assessmentId: assessmentId });
      }
      // Asynchronous marker: keep the pages until the /complete callback, bounded by the 24h safety net.
      purge = false;
      return res.status(202).json({ ok: true, status: "analysing" });
    }

    // Asynchronous completion callback from the marker.
    if ((req.get("X-RoboPad-Secret") || "") !== (process.env.MARKING_SHARED_SECRET || "__unset__")) {
      purge = false;
      return res.status(403).json({ error: "Bad callback secret" });
    }
    const assessmentId = await writeStructuredResults(studentId, submissionId, body.result || body);
    return res.status(200).json({ ok: true, assessmentId: assessmentId });
  } catch (err) {
    await submissionRef(studentId, submissionId).set({ status: "failed", error: String(err.message || err) }, { merge: true }).catch(() => {});
    return res.status(500).json({ error: "Marking failed" });
  } finally {
    if (purge) {
      try { await purgeRawImages(studentId, submissionId); } catch (e) { console.error("Purge failed; lifecycle rule will remove files within 24h", e); }
    }
  }
});

/**
 * Optional: trigger directly on a new temporary upload instead of the HTTPS call.
 *
 * const { onObjectFinalized } = require("firebase-functions/v2/storage");
 * exports.onTempUpload = onObjectFinalized(async (event) => {
 *   const m = /^temp-uploads\/([^/]+)\/([^/]+)\//.exec(event.data.name || "");
 *   if (!m) return;
 *   // Debounce until all pages of the submission have arrived, then run the same
 *   // forward → write structured results → finally purge sequence as above.
 * });
 */
