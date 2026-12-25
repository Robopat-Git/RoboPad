/* RoboPad Tutor Portal — Study Board & Mini Cheat-Sheet Gallery */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  let activeFilter = "all";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }

  function setFilter(f) {
    activeFilter = f || "all";
  }

  function render(container, student) {
    if (!container) return;
    const Z = root.ZofTutor;
    const sheets = Z.CHEATSHEETS || [];
    const filtered = activeFilter === "all" ? sheets : sheets.filter(function (c) { return c.group === activeFilter; });

    let html = "";

    // WA1 Diagnostic Summary Card
    html += '<section class="panel wa1-panel">' +
      '<div class="wa1-head">' +
        '<div>' +
          '<div class="dash-eyebrow dark">Baseline Paper Diagnostic • 19 December 2026</div>' +
          '<h2>Henry Park Primary School — 2025 P5 Maths WA1</h2>' +
          '<p class="panel-sub">Strong fundamentals on Q1–Q7 (100% accuracy!). All 18 lost marks trace back to three very fixable habits.</p>' +
        '</div>' +
        '<div class="wa1-score-box">' +
          '<div class="wa1-score">12 <span>/ 30</span></div>' +
          '<div class="wa1-sub">40% • Sec A: 8/14 • Sec B: 4/16</div>' +
        '</div>' +
      '</div>' +
      '<div class="wa1-grid">' +
        '<div class="wa1-card green">' +
          '<h3>🌟 What Zofie Already Does Well</h3>' +
          '<ul>' +
            '<li><b>100% on Q1–Q7:</b> Whole numbers, fractions, multiples &amp; order of operations are solid.</li>' +
            '<li><b>Great exam habits:</b> Neat working, boxing keywords ("height") and underlining bases.</li>' +
            '<li><b>Strong setup instinct:</b> Correctly drew models / boxed the cycle on Q9, Q15 and Q18.</li>' +
          '</ul>' +
        '</div>' +
        '<div class="wa1-card amber">' +
          '<h3>🔍 3 Fixable Mistake Patterns</h3>' +
          '<ul>' +
            '<li><b>Stopping right before the finish (+8 marks):</b> Q8, Q9, Q15 &amp; Q18 had the right setup — just needed the last 2 arithmetic steps!</li>' +
            '<li><b>Quick checking slips (+4 marks):</b> Subtracting side segments first (Q12: 19 − 5 = 14) and testing BOTH packages (Q14).</li>' +
            '<li><b>4 PSLE Power Hacks:</b> Branching Tree (Q10), Half-of-Rectangle (Q16), 1u + Constant (Q17), 3-Step Cycle Rule (Q18).</li>' +
          '</ul>' +
        '</div>' +
        '<div class="wa1-card purple">' +
          '<h3>🏆 3 Golden Exam Habits</h3>' +
          '<ol>' +
            '<li><b>Never leave an MCQ blank</b> — eliminate impossible options and always finish your model!</li>' +
            '<li><b>Write every sub-segment directly on the diagram</b> before applying any area formula.</li>' +
            '<li><b>Re-read the final sentence</b> ("at first", "spent altogether", "least amount") before writing your answer.</li>' +
          '</ol>' +
        '</div>' +
      '</div>' +
    '</section>';

    // Filterable Cheat Sheet Gallery
    html += '<section class="panel">' +
      '<div class="panel-head wrap">' +
        '<div><h2>🎨 9 Mini Cheat-Sheet Infographics</h2><p class="panel-sub">Click any cheat sheet to zoom in full-screen for revision or printing.</p></div>' +
        '<div class="filter-bar">' +
          '<button class="btn small' + (activeFilter === "all" ? ' on' : '') + '" data-portal-act="cs-filter" data-filter="all">All (9)</button>' +
          '<button class="btn small' + (activeFilter === "quick-wins" ? ' on' : '') + '" data-portal-act="cs-filter" data-filter="quick-wins">Quick Wins (3)</button>' +
          '<button class="btn small' + (activeFilter === "checking-fixes" ? ' on' : '') + '" data-portal-act="cs-filter" data-filter="checking-fixes">Checking Fixes (2)</button>' +
          '<button class="btn small' + (activeFilter === "power-hacks" ? ' on' : '') + '" data-portal-act="cs-filter" data-filter="power-hacks">PSLE Power Hacks (4)</button>' +
        '</div>' +
      '</div>' +
      '<div class="cs-grid">' + filtered.map(function (c) {
        const matchQ = Z.QUESTIONS.find(function (q) { return q.topicId === c.topicId; }) || Z.QUESTIONS[0];
        return '<article class="cs-card">' +
          '<button class="cs-thumb" data-portal-act="open-lightbox" data-cs-id="' + esc(c.id) + '" aria-label="Zoom ' + esc(c.title) + '">' +
            '<img src="' + esc(c.file) + '" alt="' + esc(c.q + ' — ' + c.title) + '" loading="lazy">' +
            '<span class="cs-zoom-badge">🔍 Zoom</span>' +
          '</button>' +
          '<div class="cs-body">' +
            '<div class="cs-tags"><span class="tag">' + esc(c.q) + '</span><span class="tag skill">' + esc(c.groupLabel) + '</span></div>' +
            '<h3>' + esc(c.title) + '</h3>' +
            '<p>' + esc(c.takeaway) + '</p>' +
            '<div class="cs-actions">' +
              '<button class="btn small" data-portal-act="open-lightbox" data-cs-id="' + esc(c.id) + '">View Full Size</button>' +
              '<button class="btn small primary" data-portal-act="jump-question" data-qid="' + matchQ.id + '">Practise Topic →</button>' +
            '</div>' +
          '</div>' +
        '</article>';
      }).join("") + '</div>' +
    '</section>';

    container.innerHTML = html;
  }

  root.ZofTutor.StudyBoard = {
    render: render,
    setFilter: setFilter
  };
})(window);
