/* RoboPad Tutor Portal — Dashboard View */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }

  function formatTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      return d.toLocaleString("en-SG", {
        day: "numeric", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit"
      });
    } catch (e) { return iso; }
  }

  function render(container, student, authState) {
    if (!container || !student) return;
    const Z = root.ZofTutor;
    const stats = student.stats || {};
    const recs = Z.Store.getAdaptiveRecommendations(student, Z.QUESTIONS);
    const topics = Z.TOPICS || [];
    const sessions = Object.values(student.sessions || {}).sort(function (a, b) {
      return String(b.startedAt).localeCompare(String(a.startedAt));
    });
    const assessments = Object.values(student.assessments || {}).sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });

    const strengths = [];
    const focusTopics = [];
    topics.forEach(function (t) {
      const tm = (student.topicMastery && student.topicMastery[t.id]) || { masteryScore: 0, status: "focus" };
      if (tm.status === "strength") strengths.push(t.label);
      else if (tm.status === "focus") focusTopics.push(t.label);
    });

    const firstRecId = recs.length ? recs[0].question.id : 1;

    let html = "";

    // Welcome Hero Banner
    html += '<section class="dash-hero">' +
      '<div class="dash-hero-text">' +
        '<div class="dash-eyebrow">' + esc(student.level) + (student.school ? ' • ' + esc(student.school) : '') + ' • Target: ' + esc(student.targetExam || 'PSLE') + '</div>' +
        '<h1>Welcome back, ' + esc(student.name) + '! ' + esc(student.avatar || '🌟') + '</h1>' +
        '<p>Every model you draw and every step you finish builds real PSLE confidence. Ready for today&#39;s visual practice?</p>' +
      '</div>' +
      '<div class="dash-hero-actions">' +
        '<button class="btn primary lg" data-portal-act="jump-question" data-qid="' + firstRecId + '">🚀 Start Next Recommended (Q' + firstRecId + ')</button>' +
        '<button class="btn ghost-light" data-portal-act="nav" data-view="upload-paper">📤 Upload Offline Paper</button>' +
        '<button class="btn ghost-light" data-portal-act="nav" data-view="study-board">📋 View Cheat Sheets</button>' +
      '</div>' +
    '</section>';

    // KPI Cards
    html += '<section class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-icon blue">🗓️</div><div><div class="kpi-val" id="kpi-sessions">' + (stats.sessionsCompleted || 0) + '</div><div class="kpi-lbl">Sessions Logged</div></div></div>' +
      '<div class="kpi-card"><div class="kpi-icon purple">✅</div><div><div class="kpi-val" id="kpi-mastered">' + (stats.exercisesMastered || 0) + ' / ' + Z.QUESTIONS.length + '</div><div class="kpi-lbl">Exercises Mastered</div></div></div>' +
      '<div class="kpi-card"><div class="kpi-icon green">🧠</div><div><div class="kpi-val" id="kpi-brain">' + (stats.brainChecksPassed || 0) + ' / ' + Z.QUESTIONS.length + '</div><div class="kpi-lbl">Brain Checks Passed</div></div></div>' +
      '<div class="kpi-card"><div class="kpi-icon amber">📈</div><div><div class="kpi-val" id="kpi-mastery">' + (stats.averageMasteryPct || 0) + '%</div><div class="kpi-lbl">Average Topic Mastery</div></div></div>' +
    '</section>';

    // Two-column layout: Adaptive Queue + Topic Mastery
    html += '<div class="dash-two-col">';

    // Left: Adaptive "Recommended Next Up" Queue
    html += '<section class="panel">' +
      '<div class="panel-head">' +
        '<div><h2>🎯 Adaptive "Recommended Next Up"</h2><p class="panel-sub">Automatically prioritises your lowest-mastery topics and Tier 1 foundations before Tier 2 PSLE twists.</p></div>' +
      '</div>';

    if (recs.length === 0) {
      html += '<div class="empty-celebrate">🏆 Incredible work, ' + esc(student.name) + '! You have mastered all 12 questions and passed every Quick Brain Check!</div>';
    } else {
      html += '<div class="rec-list">' + recs.map(function (r, idx) {
        const q = r.question;
        return '<div class="rec-card">' +
          '<div class="rec-rank">#' + (idx + 1) + '</div>' +
          '<div class="rec-body">' +
            '<div class="rec-tags">' +
              '<span class="tag' + (q.fun ? ' fun' : '') + '">Q' + q.id + (q.fun ? ' 🎈 Fun Story' : '') + '</span>' +
              '<span class="tag skill">' + esc(q.topicLabel) + '</span>' +
              '<span class="tag link">Tier ' + q.tier + '</span>' +
            '</div>' +
            '<div class="rec-title">' + esc(q.title) + '</div>' +
            '<div class="rec-reason">' + esc(r.reason) + '</div>' +
          '</div>' +
          '<button class="btn primary small" data-portal-act="jump-question" data-qid="' + q.id + '">Practise →</button>' +
        '</div>';
      }).join("") + '</div>';
    }

    // Strengths & Focus Summary Strip
    html += '<div class="sw-grid">' +
      '<div class="sw-box strength"><b>💪 Current Strengths</b><span>' + (strengths.length ? esc(strengths.join(", ")) : "Complete Tier 1 & Brain Checks to unlock strengths!") + '</span></div>' +
      '<div class="sw-box focus"><b>🎯 Priority Focus Areas</b><span>' + (focusTopics.length ? esc(focusTopics.slice(0, 3).join(", ")) + (focusTopics.length > 3 ? " +" + (focusTopics.length - 3) + " more" : "") : "None — brilliant across all topics!") + '</span></div>' +
    '</div>';
    html += '</section>';

    // Right: Topic Mastery Breakdown
    html += '<section class="panel">' +
      '<div class="panel-head">' +
        '<div><h2>📊 Topic Mastery Breakdown</h2><p class="panel-sub">Tracks mastered questions (70%) + Quick Brain Checks (30%) per PSLE heuristic.</p></div>' +
      '</div>' +
      '<div class="topic-list">' + topics.map(function (t) {
        const tm = (student.topicMastery && student.topicMastery[t.id]) || { masteryScore: 0, status: "focus", masteredQuestionIds: [], brainCheckQuestionIds: [], baselineNote: "" };
        const topicQs = Z.QUESTIONS.filter(function (q) { return q.topicId === t.id; });
        const nextQ = topicQs.find(function (q) { return (tm.masteredQuestionIds || []).indexOf(q.id) === -1; }) || topicQs[0];
        const statusLabel = tm.status === "strength" ? "Strength" : tm.status === "developing" ? "Developing" : "Focus Area";
        return '<div class="topic-row">' +
          '<div class="topic-top">' +
            '<div class="topic-name"><span>' + t.icon + '</span> <b>' + esc(t.label) + '</b> <span class="badge ' + tm.status + '">' + statusLabel + '</span></div>' +
            '<div class="topic-right"><span class="topic-pct">' + tm.masteryScore + '%</span> <button class="btn small" data-portal-act="jump-question" data-qid="' + nextQ.id + '">Go to Q' + nextQ.id + '</button></div>' +
          '</div>' +
          '<div class="bar topic-bar ' + tm.status + '"><i style="width:' + tm.masteryScore + '%"></i></div>' +
          '<div class="topic-meta">' +
            '<span>Mastered: ' + (tm.masteredQuestionIds || []).length + '/' + topicQs.length + ' • Brain Checks: ' + (tm.brainCheckQuestionIds || []).length + '/' + topicQs.length + '</span>' +
            (tm.baselineNote ? '<span class="topic-note">' + esc(tm.baselineNote) + '</span>' : '') +
            (tm.paperNote ? '<span class="topic-note">📄 ' + esc(tm.paperNote) + '</span>' : '') +
          '</div>' +
        '</div>';
      }).join("") + '</div>' +
    '</section>';

    html += '</div>'; // end dash-two-col

    // Bottom Section: Session & Past Paper History
    html += '<section class="panel">' +
      '<div class="panel-head">' +
        '<div><h2>📜 Session &amp; Past Paper History</h2><p class="panel-sub">Real-time practice sessions alongside school paper baselines (stored under <code>students/' + esc(student.studentId) + '</code>).</p></div>' +
      '</div>' +
      '<div class="history-grid">';

    // Assessments column
    html += '<div class="history-col"><h3>📝 School Papers &amp; Diagnostics</h3>';
    if (assessments.length === 0) {
      html += '<div class="empty-box">No past papers logged yet for ' + esc(student.name) + '. Practice sessions will appear automatically as soon as you try a question!</div>';
    } else {
      html += assessments.map(function (a) {
        return '<div class="history-card assessment">' +
          '<div class="hc-top"><b>' + esc(a.title) + '</b><span class="score-pill">' + a.score + ' / ' + a.maxScore + ' (' + a.scorePct + '%)</span></div>' +
          '<div class="hc-meta">Completed: ' + esc(a.date) + ' • ' + Object.keys(a.sectionBreakdown || {}).map(function (k) { return esc(k + ': ' + a.sectionBreakdown[k]); }).join(' • ') + '</div>' +
          (a.type === "offline-paper"
            ? '<button class="btn small" style="margin-top:8px" data-portal-act="nav" data-view="upload-paper">View Upload &amp; Purge Log →</button>'
            : '<button class="btn small" style="margin-top:8px" data-portal-act="nav" data-view="study-board">Open Full WA1 Diagnostic →</button>') +
          (a.type === "offline-paper" && a.isDemoSample ? '<div class="hc-meta"><i>Demo sample result — not a real marking of the uploaded pages.</i></div>' : '') +
          (a.type === "offline-paper" && (a.mistakePatterns || []).length ? '<div class="hc-meta">Mistake patterns: ' + esc(a.mistakePatterns.join(' • ')) + '</div>' : '') +
          (a.type === "offline-paper" ? '<div class="hc-meta">🗑️ Raw images deleted</div>' : '') +
        '</div>';
      }).join("");
    }
    html += '</div>';

    // Live Practice Sessions column
    html += '<div class="history-col"><h3>⚡ Live Practice Sessions</h3>';
    if (sessions.length === 0) {
      html += '<div class="empty-box">No practice sessions logged yet. Answer your first question in the Practice Trainer and your session will appear here immediately!</div>';
    } else {
      html += sessions.slice(0, 6).map(function (s) {
        return '<div class="history-card session">' +
          '<div class="hc-top"><b>Practice Session</b><span class="score-pill good">' + s.questionsCorrect + ' / ' + s.questionsAttempted + ' correct (' + s.scorePct + '%)</span></div>' +
          '<div class="hc-meta">' + formatTime(s.startedAt) + ' • Brain Checks: ' + (s.brainChecksPassed || 0) + ' • Topics: ' + (s.topicsCovered || []).length + '</div>' +
        '</div>';
      }).join("");
    }
    html += '</div>';

    html += '</div></section>';

    // Follow-up practice questions generated from marked offline papers (this student only)
    const followUps = Object.values(student.followUpQuestions || {}).sort(function (a, b) {
      return String(b.addedAt).localeCompare(String(a.addedAt));
    });
    if (followUps.length) {
      const topicLabel = {};
      topics.forEach(function (t) { topicLabel[t.id] = t.label; });
      html += '<section class="panel">' +
        '<div class="panel-head"><div><h2>📝 Follow-up Practice from Marked Papers</h2><p class="panel-sub">New questions chosen for ' + esc(student.name) + ' from the weaknesses found in uploaded offline papers.</p></div></div>' +
        '<div class="rec-list">' + followUps.map(function (q) {
          return '<div class="rec-card"><div class="rec-rank">✏️</div><div class="rec-body">' +
            '<div class="rec-tags">' + (q.topicId && topicLabel[q.topicId] ? '<span class="tag skill">' + esc(topicLabel[q.topicId]) + '</span>' : '') + '</div>' +
            '<div class="rec-title">' + esc(q.title || "Follow-up question") + '</div>' +
            '<div class="rec-reason">' + esc(q.prompt) + '</div>' +
            '<details class="up-follow-answer"><summary>Show answer &amp; method</summary><div><b>Answer:</b> ' + esc(q.answer || "—") + '</div>' + (q.method ? '<div>' + esc(q.method) + '</div>' : '') + '</details>' +
          '</div></div>';
        }).join("") + '</div></section>';
    }

    container.innerHTML = html;
  }

  root.ZofTutor.Dashboard = { render: render };
})(window);
