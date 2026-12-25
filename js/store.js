/* RoboPad Tutor Portal — Unified Multi-Student Data Store (PortalStore)
 * Mirrors the exact Firestore multi-student schema in localStorage when in Demo Mode,
 * and syncs seamlessly to Cloud Firestore when Firebase is configured & signed in.
 *
 * Collections:
 *   users/{uid}
 *   students/{studentId}
 *   students/{studentId}/sessions/{sessionId}
 *   students/{studentId}/topicMastery/{topicId}
 *   students/{studentId}/attempts/{attemptId}
 *   students/{studentId}/assessments/{assessmentId}
 *   students/{studentId}/submissions/{submissionId}   (offline-paper metadata only — never image data)
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  const DB_KEY = "robopad_portal_db_v1";
  let fsDb = null;
  let fsMod = null;
  let activeSessionIds = {}; // studentId -> current sessionId

  function nowIso() { return new Date().toISOString(); }
  function uid(prefix) { return prefix + "-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36); }

  function emptyDb() {
    return { users: {}, students: {} };
  }

  function readLocalDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.users && parsed.students) return parsed;
      }
    } catch (e) {}
    return emptyDb();
  }

  /* Zero-retention guard: raw paper images (data URLs, blob URLs, base64 payloads)
   * must never be written to localStorage or synced anywhere. */
  const IMAGE_KEY_RE = /^(image|images|imageData|imageBase64|base64|dataUrl|dataURL|blob|blobUrl|objectUrl|objectURL|thumbnail|thumbnails|fileData|pages)$/i;
  function looksLikeImageData(v) {
    return typeof v === "string" && (/^\s*data:(image|application\/pdf)/i.test(v) || /^blob:/i.test(v));
  }
  function stripImageData(value) {
    if (Array.isArray(value)) {
      return value.filter(function (v) { return !looksLikeImageData(v); }).map(stripImageData);
    }
    if (value && typeof value === "object") {
      const out = {};
      Object.keys(value).forEach(function (k) {
        if (IMAGE_KEY_RE.test(k) || looksLikeImageData(value[k])) return;
        out[k] = stripImageData(value[k]);
      });
      return out;
    }
    return value;
  }

  function writeLocalDb(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(stripImageData(db))); } catch (e) {}
  }

  function defaultTopicMastery(isZofie) {
    const wa1Notes = {
      "bar-models": "WA1 Q9: Accurate model & 3u = 48; stopped 2 steps before finish.",
      "branching-fractions": "WA1 Q8, Q10, Q15: Needs Branching Tree for 'of the remaining' & finishing unit sums.",
      "triangle-rectangle-area": "WA1 Q12, Q16: Subtract side segment first (19 − 5 = 14) & Half-of-Rectangle hack.",
      "package-optimisation": "WA1 Q14: Checked Package B ($77) — remember to test Package A ($75) too.",
      "comparison-models": "WA1 Q17: Set smallest day as 1u (6u + 26 = 200).",
      "repeating-patterns": "WA1 Q18: Spotted the 6-number cycle! Apply 100 ÷ 6 = 16 R 4."
    };
    const out = {};
    (root.ZofTutor.TOPICS || []).forEach(function (t) {
      out[t.id] = {
        topicId: t.id,
        label: t.label,
        attempts: 0,
        correct: 0,
        masteredQuestionIds: [],
        brainCheckQuestionIds: [],
        brainChecksPassed: 0,
        masteryScore: 0,
        status: "focus",
        baselineNote: isZofie ? (wa1Notes[t.id] || "") : "Fresh profile — start a Tier 1 check to diagnose!",
        lastPractisedAt: null
      };
    });
    return out;
  }

  function buildZofieSeed(ownerUid) {
    return {
      studentId: "student-zofie",
      name: "Zofie",
      level: "Primary 5",
      school: "Henry Park Primary School",
      targetExam: "PSLE 2027",
      avatar: "🌟",
      ownerUid: ownerUid,
      guardianUids: [ownerUid],
      createdAt: "2026-12-19T08:00:00.000Z",
      stats: {
        sessionsCompleted: 0,
        exercisesMastered: 0,
        brainChecksPassed: 0,
        totalAttempts: 0,
        averageMasteryPct: 0,
        lastActiveAt: "2026-12-19T08:00:00.000Z"
      },
      sessions: {},
      topicMastery: defaultTopicMastery(true),
      attempts: {},
      assessments: {
        "wa1-2025-henry-park": {
          assessmentId: "wa1-2025-henry-park",
          title: "Henry Park Primary — 2025 P5 Maths WA1",
          date: "2026-12-19",
          type: "school-paper",
          score: 12,
          maxScore: 30,
          scorePct: 40,
          sectionBreakdown: {
            "Section A (MCQ)": "8 / 14",
            "Section B (Short Answer)": "4 / 16",
            "Q1–Q7 Basics": "100% (7 / 7)"
          },
          strengths: [
            "100% accuracy on Q1–Q7 (whole numbers, mixed/improper fractions, multiples, order of operations)",
            "Neat step-by-step working and great habit of boxing keywords & underlining bases",
            "Correctly drew models / spotted patterns on Q9, Q15 and Q18"
          ],
          focusAreas: [
            "Finishing the last 2 steps on Q8, Q9, Q15 and Q18 (+8 marks)",
            "Checking sub-segments (Q12) and testing all packages (Q14) (+4 marks)",
            "4 PSLE heuristics: Branching, Half-of-Rectangle, 1u+constant, Repeating Cycles"
          ]
        }
      },
      trainerState: {
        tier: 1,
        sel: { 1: 1, 2: 7 },
        answers: {},
        follow: {},
        hints: {},
        seen: {}
      }
    };
  }

  function recalcStudentStats(student) {
    const questions = root.ZofTutor.QUESTIONS || [];
    const topics = root.ZofTutor.TOPICS || [];
    let totalMastered = 0;
    let totalBrain = 0;
    let masterySum = 0;

    topics.forEach(function (t) {
      const tm = student.topicMastery[t.id] || defaultTopicMastery(false)[t.id];
      const topicQs = questions.filter(function (q) { return q.topicId === t.id; });
      const count = Math.max(1, topicQs.length);
      const mCount = (tm.masteredQuestionIds || []).length;
      const bCount = (tm.brainCheckQuestionIds || []).length;
      const score = Math.round(((mCount / count) * 70) + ((bCount / count) * 30));
      tm.brainChecksPassed = bCount;
      // Offline-paper evidence (paperMasteryScore) is blended in so later practice
      // attempts never wipe out what a marked school paper revealed.
      const practised = (tm.attempts || 0) > 0 || mCount > 0 || bCount > 0;
      if (typeof tm.paperMasteryScore === "number") {
        tm.masteryScore = practised
          ? Math.round((Math.min(100, score) + tm.paperMasteryScore) / 2)
          : tm.paperMasteryScore;
      } else {
        tm.masteryScore = Math.min(100, score);
      }
      tm.masteryScore = Math.max(0, Math.min(100, tm.masteryScore));
      if (tm.masteryScore >= 80) tm.status = "strength";
      else if (tm.masteryScore >= 40) tm.status = "developing";
      else tm.status = "focus";
      if (!practised && typeof tm.paperMasteryScore === "number" && tm.paperStatus) {
        tm.status = tm.paperStatus;
      }
      student.topicMastery[t.id] = tm;
      totalMastered += mCount;
      totalBrain += bCount;
      masterySum += tm.masteryScore;
    });

    const sessionList = Object.values(student.sessions || {});
    const attemptList = Object.values(student.attempts || {});

    student.stats = {
      sessionsCompleted: sessionList.length,
      exercisesMastered: totalMastered,
      brainChecksPassed: totalBrain,
      totalAttempts: attemptList.length,
      averageMasteryPct: topics.length ? Math.round(masterySum / topics.length) : 0,
      lastActiveAt: nowIso()
    };
  }

  function attachFirestore(db, mod) {
    fsDb = db;
    fsMod = mod;
  }

  async function syncStudentToFirestore(student) {
    if (!fsDb || !fsMod) return;
    try {
      const docRef = fsMod.doc(fsDb, "students", student.studentId);
      await fsMod.setDoc(docRef, {
        studentId: student.studentId,
        name: student.name,
        level: student.level,
        school: student.school || "",
        targetExam: student.targetExam || "PSLE",
        avatar: student.avatar || "📘",
        ownerUid: student.ownerUid,
        guardianUids: student.guardianUids || [student.ownerUid],
        createdAt: student.createdAt,
        stats: student.stats
      }, { merge: true });
    } catch (err) {
      console.warn("Firestore student sync skipped:", err);
    }
  }

  async function ensureDemoSeed(user) {
    const db = readLocalDb();
    if (!db.users[user.uid]) {
      db.users[user.uid] = {
        uid: user.uid,
        role: user.role || "parent",
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL || null,
        linkedStudentIds: ["student-zofie"],
        createdAt: nowIso(),
        lastLoginAt: nowIso()
      };
    } else {
      db.users[user.uid].lastLoginAt = nowIso();
    }
    if (!db.students["student-zofie"]) {
      db.students["student-zofie"] = buildZofieSeed(user.uid);
      recalcStudentStats(db.students["student-zofie"]);
    }
    writeLocalDb(db);
  }

  async function ensureUserAndDefaultStudent(user) {
    const db = readLocalDb();
    if (!db.users[user.uid]) {
      db.users[user.uid] = {
        uid: user.uid,
        role: user.role || "student",
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL || null,
        linkedStudentIds: [],
        createdAt: nowIso(),
        lastLoginAt: nowIso()
      };
    }
    const owned = Object.values(db.students).filter(function (s) { return s.ownerUid === user.uid; });
    if (owned.length === 0) {
      const z = buildZofieSeed(user.uid);
      z.name = user.displayName ? user.displayName.split(" ")[0] : "Zofie";
      recalcStudentStats(z);
      db.students[z.studentId] = z;
      db.users[user.uid].linkedStudentIds.push(z.studentId);
      await syncStudentToFirestore(z);
    }
    writeLocalDb(db);
    if (fsDb && fsMod) {
      try {
        await fsMod.setDoc(fsMod.doc(fsDb, "users", user.uid), db.users[user.uid], { merge: true });
      } catch (e) {}
    }
  }

  async function listStudents(ownerUid) {
    const db = readLocalDb();
    return Object.values(db.students).filter(function (s) {
      return s.ownerUid === ownerUid || (s.guardianUids && s.guardianUids.indexOf(ownerUid) !== -1);
    });
  }

  async function getStudent(studentId) {
    const db = readLocalDb();
    return db.students[studentId] || null;
  }

  async function createStudent(ownerUid, profile) {
    const db = readLocalDb();
    const id = uid("student");
    const student = {
      studentId: id,
      name: (profile.name || "New Student").trim(),
      level: (profile.level || "Primary 5").trim(),
      school: (profile.school || "").trim(),
      targetExam: (profile.targetExam || "PSLE").trim(),
      avatar: profile.avatar || "🎒",
      ownerUid: ownerUid,
      guardianUids: [ownerUid],
      createdAt: nowIso(),
      stats: {
        sessionsCompleted: 0,
        exercisesMastered: 0,
        brainChecksPassed: 0,
        totalAttempts: 0,
        averageMasteryPct: 0,
        lastActiveAt: nowIso()
      },
      sessions: {},
      topicMastery: defaultTopicMastery(false),
      attempts: {},
      assessments: {},
      trainerState: {
        tier: 1,
        sel: { 1: 1, 2: 7 },
        answers: {},
        follow: {},
        hints: {},
        seen: {}
      }
    };
    recalcStudentStats(student);
    db.students[id] = student;
    if (db.users[ownerUid]) {
      db.users[ownerUid].linkedStudentIds = db.users[ownerUid].linkedStudentIds || [];
      db.users[ownerUid].linkedStudentIds.push(id);
    }
    writeLocalDb(db);
    await syncStudentToFirestore(student);
    return student;
  }

  function ensureActiveSession(student) {
    const sid = activeSessionIds[student.studentId];
    if (sid && student.sessions[sid]) return student.sessions[sid];
    const newId = uid("sess");
    activeSessionIds[student.studentId] = newId;
    const sess = {
      sessionId: newId,
      startedAt: nowIso(),
      endedAt: nowIso(),
      mode: "practice",
      questionsAttempted: 0,
      questionsCorrect: 0,
      brainChecksPassed: 0,
      scorePct: 0,
      topicsCovered: []
    };
    student.sessions[newId] = sess;
    return sess;
  }

  async function recordAttempt(studentId, payload) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return null;

    const q = payload.question;
    const isCorrect = Boolean(payload.isCorrect);
    const trapHit = Boolean(payload.trapHit);
    const hintsUsed = Number(payload.hintsUsed || 0);

    // 1. Granular attempt event
    const aid = uid("att");
    const attempt = {
      attemptId: aid,
      questionId: q.id,
      topicId: q.topicId,
      tier: q.tier,
      isCorrect: isCorrect,
      trapHit: trapHit,
      hintsUsed: hintsUsed,
      brainCheckPassed: false,
      timestamp: nowIso()
    };
    student.attempts[aid] = attempt;

    // 2. Topic mastery update
    const tm = student.topicMastery[q.topicId] || defaultTopicMastery(false)[q.topicId];
    tm.attempts += 1;
    if (isCorrect) {
      tm.correct += 1;
      if (tm.masteredQuestionIds.indexOf(q.id) === -1) {
        tm.masteredQuestionIds.push(q.id);
      }
    }
    tm.lastPractisedAt = nowIso();
    student.topicMastery[q.topicId] = tm;

    // 3. Session update
    const sess = ensureActiveSession(student);
    sess.questionsAttempted += 1;
    if (isCorrect) sess.questionsCorrect += 1;
    sess.scorePct = Math.round((sess.questionsCorrect / Math.max(1, sess.questionsAttempted)) * 100);
    if (sess.topicsCovered.indexOf(q.topicId) === -1) sess.topicsCovered.push(q.topicId);
    sess.endedAt = nowIso();

    recalcStudentStats(student);
    writeLocalDb(db);

    if (fsDb && fsMod) {
      try {
        await Promise.all([
          syncStudentToFirestore(student),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "attempts", aid), attempt),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "topicMastery", q.topicId), tm, { merge: true }),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "sessions", sess.sessionId), sess, { merge: true })
        ]);
      } catch (e) {}
    }

    return student;
  }

  async function recordBrainCheck(studentId, question) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return null;

    const tm = student.topicMastery[question.topicId] || defaultTopicMastery(false)[question.topicId];
    if (tm.brainCheckQuestionIds.indexOf(question.id) === -1) {
      tm.brainCheckQuestionIds.push(question.id);
    }
    tm.lastPractisedAt = nowIso();
    student.topicMastery[question.topicId] = tm;

    const sess = ensureActiveSession(student);
    sess.brainChecksPassed += 1;
    if (sess.topicsCovered.indexOf(question.topicId) === -1) sess.topicsCovered.push(question.topicId);
    sess.endedAt = nowIso();

    recalcStudentStats(student);
    writeLocalDb(db);

    if (fsDb && fsMod) {
      try {
        await Promise.all([
          syncStudentToFirestore(student),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "topicMastery", question.topicId), tm, { merge: true }),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "sessions", sess.sessionId), sess, { merge: true })
        ]);
      } catch (e) {}
    }

    return student;
  }

  async function saveTrainerState(studentId, trainerState) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return;
    student.trainerState = Object.assign({}, student.trainerState || {}, trainerState);
    writeLocalDb(db);
  }

  async function resetStudentProgress(studentId) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return null;
    delete activeSessionIds[studentId];
    student.sessions = {};
    student.attempts = {};
    student.topicMastery = defaultTopicMastery(studentId === "student-zofie");
    student.trainerState = { tier: 1, sel: { 1: 1, 2: 7 }, answers: {}, follow: {}, hints: {}, seen: {} };
    recalcStudentStats(student);
    writeLocalDb(db);
    await syncStudentToFirestore(student);
    return student;
  }

  /**
   * Adaptive Recommendation Engine (Phase 1 heuristic; ready for Phase 3 BKT/IRT swap)
   * Ranks unmastered questions by:
   *   1. Lowest topic mastery score first
   *   2. Tier 1 (foundation) before Tier 2 (PSLE twist)
   *   3. Lowest question id
   */
  function getAdaptiveRecommendations(student, questions) {
    if (!student || !questions || !questions.length) return [];
    const masteredSet = new Set();
    const brainSet = new Set();
    Object.values(student.topicMastery || {}).forEach(function (tm) {
      (tm.masteredQuestionIds || []).forEach(function (id) { masteredSet.add(id); });
      (tm.brainCheckQuestionIds || []).forEach(function (id) { brainSet.add(id); });
    });

    const candidates = questions.filter(function (q) {
      return !masteredSet.has(q.id) || !brainSet.has(q.id);
    });

    candidates.sort(function (a, b) {
      const aMastered = masteredSet.has(a.id) ? 1 : 0;
      const bMastered = masteredSet.has(b.id) ? 1 : 0;
      if (aMastered !== bMastered) return aMastered - bMastered;

      const tmA = (student.topicMastery && student.topicMastery[a.topicId]) || { masteryScore: 0 };
      const tmB = (student.topicMastery && student.topicMastery[b.topicId]) || { masteryScore: 0 };
      if (tmA.masteryScore !== tmB.masteryScore) return tmA.masteryScore - tmB.masteryScore;

      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.id - b.id;
    });

    return candidates.slice(0, 3).map(function (q) {
      const tm = (student.topicMastery && student.topicMastery[q.topicId]) || { masteryScore: 0, status: "focus" };
      let reason = "";
      if (masteredSet.has(q.id) && !brainSet.has(q.id)) {
        reason = "Finish the Quick Brain Check to lock in full mastery";
      } else if (q.tier === 1) {
        reason = "Priority focus topic (" + tm.masteryScore + "% mastery) • Tier 1 foundation";
      } else {
        reason = "Ready for a PSLE twist (" + tm.masteryScore + "% mastery) • Tier 2";
      }
      return { question: q, topicMastery: tm, reason: reason };
    });
  }


  /* ======================================================================
   * Offline Test Paper Upload — metadata only, zero retention of images
   * ====================================================================== */
  const SUBMISSION_STATUSES = ["uploaded", "analysing", "results-saved", "purged", "failed"];
  const SUBJECTS = ["Maths", "English", "Science", "Chinese"];
  const LEVELS = ["Primary 5", "Primary 6"];
  const MASTERY_STATUSES = ["strength", "developing", "focus"];

  function cleanText(v, max) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 200);
  }
  function cleanList(v, max) {
    if (!Array.isArray(v)) return [];
    return v.map(function (x) { return cleanText(typeof x === "string" ? x : (x && x.text) || "", 400); })
      .filter(Boolean).slice(0, max || 12);
  }
  function isIsoDate(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v); }

  function sanitiseSubmission(submission) {
    submission = submission || {};
    const status = SUBMISSION_STATUSES.indexOf(submission.status) !== -1 ? submission.status : "uploaded";
    const imagesDeleted = Boolean(submission.imagesDeleted);
    return {
      submissionId: cleanText(submission.submissionId, 80) || uid("sub"),
      paperTitle: cleanText(submission.paperTitle, 120) || "Untitled paper",
      subject: SUBJECTS.indexOf(submission.subject) !== -1 ? submission.subject : "Maths",
      level: LEVELS.indexOf(submission.level) !== -1 ? submission.level : (cleanText(submission.level, 20) || "Primary 5"),
      completedDate: isIsoDate(submission.completedDate) ? submission.completedDate : nowIso().slice(0, 10),
      pageCount: Math.max(0, Math.round(Number(submission.pageCount) || 0)),
      answerKeyIncluded: Boolean(submission.answerKeyIncluded),
      status: status,
      imagesDeleted: imagesDeleted,
      imagesDeletedAt: imagesDeleted ? (submission.imagesDeletedAt || nowIso()) : null,
      assessmentId: submission.assessmentId ? cleanText(submission.assessmentId, 80) : null,
      score: submission.score == null || submission.score === "" ? null : Number(submission.score),
      maxScore: submission.maxScore == null || submission.maxScore === "" ? null : Number(submission.maxScore),
      mode: submission.mode === "live" ? "live" : (submission.mode === "import" ? "import" : "demo"),
      createdAt: submission.createdAt || nowIso(),
      updatedAt: nowIso()
    };
  }

  async function syncSubmissionToFirestore(studentId, rec) {
    if (!fsDb || !fsMod) return;
    try {
      await fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "submissions", rec.submissionId), rec, { merge: true });
    } catch (e) {}
  }

  async function recordPaperSubmission(studentId, submission) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return null;
    student.submissions = student.submissions || {};
    const rec = sanitiseSubmission(submission);
    const prev = student.submissions[rec.submissionId];
    if (prev) rec.createdAt = prev.createdAt || rec.createdAt;
    student.submissions[rec.submissionId] = rec;
    writeLocalDb(db);
    await syncSubmissionToFirestore(studentId, rec);
    return rec;
  }

  async function getSubmissions(studentId) {
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return [];
    return Object.values(student.submissions || {}).sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }

  /**
   * Validates a structured marked-assessment payload (from the demo marker,
   * the Tutor webhook, a Vision-AI endpoint, or a pasted JSON import).
   * Returns { ok, errors[], value } — never throws.
   */
  function validateMarkedAssessment(payload) {
    const errors = [];
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { ok: false, errors: ["The marked result must be a JSON object."], value: null };
    }
    const a = (payload.assessment && typeof payload.assessment === "object") ? payload.assessment : payload;
    const title = cleanText(a.paperTitle || a.title, 120);
    if (!title) errors.push("Missing \"paperTitle\" (e.g. \"2025 Nanyang P5 WA2 Maths\").");
    const score = Number(a.score);
    const maxScore = Number(a.maxScore);
    if (a.score == null || a.score === "" || !isFinite(score) || score < 0) errors.push("\"score\" must be a number of 0 or more.");
    if (a.maxScore == null || a.maxScore === "" || !isFinite(maxScore) || maxScore <= 0) errors.push("\"maxScore\" must be a number greater than 0.");
    if (isFinite(score) && isFinite(maxScore) && maxScore > 0 && score > maxScore) errors.push("\"score\" (" + score + ") cannot be greater than \"maxScore\" (" + maxScore + ").");
    if (a.completedDate != null && a.completedDate !== "" && !isIsoDate(a.completedDate) && !isIsoDate(a.date)) {
      errors.push("\"completedDate\" must use the YYYY-MM-DD format.");
    }
    if (a.subject && SUBJECTS.indexOf(a.subject) === -1) errors.push("\"subject\" must be one of: " + SUBJECTS.join(", ") + ".");

    const topicIds = (root.ZofTutor.TOPICS || []).map(function (t) { return t.id; });
    let tmIn = payload.topicMastery != null ? payload.topicMastery : a.topicMastery;
    const topicUpdates = [];
    if (tmIn != null) {
      if (Array.isArray(tmIn)) {
        tmIn = tmIn;
      } else if (typeof tmIn === "object") {
        tmIn = Object.keys(tmIn).map(function (k) {
          const v = tmIn[k];
          return (v && typeof v === "object") ? Object.assign({ topicId: k }, v) : { topicId: k, masteryScore: v };
        });
      } else {
        errors.push("\"topicMastery\" must be an array or an object keyed by topicId.");
        tmIn = [];
      }
      (tmIn || []).forEach(function (t, i) {
        if (!t || typeof t !== "object") { errors.push("topicMastery[" + i + "] must be an object."); return; }
        const id = cleanText(t.topicId, 60);
        if (topicIds.indexOf(id) === -1) {
          errors.push("topicMastery[" + i + "]: unknown topicId \"" + id + "\". Use one of: " + topicIds.join(", ") + ".");
          return;
        }
        const ms = Number(t.masteryScore);
        if (t.masteryScore == null || !isFinite(ms) || ms < 0 || ms > 100) {
          errors.push("topicMastery[" + i + "] (" + id + "): \"masteryScore\" must be a number from 0 to 100.");
          return;
        }
        if (t.status && MASTERY_STATUSES.indexOf(t.status) === -1) {
          errors.push("topicMastery[" + i + "] (" + id + "): \"status\" must be strength, developing or focus.");
          return;
        }
        topicUpdates.push({
          topicId: id,
          masteryScore: Math.round(ms),
          status: t.status || (ms >= 80 ? "strength" : ms >= 40 ? "developing" : "focus"),
          note: cleanText(t.note, 300)
        });
      });
    }

    const fqIn = payload.followUpQuestions != null ? payload.followUpQuestions : a.followUpQuestions;
    const followUps = [];
    if (fqIn != null) {
      if (!Array.isArray(fqIn)) {
        errors.push("\"followUpQuestions\" must be an array.");
      } else {
        fqIn.slice(0, 20).forEach(function (q, i) {
          if (!q || typeof q !== "object" || !cleanText(q.prompt, 1000)) {
            errors.push("followUpQuestions[" + i + "] must be an object with a \"prompt\".");
            return;
          }
          const tid = cleanText(q.topicId, 60);
          if (tid && topicIds.indexOf(tid) === -1) {
            errors.push("followUpQuestions[" + i + "]: unknown topicId \"" + tid + "\".");
            return;
          }
          followUps.push({
            questionId: cleanText(q.questionId, 60) || uid("fq"),
            topicId: tid || null,
            title: cleanText(q.title, 120),
            prompt: cleanText(q.prompt, 1000),
            answer: cleanText(q.answer, 200),
            method: cleanText(q.method, 600),
            source: cleanText(q.source, 120)
          });
        });
      }
    }

    if (errors.length) return { ok: false, errors: errors, value: null };

    const breakdown = {};
    const sb = a.sectionBreakdown;
    if (sb && typeof sb === "object" && !Array.isArray(sb)) {
      Object.keys(sb).slice(0, 12).forEach(function (k) { breakdown[cleanText(k, 60)] = cleanText(sb[k], 80); });
    }
    const date = isIsoDate(a.completedDate) ? a.completedDate : (isIsoDate(a.date) ? a.date : nowIso().slice(0, 10));
    return {
      ok: true,
      errors: [],
      value: {
        assessmentId: cleanText(a.assessmentId, 80) || null,
        submissionId: cleanText(payload.submissionId || a.submissionId, 80) || null,
        paperTitle: title,
        subject: a.subject && SUBJECTS.indexOf(a.subject) !== -1 ? a.subject : "Maths",
        level: cleanText(a.level, 20) || "Primary 5",
        date: date,
        score: score,
        maxScore: maxScore,
        scorePct: Math.round((score / maxScore) * 100),
        sectionBreakdown: breakdown,
        strengths: cleanList(a.strengths, 10),
        focusAreas: cleanList(a.focusAreas, 10),
        mistakePatterns: cleanList(a.mistakePatterns, 10),
        markedBy: cleanText(a.markedBy, 80),
        isDemoSample: Boolean(a.isDemoSample),
        pageCount: Math.max(0, Math.round(Number(a.pageCount != null ? a.pageCount : payload.pageCount) || 0)),
        answerKeyIncluded: Boolean(a.answerKeyIncluded || payload.answerKeyIncluded),
        mode: payload.mode,
        topicUpdates: topicUpdates,
        followUps: followUps
      }
    };
  }

  /**
   * Merges a marked offline paper into ONE student's profile:
   *  - adds the structured assessment
   *  - updates topicMastery (paperMasteryScore / status / note) per topic
   *  - logs / updates the submission audit entry with imagesDeleted: true
   *  - registers follow-up practice questions for that student only
   * Raw images are never part of the payload and are stripped defensively.
   */
  async function applyMarkedAssessment(studentId, assessmentPayload) {
    const check = validateMarkedAssessment(stripImageData(assessmentPayload));
    if (!check.ok) return { ok: false, errors: check.errors };
    const v = check.value;
    const db = readLocalDb();
    const student = db.students[studentId];
    if (!student) return { ok: false, errors: ["Student profile not found."] };

    student.assessments = student.assessments || {};
    student.submissions = student.submissions || {};
    student.followUpQuestions = student.followUpQuestions || {};

    const assessmentId = v.assessmentId || uid("assess");
    const assessment = {
      assessmentId: assessmentId,
      title: v.paperTitle,
      date: v.date,
      type: "offline-paper",
      subject: v.subject,
      level: v.level,
      score: v.score,
      maxScore: v.maxScore,
      scorePct: v.scorePct,
      sectionBreakdown: v.sectionBreakdown,
      strengths: v.strengths,
      focusAreas: v.focusAreas,
      mistakePatterns: v.mistakePatterns,
      markedBy: v.markedBy || "",
      isDemoSample: v.isDemoSample,
      imagesDeleted: true,
      createdAt: nowIso()
    };
    student.assessments[assessmentId] = assessment;

    const changedTopics = [];
    v.topicUpdates.forEach(function (u) {
      const tm = student.topicMastery[u.topicId] || defaultTopicMastery(false)[u.topicId];
      if (!tm) return;
      tm.paperMasteryScore = u.masteryScore;
      tm.paperStatus = u.status;
      tm.paperAssessedAt = nowIso();
      if (u.note) tm.paperNote = u.note;
      student.topicMastery[u.topicId] = tm;
      changedTopics.push(u.topicId);
    });

    v.followUps.forEach(function (q) {
      student.followUpQuestions[q.questionId] = Object.assign({}, q, {
        assessmentId: assessmentId,
        addedAt: nowIso()
      });
    });

    // Audit entry: reuse the uploaded submission if given, otherwise log an import entry.
    const purgedAt = nowIso();
    let sub = v.submissionId && student.submissions[v.submissionId] ? student.submissions[v.submissionId] : null;
    if (sub) {
      sub = Object.assign({}, sub, {
        status: "purged",
        imagesDeleted: true,
        imagesDeletedAt: purgedAt,
        assessmentId: assessmentId,
        score: v.score,
        maxScore: v.maxScore,
        updatedAt: purgedAt
      });
    } else {
      sub = sanitiseSubmission({
        submissionId: v.submissionId || undefined,
        paperTitle: v.paperTitle,
        subject: v.subject,
        level: v.level,
        completedDate: v.date,
        pageCount: v.pageCount,
        answerKeyIncluded: v.answerKeyIncluded,
        status: "purged",
        imagesDeleted: true,
        imagesDeletedAt: purgedAt,
        assessmentId: assessmentId,
        score: v.score,
        maxScore: v.maxScore,
        mode: v.mode === "live" ? "live" : (v.mode === "demo" ? "demo" : "import")
      });
    }
    student.submissions[sub.submissionId] = sub;

    recalcStudentStats(student);
    writeLocalDb(db);

    if (fsDb && fsMod) {
      try {
        const writes = [
          syncStudentToFirestore(student),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "assessments", assessmentId), assessment),
          fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "submissions", sub.submissionId), sub, { merge: true })
        ];
        changedTopics.forEach(function (tid) {
          writes.push(fsMod.setDoc(fsMod.doc(fsDb, "students", studentId, "topicMastery", tid), student.topicMastery[tid], { merge: true }));
        });
        await Promise.all(writes);
      } catch (e) {}
    }

    return { ok: true, errors: [], assessment: assessment, submission: sub, student: student, followUpCount: v.followUps.length };
  }

  root.ZofTutor.Store = {
    attachFirestore: attachFirestore,
    ensureDemoSeed: ensureDemoSeed,
    ensureUserAndDefaultStudent: ensureUserAndDefaultStudent,
    listStudents: listStudents,
    getStudent: getStudent,
    createStudent: createStudent,
    recordAttempt: recordAttempt,
    recordBrainCheck: recordBrainCheck,
    saveTrainerState: saveTrainerState,
    resetStudentProgress: resetStudentProgress,
    getAdaptiveRecommendations: getAdaptiveRecommendations,
    recordPaperSubmission: recordPaperSubmission,
    applyMarkedAssessment: applyMarkedAssessment,
    getSubmissions: getSubmissions,
    validateMarkedAssessment: validateMarkedAssessment
  };
})(window);
