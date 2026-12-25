/* RoboPad Tutor Portal — Upload Paper View (Offline Test Papers)
 * Privacy-by-design: uploaded pages live ONLY in browser memory as object URLs
 * (URL.createObjectURL). They are never written to localStorage, and every
 * object URL is revoked the moment marking & analysis finishes.
 *
 * Modes:
 *  - Local Demo Mode (default on GitHub Pages): simulates the full pipeline
 *    (stage → mark & analyse → update progress → purge) and writes a clearly
 *    labelled SAMPLE structured assessment for the active student.
 *  - Live Mode (Firebase configured AND webhookUrl set): uploads pages to the
 *    private temporary path temp-uploads/{studentId}/{submissionId}/, records
 *    metadata under students/{studentId}/submissions/{submissionId}, POSTs the
 *    submission to webhookUrl, then listens for the structured result.
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const MAX_PAGES = 20;
  const LIVE_WAIT_MS = 90000;

  // In-memory only. Never serialised.
  let pages = [];        // { id, file, name, type, size, url, isPdf, isAnswerKey }
  let form = { paperTitle: "", subject: "Maths", level: "", completedDate: "", includeAnswerKey: false };
  let busy = false;
  let progress = null;   // { steps: [{label, state}], mode }
  let lastResult = null; // { studentId, assessment, submission, followUps, demo }
  let importOpen = false;
  let importText = "";
  let importErrors = [];
  let notice = null;     // { kind: "error"|"info", text }
  let dragDepth = 0;
  let pageSeq = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function todayLocal() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function formatStamp(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("en-SG", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
      });
    } catch (e) { return iso; }
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function isLiveMode() {
    const Z = root.ZofTutor;
    const cfg = Z.FIREBASE_CONFIG || {};
    return Boolean(Z.isFirebaseConfigured && Z.isFirebaseConfigured() && String(cfg.webhookUrl || "").trim());
  }

  function ui() { return root.ZofTutor.UI || { toast: function () {}, confetti: function () {} }; }

  /* ---------- In-memory page handling ---------- */
  function purgePagesInMemory() {
    pages.forEach(function (p) {
      try { URL.revokeObjectURL(p.url); } catch (e) {}
      p.file = null;
      p.url = null;
    });
    pages = [];
    ["upPaperFiles", "upCameraFiles", "upAnswerKeyFile"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  }

  function addFiles(fileList, isAnswerKey) {
    const rejected = [];
    Array.prototype.forEach.call(fileList || [], function (f) {
      const type = f.type || "";
      const okType = /^image\//.test(type) || type === "application/pdf" || /\.pdf$/i.test(f.name || "");
      if (!okType) { rejected.push(f.name + " (only images or PDFs)"); return; }
      if (f.size > MAX_FILE_BYTES) { rejected.push(f.name + " (over 10 MB)"); return; }
      if (pages.length >= MAX_PAGES) { rejected.push(f.name + " (maximum " + MAX_PAGES + " files)"); return; }
      pages.push({
        id: "pg-" + (++pageSeq),
        file: f,
        name: f.name || (isAnswerKey ? "answer-key" : "page"),
        type: type || (/\.pdf$/i.test(f.name || "") ? "application/pdf" : "image/*"),
        size: f.size,
        url: URL.createObjectURL(f),
        isPdf: type === "application/pdf" || /\.pdf$/i.test(f.name || ""),
        isAnswerKey: Boolean(isAnswerKey)
      });
    });
    if (isAnswerKey && pages.some(function (p) { return p.isAnswerKey; })) form.includeAnswerKey = true;
    notice = rejected.length ? { kind: "error", text: "Some files were not added: " + rejected.join(", ") + "." } : null;
  }

  function removePage(id) {
    const idx = pages.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return;
    try { URL.revokeObjectURL(pages[idx].url); } catch (e) {}
    pages.splice(idx, 1);
  }

  function readFormFromDom() {
    const g = function (id) { const el = document.getElementById(id); return el ? el.value : ""; };
    if (document.getElementById("upPaperTitle")) {
      form.paperTitle = g("upPaperTitle");
      form.subject = g("upSubject") || "Maths";
      form.level = g("upLevel") || form.level;
      form.completedDate = g("upDate") || form.completedDate;
      const ak = document.getElementById("upAnswerKeyToggle");
      if (ak) form.includeAnswerKey = ak.checked;
    }
  }

  /* ---------- Demo sample assessment (clearly labelled) ---------- */
  function buildDemoAssessment(student, meta, submissionId, pageCount, answerKey) {
    return {
      mode: "demo",
      submissionId: submissionId,
      pageCount: pageCount,
      answerKeyIncluded: answerKey,
      assessment: {
        paperTitle: meta.paperTitle,
        subject: meta.subject,
        level: meta.level,
        completedDate: meta.completedDate,
        score: 18,
        maxScore: 30,
        isDemoSample: true,
        markedBy: "Demo Mode sample (not a real marking of the uploaded pages)",
        sectionBreakdown: {
          "Section A (MCQ)": "10 / 14",
          "Section B (Short Answer)": "8 / 16"
        },
        strengths: [
          "Confident with bar models when the quantities are equal at first",
          "Correctly tested both ticket packages before choosing the cheaper one",
          "Spotted the repeating cycle and found its length"
        ],
        focusAreas: [
          "Finishing the last steps of 'fraction of the remaining' questions",
          "Subtracting side segments before finding a triangle's base",
          "Setting the smallest quantity as 1 unit in comparison problems"
        ],
        mistakePatterns: [
          "Stopped after finding the value of several units, before answering what was asked",
          "Used the whole side as the triangle base instead of the remaining segment",
          "Forgot to subtract the constant extras before dividing into units"
        ]
      },
      topicMastery: [
        { topicId: "bar-models", masteryScore: 62, status: "developing", note: "Demo sample: sound model, finish the final unit calculation." },
        { topicId: "branching-fractions", masteryScore: 48, status: "developing", note: "Demo sample: practise climbing back up the Branching Tree." },
        { topicId: "triangle-rectangle-area", masteryScore: 55, status: "developing", note: "Demo sample: subtract the side segment before using the base." },
        { topicId: "package-optimisation", masteryScore: 70, status: "developing", note: "Demo sample: tested all packages — keep checking." },
        { topicId: "comparison-models", masteryScore: 40, status: "developing", note: "Demo sample: set the smallest day as 1u." },
        { topicId: "repeating-patterns", masteryScore: 80, status: "strength", note: "Demo sample: cycle rule applied correctly." }
      ],
      followUpQuestions: [
        {
          questionId: "fq-demo-branching",
          topicId: "branching-fractions",
          title: "Fraction of the Remaining",
          prompt: "Ali spent 1/4 of his money on a book. He then spent 2/3 of the remaining money on a pen. He had $12 left. How much money did Ali have at first?",
          answer: "$48",
          method: "Left = 1/3 of the remaining = 1/3 × 3/4 = 1/4 of the total. 1/4 = $12, so total = $48. Check: book $12, remaining $36, pen $24, left $12."
        },
        {
          questionId: "fq-demo-pattern",
          topicId: "repeating-patterns",
          title: "Repeating Cycle Position",
          prompt: "The pattern 3, 6, 2 repeats. What is the 20th number in the pattern?",
          answer: "6",
          method: "Cycle length 3. 20 ÷ 3 = 6 remainder 2, so the 20th number is the 2nd in the cycle: 6."
        }
      ]
    };
  }

  const SAMPLE_IMPORT = {
    submissionId: null,
    assessment: {
      paperTitle: "2025 Nanyang P5 WA2 Maths",
      subject: "Maths",
      level: "Primary 5",
      completedDate: "2026-12-20",
      score: 21,
      maxScore: 30,
      markedBy: "Zofie's Tutor",
      sectionBreakdown: { "Section A (MCQ)": "11 / 14", "Section B (Short Answer)": "10 / 16" },
      strengths: [
        "Accurate bar models for before–after problems",
        "Neat working with units clearly labelled"
      ],
      focusAreas: [
        "Half-of-rectangle triangle shortcut",
        "Comparison models with a constant difference"
      ],
      mistakePatterns: [
        "Multiplied length × breadth for a triangle instead of halving",
        "Divided the total by the number of units before removing extras"
      ]
    },
    topicMastery: [
      { topicId: "bar-models", masteryScore: 75, status: "developing", note: "Strong models; watch the final step." },
      { topicId: "triangle-rectangle-area", masteryScore: 45, status: "developing", note: "Revise the half-of-rectangle hack." },
      { topicId: "comparison-models", masteryScore: 38, status: "focus", note: "Remove extras before dividing into units." }
    ],
    followUpQuestions: [
      {
        questionId: "fq-sample-comparison",
        topicId: "comparison-models",
        title: "1u + Constant Comparison",
        prompt: "Ben saved $5 more than Amy. Chloe saved twice as much as Amy. They saved $85 altogether. How much did Amy save?",
        answer: "$20",
        method: "Let Amy = 1u. Ben = 1u + $5, Chloe = 2u. 4u + $5 = $85 → 4u = $80 → 1u = $20. Check: 20 + 25 + 40 = 85."
      }
    ]
  };

  /* ---------- Rendering ---------- */
  function renderThumbnails() {
    if (!pages.length) {
      return '<div class="up-empty-thumbs">No pages added yet. Your pages will appear here as numbered thumbnails.</div>';
    }
    let pageNo = 0;
    return '<div class="up-thumbs">' + pages.map(function (p) {
      const label = p.isAnswerKey ? "Answer Key" : "Page " + (++pageNo);
      const preview = p.isPdf
        ? '<div class="up-thumb-pdf" aria-label="PDF document">📄<span>PDF</span></div>'
        : '<img src="' + esc(p.url) + '" alt="' + esc(label + ": " + p.name) + '">';
      return '<figure class="up-thumb' + (p.isAnswerKey ? " answer-key" : "") + '">' +
        '<div class="up-thumb-img">' + preview + '<span class="up-page-no">' + esc(label) + '</span></div>' +
        '<figcaption title="' + esc(p.name) + '">' + esc(p.name) + '<small>' + esc(formatSize(p.size)) + '</small></figcaption>' +
        '<button type="button" class="btn small danger" data-upload-act="remove-page" data-page-id="' + esc(p.id) + '" aria-label="Remove ' + esc(label) + '"' + (busy ? " disabled" : "") + '>✕ Remove</button>' +
      '</figure>';
    }).join("") + '</div>';
  }

  function renderProgress() {
    if (!progress) return "";
    return '<div class="up-progress" role="status" aria-live="polite">' +
      '<div class="up-progress-title">' + (progress.mode === "live" ? "☁️ Live marking pipeline" : "🧪 Demo marking pipeline") + '</div>' +
      '<ol class="up-steps">' + progress.steps.map(function (s, i) {
        const icon = s.state === "done" ? "✓" : s.state === "active" ? "●" : s.state === "error" ? "!" : String(i + 1);
        return '<li class="up-step ' + s.state + '"><span class="up-step-icon">' + icon + '</span><span>' + esc(s.label) + '</span></li>';
      }).join("") + '</ol>' +
    '</div>';
  }

  function renderResult(student) {
    if (!lastResult || lastResult.studentId !== student.studentId) return "";
    const a = lastResult.assessment;
    const sub = lastResult.submission;
    let html = '<div class="up-result">' +
      '<div class="up-result-head"><h3>✅ Marked result: ' + esc(a.title) + '</h3>' +
        '<span class="score-pill ' + (a.scorePct >= 75 ? "good" : "") + '">' + a.score + ' / ' + a.maxScore + ' (' + a.scorePct + '%)</span></div>' +
      (a.isDemoSample ? '<div class="up-demo-note">🧪 <b>Demo sample result.</b> In Demo Mode the uploaded pages are not actually read or marked — this realistic sample shows how a marked paper updates ' + esc(student.name) + '&#39;s profile. Real marking happens through the Tutor webhook (Live Mode) or by importing a marked JSON below.</div>' : '') +
      '<div class="up-badges"><span class="up-badge deleted">🗑️ Raw images deleted</span>' +
        '<span class="up-badge-time">Deleted at ' + esc(formatStamp(sub.imagesDeletedAt)) + '</span>' +
        '<span class="up-badge ok">🔒 Zero image data kept in this browser</span></div>';
    if ((a.mistakePatterns || []).length) {
      html += '<div class="up-result-block"><b>🔍 Mistake patterns</b><ul>' + a.mistakePatterns.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join("") + '</ul></div>';
    }
    html += '<div class="sw-grid">' +
      '<div class="sw-box strength"><b>💪 Strengths</b><span>' + ((a.strengths || []).length ? esc(a.strengths.join(" • ")) : "—") + '</span></div>' +
      '<div class="sw-box focus"><b>🎯 Focus Areas</b><span>' + ((a.focusAreas || []).length ? esc(a.focusAreas.join(" • ")) : "—") + '</span></div>' +
    '</div>';
    if (lastResult.followUps.length) {
      html += '<div class="up-result-block"><b>📝 New follow-up practice for ' + esc(student.name) + '</b>' +
        lastResult.followUps.map(function (q) {
          return '<div class="up-follow"><div class="up-follow-title">' + esc(q.title || "Follow-up question") + '</div><div>' + esc(q.prompt) + '</div>' +
            '<details><summary>Show answer &amp; method</summary><div><b>Answer:</b> ' + esc(q.answer || "—") + '</div>' + (q.method ? '<div>' + esc(q.method) + '</div>' : '') + '</details></div>';
        }).join("") + '</div>';
    }
    html += '<div class="up-actions"><button type="button" class="btn primary" data-portal-act="nav" data-view="dashboard">📊 See Updated Dashboard →</button></div>';
    html += '</div>';
    return html;
  }

  function statusPill(sub) {
    const map = {
      "uploaded": ["Uploaded", "pending"],
      "analysing": ["Analysing", "pending"],
      "results-saved": ["Results saved", "pending"],
      "purged": ["Marked", "done"],
      "failed": ["Failed", "bad"]
    };
    const s = map[sub.status] || [sub.status || "—", "pending"];
    return '<span class="up-status ' + s[1] + '">' + esc(s[0]) + '</span>';
  }

  function renderAudit(student, submissions) {
    let html = '<section class="panel">' +
      '<div class="panel-head"><div><h2>🧾 Submission &amp; Purge Audit Log</h2>' +
      '<p class="panel-sub">Every offline paper submitted for ' + esc(student.name) + ', with proof that the raw images were deleted. Only metadata is stored — never the images.</p></div></div>';
    if (!submissions.length) {
      html += '<div class="empty-box">No offline papers submitted yet for ' + esc(student.name) + '.</div>';
    } else {
      html += '<div class="up-audit-wrap"><table class="up-audit"><thead><tr>' +
        '<th>Paper</th><th>Subject</th><th>Date Completed</th><th>Pages</th><th>Score</th><th>Status</th><th>Raw Images</th>' +
        '</tr></thead><tbody>' + submissions.map(function (s) {
          const modeLabel = s.mode === "live" ? "Live" : s.mode === "import" ? "Imported JSON" : "Demo";
          return '<tr>' +
            '<td><b>' + esc(s.paperTitle) + '</b><small>' + esc(modeLabel) + ' • ' + esc(s.level) + '</small></td>' +
            '<td>' + esc(s.subject) + '</td>' +
            '<td>' + esc(s.completedDate) + '</td>' +
            '<td>' + (s.pageCount || 0) + '</td>' +
            '<td>' + (s.score != null && s.maxScore != null ? esc(s.score + " / " + s.maxScore) : "—") + '</td>' +
            '<td>' + statusPill(s) + '</td>' +
            '<td>' + (s.imagesDeleted
              ? '<span class="up-badge deleted">✓ Raw images deleted</span><small class="up-del-time">' + esc(formatStamp(s.imagesDeletedAt)) + '</small>'
              : '<span class="up-status pending">Awaiting purge</span>') + '</td>' +
          '</tr>';
        }).join("") + '</tbody></table></div>';
    }
    html += '</section>';
    return html;
  }

  function renderImport() {
    return '<section class="panel up-import">' +
      '<details id="upImportDetails"' + (importOpen ? " open" : "") + '>' +
        '<summary><span class="up-import-title">📥 Import Marked Result (JSON)</span><span class="panel-sub">For a parent: paste or upload a marked-assessment JSON from Zofie&#39;s Tutor to merge it into the active student&#39;s profile.</span></summary>' +
        '<div class="up-import-body">' +
          '<label class="up-label" for="upImportText">Marked assessment JSON<textarea id="upImportText" rows="10" spellcheck="false" placeholder="Paste the structured marked-assessment JSON here…">' + esc(importText) + '</textarea></label>' +
          '<div class="up-actions">' +
            '<label class="btn small up-file-btn">📂 Upload .json file<input id="upImportFile" type="file" accept="application/json,.json" class="sr-only"></label>' +
            '<button type="button" class="btn small" data-upload-act="load-sample">✨ Load sample JSON</button>' +
            '<button type="button" class="btn primary" data-upload-act="import-json">Merge into Active Student</button>' +
          '</div>' +
          (importErrors.length ? '<div class="up-errors" role="alert"><b>Could not import this JSON:</b><ul>' + importErrors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join("") + '</ul></div>' : '') +
        '</div>' +
      '</details>' +
    '</section>';
  }

  async function render(container, student) {
    if (!container || !student) return;
    const Z = root.ZofTutor;
    const submissions = await Z.Store.getSubmissions(student.studentId);
    if (!form.level) form.level = student.level === "Primary 6" ? "Primary 6" : "Primary 5";
    if (!form.completedDate) form.completedDate = todayLocal();
    const live = isLiveMode();
    const pageCount = pages.filter(function (p) { return !p.isAnswerKey; }).length;

    let html = "";
    html += '<section class="up-hero">' +
      '<div><div class="dash-eyebrow dark">Offline Test Papers • ' + esc(student.name) + '</div>' +
      '<h1>📤 Upload Paper</h1>' +
      '<p>Snap or upload a completed school paper. It is marked and analysed for strengths and weaknesses, then ' + esc(student.name) + '&#39;s Dashboard and follow-up practice are updated.</p></div>' +
      '<div class="up-mode-chip ' + (live ? "live" : "demo") + '">' + (live ? "☁️ Live Mode — private upload + marking webhook" : "🧪 Demo Mode — full pipeline simulated locally") + '</div>' +
    '</section>';

    html += '<div class="up-privacy" role="note"><span class="up-privacy-icon">🔒</span><div><b>Privacy-first:</b> Uploaded paper images are used only for marking and are automatically deleted the moment analysis finishes. Only your structured scores, topic strengths/weaknesses, and new practice questions are kept.</div></div>';

    if (notice) html += '<div class="up-notice ' + notice.kind + '" role="alert">' + esc(notice.text) + '</div>';

    html += '<div class="up-grid">';

    // Metadata form
    html += '<section class="panel"><div class="panel-head"><div><h2>1. Paper Details</h2><p class="panel-sub">Tell us which paper this is so the result is filed correctly.</p></div></div>' +
      '<div class="up-form">' +
        '<label class="up-label full">Paper Title<input id="upPaperTitle" type="text" maxlength="120" placeholder="e.g. 2025 Nanyang P5 WA2 Maths" value="' + esc(form.paperTitle) + '"></label>' +
        '<label class="up-label">Subject<select id="upSubject">' + ["Maths", "English", "Science", "Chinese"].map(function (s) {
          return '<option' + (form.subject === s ? " selected" : "") + '>' + s + '</option>';
        }).join("") + '</select></label>' +
        '<label class="up-label">Level<select id="upLevel">' + ["Primary 5", "Primary 6"].map(function (s) {
          return '<option' + (form.level === s ? " selected" : "") + '>' + s + '</option>';
        }).join("") + '</select></label>' +
        '<label class="up-label">Date Completed<input id="upDate" type="date" value="' + esc(form.completedDate) + '"></label>' +
        '<label class="up-toggle"><input id="upAnswerKeyToggle" type="checkbox"' + (form.includeAnswerKey ? " checked" : "") + '> Include Answer Key (optional)</label>' +
        '<div class="up-answer-key full"' + (form.includeAnswerKey ? "" : " hidden") + ' id="upAnswerKeyWrap">' +
          '<label class="btn small up-file-btn">🔑 Choose answer-key file(s)<input id="upAnswerKeyFile" type="file" accept="image/*,application/pdf" multiple class="sr-only"></label>' +
          '<span class="panel-sub">Answer-key pages are marked “Answer Key” and purged together with the paper.</span>' +
        '</div>' +
      '</div>' +
    '</section>';

    // Uploader
    html += '<section class="panel"><div class="panel-head"><div><h2>2. Add Pages</h2><p class="panel-sub">Images or PDFs, up to 10 MB each. Pages stay in this browser&#39;s memory only.</p></div></div>' +
      '<div class="up-drop" id="upDropZone" tabindex="0" role="button" aria-label="Drop paper pages here or choose files">' +
        '<div class="up-drop-icon">🗂️</div>' +
        '<div class="up-drop-title">Drag &amp; drop pages here</div>' +
        '<div class="panel-sub">or use one of the buttons below</div>' +
        '<div class="up-actions center">' +
          '<label class="btn primary up-file-btn">📁 Choose Files<input id="upPaperFiles" type="file" accept="image/*,application/pdf" multiple class="sr-only"' + (busy ? " disabled" : "") + '></label>' +
          '<label class="btn up-file-btn">📷 Take Photo<input id="upCameraFiles" type="file" accept="image/*" capture="environment" class="sr-only"' + (busy ? " disabled" : "") + '></label>' +
        '</div>' +
      '</div>' +
      '<div id="upThumbMount">' + renderThumbnails() + '</div>' +
    '</section>';

    html += '</div>';

    // Submit
    html += '<section class="panel up-submit-panel"><div class="panel-head"><div><h2>3. Submit for Marking</h2>' +
      '<p class="panel-sub">' + (live
        ? "Pages are uploaded to private temporary storage, marked by the Tutor webhook, and deleted straight after analysis."
        : "Demo Mode runs the whole pipeline on this device: staging, sample analysis, progress update and automatic purge.") + '</p></div>' +
      '<button type="button" class="btn primary lg" data-upload-act="submit"' + (busy || pageCount === 0 ? " disabled" : "") + '>🚀 Submit for Marking &amp; Auto-Purge</button></div>' +
      '<div id="upProgressMount">' + renderProgress() + '</div>' +
      '<div id="upResultMount">' + renderResult(student) + '</div>' +
    '</section>';

    html += renderAudit(student, submissions);
    html += renderImport();

    container.innerHTML = html;

    const det = document.getElementById("upImportDetails");
    if (det) det.addEventListener("toggle", function () { importOpen = det.open; });
  }

  function refreshThumbs() {
    const m = document.getElementById("upThumbMount");
    if (m) m.innerHTML = renderThumbnails();
    const btn = document.querySelector('[data-upload-act="submit"]');
    if (btn) btn.disabled = busy || pages.filter(function (p) { return !p.isAnswerKey; }).length === 0;
  }

  function setProgress(steps, idx, mode, errorAt) {
    progress = {
      mode: mode,
      steps: steps.map(function (label, i) {
        let state = "todo";
        if (errorAt != null && i === errorAt) state = "error";
        else if (i < idx) state = "done";
        else if (i === idx) state = "active";
        if (idx >= steps.length) state = "done";
        return { label: label, state: state };
      })
    };
    const m = document.getElementById("upProgressMount");
    if (m) m.innerHTML = renderProgress();
  }

  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  async function currentStudent() {
    const st = root.ZofTutor.Auth.getState();
    return root.ZofTutor.Store.getStudent(st.activeStudentId);
  }

  async function rerender() {
    const student = await currentStudent();
    const mount = document.getElementById("portalMount");
    if (student && mount) await render(mount, student);
  }

  function showResult(student, res, demo) {
    const followUps = Object.values((res.student && res.student.followUpQuestions) || {}).filter(function (q) {
      return q.assessmentId === res.assessment.assessmentId;
    });
    lastResult = { studentId: student.studentId, assessment: res.assessment, submission: res.submission, followUps: followUps, demo: demo };
  }

  /* ---------- Demo pipeline ---------- */
  async function runDemo(student, meta) {
    const Z = root.ZofTutor;
    const steps = [
      "1. Staging pages in memory",
      "2. Marking & analysing topic patterns",
      "3. Updating Dashboard & topic mastery",
      "4. Purging all raw test images"
    ];
    const pageCount = pages.filter(function (p) { return !p.isAnswerKey; }).length;
    const answerKey = pages.some(function (p) { return p.isAnswerKey; }) || meta.includeAnswerKey;

    setProgress(steps, 0, "demo");
    const sub = await Z.Store.recordPaperSubmission(student.studentId, {
      paperTitle: meta.paperTitle, subject: meta.subject, level: meta.level, completedDate: meta.completedDate,
      pageCount: pageCount, answerKeyIncluded: answerKey, status: "uploaded", imagesDeleted: false, mode: "demo"
    });
    await wait(700);

    setProgress(steps, 1, "demo");
    await Z.Store.recordPaperSubmission(student.studentId, Object.assign({}, sub, { status: "analysing" }));
    const payload = buildDemoAssessment(student, meta, sub.submissionId, pageCount, answerKey);
    await wait(1100);

    setProgress(steps, 2, "demo");
    const res = await Z.Store.applyMarkedAssessment(student.studentId, payload);
    await wait(800);

    setProgress(steps, 3, "demo");
    purgePagesInMemory();
    await wait(700);

    if (!res.ok) {
      setProgress(steps, 2, "demo", 2);
      notice = { kind: "error", text: "Could not save the demo result: " + res.errors.join(" ") };
      return;
    }
    setProgress(steps, steps.length, "demo");
    showResult(student, res, true);
    form.paperTitle = "";
  }

  /* ---------- Live pipeline ---------- */
  async function loadFirebaseStorage() {
    const base = "https://www.gstatic.com/firebasejs/10.12.5/";
    const [appMod, stMod, fsMod] = await Promise.all([
      import(base + "firebase-app.js"),
      import(base + "firebase-storage.js"),
      import(base + "firebase-firestore.js")
    ]);
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(root.ZofTutor.FIREBASE_CONFIG);
    return { storage: stMod.getStorage(app), stMod: stMod, db: fsMod.getFirestore(app), fsMod: fsMod, auth: (await import(base + "firebase-auth.js")).getAuth(app) };
  }

  function safeName(name, i) {
    return String(i + 1).padStart(2, "0") + "-" + String(name || "page").replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
  }

  async function runLive(student, meta) {
    const Z = root.ZofTutor;
    const steps = ["Uploaded", "Analysing", "Structured Results Saved", "Raw Images Purged"];
    const cfg = Z.FIREBASE_CONFIG || {};
    const submissionId = "sub-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
    const pageCount = pages.filter(function (p) { return !p.isAnswerKey; }).length;
    const answerKey = pages.some(function (p) { return p.isAnswerKey; }) || meta.includeAnswerKey;
    const prefix = "temp-uploads/" + student.studentId + "/" + submissionId + "/";

    setProgress(steps, 0, "live");
    const fb = await loadFirebaseStorage();
    const files = pages.map(function (p, i) {
      return { path: prefix + (p.isAnswerKey ? "answer-key-" : "") + safeName(p.name, i), type: p.type, answerKey: p.isAnswerKey };
    });
    for (let i = 0; i < pages.length; i++) {
      const ref = fb.stMod.ref(fb.storage, files[i].path);
      await fb.stMod.uploadBytes(ref, pages[i].file, { contentType: pages[i].type });
    }
    // Local previews are no longer needed once the temporary copies are staged.
    purgePagesInMemory();

    const base = {
      submissionId: submissionId, paperTitle: meta.paperTitle, subject: meta.subject, level: meta.level,
      completedDate: meta.completedDate, pageCount: pageCount, answerKeyIncluded: answerKey,
      status: "uploaded", imagesDeleted: false, mode: "live"
    };
    await Z.Store.recordPaperSubmission(student.studentId, base);

    const headers = { "Content-Type": "application/json" };
    try {
      if (fb.auth.currentUser) headers.Authorization = "Bearer " + (await fb.auth.currentUser.getIdToken());
    } catch (e) {}
    const resp = await fetch(String(cfg.webhookUrl).trim(), {
      method: "POST",
      headers: headers,
      body: JSON.stringify({
        studentId: student.studentId,
        submissionId: submissionId,
        storagePrefix: prefix,
        files: files,
        paperTitle: meta.paperTitle,
        subject: meta.subject,
        level: meta.level,
        completedDate: meta.completedDate,
        answerKeyIncluded: answerKey
      })
    });
    if (!resp.ok) throw new Error("Marking webhook responded with HTTP " + resp.status);

    setProgress(steps, 1, "live");
    await Z.Store.recordPaperSubmission(student.studentId, Object.assign({}, base, { status: "analysing" }));

    // The webhook may answer directly with the structured result…
    let direct = null;
    try {
      const txt = await resp.text();
      if (txt) {
        const parsed = JSON.parse(txt);
        if (parsed && (parsed.assessment || parsed.paperTitle || parsed.title)) direct = parsed;
      }
    } catch (e) { direct = null; }

    if (direct) {
      direct.submissionId = submissionId;
      direct.mode = "live";
      const res = await Z.Store.applyMarkedAssessment(student.studentId, direct);
      if (!res.ok) throw new Error(res.errors.join(" "));
      setProgress(steps, steps.length, "live");
      showResult(student, res, false);
      return;
    }

    // …or write it to Firestore asynchronously; poll the submission metadata.
    const started = Date.now();
    const subRef = fb.fsMod.doc(fb.db, "students", student.studentId, "submissions", submissionId);
    while (Date.now() - started < LIVE_WAIT_MS) {
      await wait(3000);
      let data = null;
      try { const snap = await fb.fsMod.getDoc(subRef); data = snap.exists() ? snap.data() : null; } catch (e) {}
      if (!data) continue;
      if (data.status === "results-saved") setProgress(steps, 2, "live");
      if (data.imagesDeleted && data.assessmentId) {
        const fresh = await Z.Store.getStudent(student.studentId);
        // Pull the structured assessment written by the marker into the local mirror.
        try {
          const aSnap = await fb.fsMod.getDoc(fb.fsMod.doc(fb.db, "students", student.studentId, "assessments", data.assessmentId));
          if (aSnap.exists() && fresh) {
            fresh.assessments = fresh.assessments || {};
            if (!fresh.assessments[data.assessmentId]) {
              const remote = aSnap.data();
              const merged = await Z.Store.applyMarkedAssessment(student.studentId, Object.assign({}, remote, {
                paperTitle: remote.title || remote.paperTitle, submissionId: submissionId, mode: "live"
              }));
              if (merged.ok) { setProgress(steps, steps.length, "live"); showResult(student, merged, false); return; }
            }
          }
        } catch (e) {}
        await Z.Store.recordPaperSubmission(student.studentId, Object.assign({}, base, data, { submissionId: submissionId }));
        setProgress(steps, steps.length, "live");
        return;
      }
      if (data.status === "failed") throw new Error("The marking service reported a failure. Raw images are still removed by the 24-hour safety net.");
    }
    notice = { kind: "info", text: "Your paper was uploaded and is being marked. The result and the “Raw images deleted” confirmation will appear in the audit log once marking finishes." };
  }

  async function submit() {
    if (busy) return;
    readFormFromDom();
    const student = await currentStudent();
    if (!student) return;
    if (!pages.filter(function (p) { return !p.isAnswerKey; }).length) {
      notice = { kind: "error", text: "Please add at least one page of the completed paper first." };
      await rerender();
      return;
    }
    const meta = {
      paperTitle: (form.paperTitle || "").trim() || ("Offline " + form.subject + " Paper — " + (form.completedDate || todayLocal())),
      subject: form.subject || "Maths",
      level: form.level || "Primary 5",
      completedDate: form.completedDate || todayLocal(),
      includeAnswerKey: Boolean(form.includeAnswerKey)
    };
    busy = true;
    notice = null;
    lastResult = null;
    await rerender();
    const live = isLiveMode();
    try {
      if (live) await runLive(student, meta);
      else await runDemo(student, meta);
      if (!notice || notice.kind !== "error") ui().toast("Paper analysed — raw images deleted 🗑️");
    } catch (err) {
      purgePagesInMemory();
      notice = { kind: "error", text: "Submission could not be completed: " + (err && err.message ? err.message : err) + ". Any local page previews were cleared." };
      if (progress) progress.steps.forEach(function (s) { if (s.state === "active") s.state = "error"; });
    }
    busy = false;
    await rerender();
    if (root.ZofTutor.App && root.ZofTutor.App.refreshStudent) await root.ZofTutor.App.refreshStudent();
  }

  async function importJson() {
    const ta = document.getElementById("upImportText");
    importText = ta ? ta.value : importText;
    importOpen = true;
    importErrors = [];
    let parsed;
    try {
      parsed = JSON.parse(importText);
    } catch (e) {
      importErrors = ["This is not valid JSON: " + e.message];
      await rerender();
      return;
    }
    const student = await currentStudent();
    if (!student) return;
    if (parsed && typeof parsed === "object") parsed.mode = "import";
    const res = await root.ZofTutor.Store.applyMarkedAssessment(student.studentId, parsed);
    if (!res.ok) {
      importErrors = res.errors;
      await rerender();
      return;
    }
    importText = "";
    showResult(student, res, false);
    progress = null;
    ui().toast("Marked result merged into " + student.name + "'s profile ✅");
    await rerender();
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", async function (e) {
    const el = e.target.closest("[data-upload-act]");
    if (!el) return;
    const act = el.dataset.uploadAct;
    if (act === "remove-page") {
      if (busy) return;
      readFormFromDom();
      removePage(el.dataset.pageId);
      refreshThumbs();
    } else if (act === "submit") {
      await submit();
    } else if (act === "load-sample") {
      importText = JSON.stringify(SAMPLE_IMPORT, null, 2);
      importErrors = [];
      importOpen = true;
      const ta = document.getElementById("upImportText");
      if (ta) ta.value = importText;
      const det = document.getElementById("upImportDetails");
      if (det) det.open = true;
    } else if (act === "import-json") {
      await importJson();
    }
  });

  document.addEventListener("change", async function (e) {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === "upPaperFiles" || t.id === "upCameraFiles") {
      if (busy) return;
      readFormFromDom();
      addFiles(t.files, false);
      t.value = "";
      await rerender();
    } else if (t.id === "upAnswerKeyFile") {
      if (busy) return;
      readFormFromDom();
      addFiles(t.files, true);
      t.value = "";
      await rerender();
    } else if (t.id === "upAnswerKeyToggle") {
      readFormFromDom();
      const wrap = document.getElementById("upAnswerKeyWrap");
      if (wrap) wrap.hidden = !t.checked;
    } else if (t.id === "upImportFile") {
      const f = t.files && t.files[0];
      if (!f) return;
      importOpen = true;
      try {
        importText = await f.text();
        importErrors = [];
      } catch (err) {
        importErrors = ["Could not read that file."];
      }
      t.value = "";
      await rerender();
    } else if (["upPaperTitle", "upSubject", "upLevel", "upDate"].indexOf(t.id) !== -1) {
      readFormFromDom();
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "upImportText") importText = e.target.value;
    if (e.target && e.target.id === "upPaperTitle") form.paperTitle = e.target.value;
  });

  document.addEventListener("dragenter", function (e) {
    if (!e.target.closest || !e.target.closest("#upDropZone")) return;
    e.preventDefault();
    dragDepth++;
    document.getElementById("upDropZone").classList.add("dragover");
  });
  document.addEventListener("dragover", function (e) {
    if (!e.target.closest || !e.target.closest("#upDropZone")) return;
    e.preventDefault();
  });
  document.addEventListener("dragleave", function (e) {
    if (!e.target.closest || !e.target.closest("#upDropZone")) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) document.getElementById("upDropZone").classList.remove("dragover");
  });
  document.addEventListener("drop", async function (e) {
    const zone = e.target.closest && e.target.closest("#upDropZone");
    if (!zone) {
      // Never let the browser navigate away to a dropped file on this view.
      if (document.getElementById("upDropZone") && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) e.preventDefault();
      return;
    }
    e.preventDefault();
    dragDepth = 0;
    if (busy) return;
    readFormFromDom();
    addFiles(e.dataTransfer.files, false);
    await rerender();
  });

  // If the page is closed mid-way, release any in-memory previews.
  window.addEventListener("pagehide", function () { purgePagesInMemory(); });

  root.ZofTutor.UploadPaper = {
    render: render,
    purgePagesInMemory: purgePagesInMemory,
    getInMemoryPageCount: function () { return pages.length; },
    isLiveMode: isLiveMode
  };
})(window);
