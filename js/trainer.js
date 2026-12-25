/* RoboPad Tutor Portal — Interactive PSLE Maths Visual Trainer View
 * Integrates all 12 verified questions, interactive SVGs, progressive hints,
 * visual worked solutions, Quick Brain Checks, confetti & real-time PortalStore sync.
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  function freshVizState() {
    return {
      tier: 1, sel: { 1: 1, 2: 7 },
      mastered: [], brain: [], answers: {}, follow: {}, hints: {}, seen: {},
      q1Stage: 1, q1Tapped: [], q7Stage: 1, q7Tapped: [],
      q2Step: 1, q8Step: 0,
      q3ShowBase: false, q3ShowHeight: false,
      b4: { pa: 0, pb: 0, a: 0, c: 0 }, b10: { pa: 0, pb: 0, a: 0, c: 0 },
      q5ShadedA: [], q5ShadedB: [],
      q6BoxCycle: false, q6ShowRem: false,
      q9ShowGap: false, q9ShowAreas: false,
      q11Mode: "tue", q11ShowEq: false,
      q12ShowCycle: false, q12ShowIntro: false
    };
  }

  let S = freshVizState();
  let currentStudent = null;
  let containerEl = null;
  const feedback = {};
  const followMsg = {};

  function normalise(raw) {
    return String(raw || "").toLowerCase()
      .replace(/\$/g, "")
      .replace(/cm²|cm2|sq\s*cm/g, "")
      .replace(/stickers?|marbles?|pages?|beads?|dollars?|cupcakes?|crackers?|notes?|fish/g, "")
      .replace(/,/g, "")
      .replace(/\s+/g, "")
      .trim();
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function byId(id) { return root.ZofTutor.QUESTIONS.find(function (q) { return q.id === id; }); }
  function personalise(str) {
    const nm = (currentStudent && currentStudent.name) ? currentStudent.name : "Zofie";
    return String(str).replace(/Zofie/g, nm);
  }

  function hydrateFromStudent(student) {
    const prevId = currentStudent ? currentStudent.studentId : null;
    currentStudent = student;
    if (prevId !== student.studentId) {
      S = freshVizState();
      Object.keys(feedback).forEach(function (k) { delete feedback[k]; });
      Object.keys(followMsg).forEach(function (k) { delete followMsg[k]; });
    }
    const mastered = [];
    const brain = [];
    Object.values(student.topicMastery || {}).forEach(function (tm) {
      (tm.masteredQuestionIds || []).forEach(function (id) { if (mastered.indexOf(id) === -1) mastered.push(id); });
      (tm.brainCheckQuestionIds || []).forEach(function (id) { if (brain.indexOf(id) === -1) brain.push(id); });
    });
    S.mastered = mastered;
    S.brain = brain;
    const ts = student.trainerState || {};
    if (ts.tier) S.tier = ts.tier;
    if (ts.sel) S.sel = Object.assign({ 1: 1, 2: 7 }, ts.sel);
    if (ts.answers) S.answers = Object.assign({}, ts.answers);
    if (ts.follow) S.follow = Object.assign({}, ts.follow);
    if (ts.hints) S.hints = Object.assign({}, ts.hints);
    if (ts.seen) S.seen = Object.assign({}, ts.seen);
  }

  function persistLocalTrainerState() {
    if (!currentStudent) return;
    root.ZofTutor.Store.saveTrainerState(currentStudent.studentId, {
      tier: S.tier, sel: S.sel, answers: S.answers, follow: S.follow, hints: S.hints, seen: S.seen
    });
  }

  function jumpToQuestion(qid) {
    const id = Math.max(1, Math.min(12, Number(qid) || 1));
    S.tier = id <= 6 ? 1 : 2;
    S.sel[S.tier] = id;
    persistLocalTrainerState();
  }

  function render(container, student) {
    if (container) containerEl = container;
    if (student) hydrateFromStudent(student);
    if (!containerEl || !currentStudent) return;

    const Z = root.ZofTutor;
    const q = byId(S.sel[S.tier]);
    const mastered = S.mastered.indexOf(q.id) !== -1;
    const hl = S.hints[q.id] || 0;
    const fb = feedback[q.id];
    const esc = Z.SVG.esc;
    const ids = S.tier === 1 ? [1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12];
    const idx = ids.indexOf(q.id);

    let h = "";

    // Progress Bar Strip
    h += '<div class="progress">' +
      '<div class="meter"><div class="lbl"><span>⭐ Exercises Mastered (' + esc(currentStudent.name) + ')</span><span id="mCount">' + S.mastered.length + ' / 12 Mastered</span></div><div class="bar m"><i style="width:' + (S.mastered.length / 12 * 100) + '%"></i></div></div>' +
      '<div class="meter"><div class="lbl"><span>🧠 Quick Brain Checks</span><span id="bCount">' + S.brain.length + ' / 12 Brain Checks</span></div><div class="bar b"><i style="width:' + (S.brain.length / 12 * 100) + '%"></i></div></div>' +
      '<button class="btn small danger" data-act="reset" title="Reset this student&#39;s practice progress">Reset progress</button>' +
    '</div>';

    // Tier Tabs
    h += '<div class="tabs">' +
      '<button class="tab' + (S.tier === 1 ? ' on' : '') + '" data-act="tier" data-tier="1"><b>Tier 1: Mastery Checks (Q1–Q6)</b><span>Drills core P5/PSLE foundations &amp; WA1 gaps</span></button>' +
      '<button class="tab' + (S.tier === 2 ? ' on' : '') + '" data-act="tier" data-tier="2"><b>Tier 2: Spanner in the Works (Q7–Q12)</b><span>Classic PSLE twists to test deep understanding</span></button>' +
    '</div>';

    // Question Chips
    h += '<div class="qnav" id="qnav">' + ids.map(function (id) {
      const m = S.mastered.indexOf(id) !== -1;
      const b = S.brain.indexOf(id) !== -1;
      return '<button class="chip' + (id === q.id ? ' cur' : '') + (m ? ' done' : '') + '" data-act="go" data-id="' + id + '">Q' + id + (byId(id).fun ? ' 🎈' : '') + '<span class="marks">' + (m ? '✓' : '○') + ' ' + (b ? '🧠' : '·') + '</span></button>';
    }).join("") + '</div>';

    // Question Card
    h += '<div class="card' + (q.fun ? ' fun' : '') + '">';
    if (q.fun) h += '<div class="story">' + q.story + ' — a fun challenge! 🎈</div>';
    h += '<div class="qhead"><span class="tag' + (q.fun ? ' fun' : '') + '">Q' + q.id + ' • ' + (q.tier === 1 ? 'Tier 1: Mastery Check' : 'Tier 2: Spanner in the Works') + '</span><span class="tag skill">' + esc(q.topicLabel) + '</span><span class="tag link">' + esc(q.link) + '</span></div>';
    h += '<h2 class="qtitle">' + esc(q.title) + '</h2><div class="prompt">' + q.prompt + (q.pattern ? '<div class="pattern">' + q.pattern + '</div>' : '') + '</div>';
    h += '<div class="viz"><h3>🔎 Explore it visually</h3>' + Z.SVG.visualFor(q, S) + '</div>';
    h += '<div class="answer"><label for="ans">Your answer:</label><input id="ans" inputmode="text" autocomplete="off" placeholder="' + esc(q.placeholder) + '" value="' + esc(S.answers[q.id] || "") + '"><span class="unit">(' + esc(q.unit) + ')</span><button class="btn primary" data-act="submit" id="submitBtn">Check my answer</button></div>';
    h += '<div class="feedback' + (fb ? ' show ' + fb.status : '') + '" id="feedback">' + (fb ? fb.message : '') + '</div>';
    h += '<div class="hints"><button class="btn small" data-act="hint">💡 ' + (hl === 0 ? 'Show Hint 1' : hl === 1 ? 'Show Hint 2' : 'Hints shown') + '</button><button class="btn small" data-act="solution" id="solBtn">' + (S.seen[q.id] ? 'Hide' : 'Show') + ' step-by-step solution</button>';
    if (hl >= 1) h += '<div class="hintbox"><b>Hint 1:</b> ' + q.hint1 + '</div>';
    if (hl >= 2) h += '<div class="hintbox"><b>Hint 2:</b> ' + q.hint2 + '</div>';
    h += '</div>';

    if (S.seen[q.id]) {
      h += '<div class="solution" id="solution"><h3>✅ Step-by-step PSLE solution — Answer: ' + esc(q.answer) + '</h3><div class="explain-viz">' + Z.SVG.explainFor(q, S) + '</div><ol>' + q.steps.map(function (s) { return '<li>' + s + '</li>'; }).join("") + '</ol><div class="hack"><b>⚡ Smart exam hack:</b> ' + q.hack + '</div><div class="check"><b>🔁 Counter-check:</b> ' + q.check + '</div></div>';
    }

    if (mastered || S.seen[q.id]) {
      const f = q.follow;
      const done = S.brain.indexOf(q.id) !== -1;
      const chosen = S.follow[q.id];
      h += '<div class="follow" id="follow"><h3>🧠 Quick Brain Check!</h3><div>' + f.q + '</div><div class="opts">' + f.opts.map(function (o, i) {
        let cls = "opt";
        if (chosen != null) { if (o.ok) cls += " right"; else if (chosen === i) cls += " bad"; }
        return '<button class="' + cls + '" data-act="follow" data-i="' + i + '"' + (done ? ' disabled' : '') + '>' + String.fromCharCode(65 + i) + '. ' + o.t + '</button>';
      }).join("") + '</div>' + (followMsg[q.id] ? '<div class="feedback show ' + (done ? 'correct' : 'trap') + '" style="margin-top:10px">' + followMsg[q.id] + '</div>' : '') + '</div>';
    }
    h += '</div>';

    h += '<div class="navrow"><button class="btn" data-act="prev"' + (idx === 0 && S.tier === 1 ? ' disabled' : '') + '>◀ Previous</button><button class="btn primary" data-act="next"' + (idx === ids.length - 1 && S.tier === 2 ? ' disabled' : '') + '>Next ▶</button></div>';
    h += '<div class="encourage">' + personalise(Z.ENCOURAGEMENTS[(q.id - 1) % Z.ENCOURAGEMENTS.length]) + '</div>';

    containerEl.innerHTML = h;
  }

  async function submitAnswer() {
    const Z = root.ZofTutor;
    const q = byId(S.sel[S.tier]);
    const inp = document.getElementById("ans");
    if (!inp) return;
    S.answers[q.id] = inp.value;
    persistLocalTrainerState();

    const n = normalise(inp.value);
    if (!n) {
      feedback[q.id] = { status: "wrong", message: personalise("Type your answer in the box first, Zofie — give it a go! 💪") };
      render();
      return;
    }

    const isCorrect = q.accept.indexOf(n) !== -1;
    const isTrap = !isCorrect && Boolean(q.traps[n]);
    const wasNew = isCorrect && S.mastered.indexOf(q.id) === -1;

    const updated = await Z.Store.recordAttempt(currentStudent.studentId, {
      question: q,
      isCorrect: isCorrect,
      trapHit: isTrap,
      hintsUsed: S.hints[q.id] || 0
    });
    if (updated) hydrateFromStudent(updated);

    if (isCorrect) {
      feedback[q.id] = { status: "correct", message: "🎉 " + personalise(pick(Z.CHEERS)) + " Now try the Quick Brain Check below to show you understand why!" };
      render();
      Z.UI.confetti(wasNew && Z.MILESTONES[S.mastered.length] ? 220 : 90);
      if (wasNew && Z.MILESTONES[S.mastered.length]) {
        setTimeout(function () { Z.UI.toast(personalise(Z.MILESTONES[S.mastered.length])); }, 450);
      }
      return;
    }
    if (isTrap) {
      feedback[q.id] = { status: "trap", message: "💡 " + q.traps[n] };
      render();
      return;
    }
    feedback[q.id] = { status: "wrong", message: "🌱 " + personalise(pick(Z.GENTLE)) };
    render();
  }

  async function handleFollow(i) {
    const Z = root.ZofTutor;
    const q = byId(S.sel[S.tier]);
    if (S.brain.indexOf(q.id) !== -1) return;
    const o = q.follow.opts[i];
    S.follow[q.id] = i;
    persistLocalTrainerState();

    if (o.ok) {
      const updated = await Z.Store.recordBrainCheck(currentStudent.studentId, q);
      if (updated) hydrateFromStudent(updated);
      followMsg[q.id] = personalise(pick(Z.BRAIN_CHEERS)) + " " + o.why;
      Z.UI.confetti(70);
    } else {
      followMsg[q.id] = "🤔 " + o.why + " Have another think and try again!";
    }
    render();
  }

  function move(d) {
    let id = S.sel[S.tier] + d;
    if (id < 1) id = 1;
    if (id > 12) id = 12;
    S.tier = id <= 6 ? 1 : 2;
    S.sel[S.tier] = id;
    persistLocalTrainerState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleClick(el) {
    const a = el.dataset.act;
    if (!a || !currentStudent) return;
    const q = byId(S.sel[S.tier]);
    const tog = function (arr, i) { return arr.indexOf(i) !== -1 ? arr.filter(function (v) { return v !== i; }) : arr.concat([i]); };

    switch (a) {
      case "go": S.sel[S.tier] = Number(el.dataset.id); persistLocalTrainerState(); render(); break;
      case "tier": S.tier = Number(el.dataset.tier); persistLocalTrainerState(); render(); break;
      case "submit": await submitAnswer(); break;
      case "hint": S.hints[q.id] = Math.min(2, (S.hints[q.id] || 0) + 1); persistLocalTrainerState(); render(); break;
      case "solution": S.seen[q.id] = !S.seen[q.id]; persistLocalTrainerState(); render(); break;
      case "follow": await handleFollow(Number(el.dataset.i)); break;
      case "prev": move(-1); break;
      case "next": move(1); break;
      case "reset":
        if (window.confirm("Reset all practice progress for " + currentStudent.name + "?")) {
          const resetStudent = await root.ZofTutor.Store.resetStudentProgress(currentStudent.studentId);
          Object.keys(feedback).forEach(function (k) { delete feedback[k]; });
          Object.keys(followMsg).forEach(function (k) { delete followMsg[k]; });
          S = freshVizState();
          if (resetStudent) hydrateFromStudent(resetStudent);
          render();
          root.ZofTutor.UI.toast(personalise("Progress reset. Fresh start — you've got this, Zofie! 🌱"));
        }
        break;
      case "q1stage": S.q1Stage = Number(el.dataset.v); render(); break;
      case "q7stage": S.q7Stage = Number(el.dataset.v); render(); break;
      case "q1tap": case "q1tapB": S.q1Tapped = [0, 1, 2, 3]; render(); break;
      case "q7tap": case "q7tapB": S.q7Tapped = [0, 1, 2, 3]; render(); break;
      case "q1tapall": S.q1Tapped = S.q1Tapped.length ? [] : [0, 1, 2, 3]; if (S.q1Stage === 0) S.q1Stage = 2; render(); break;
      case "q7tapall": S.q7Tapped = S.q7Tapped.length ? [] : [0, 1, 2, 3]; if (S.q7Stage === 0) S.q7Stage = 2; render(); break;
      case "bstep": { const k = q.id === 2 ? "q2Step" : "q8Step"; S[k] = Math.max(0, Math.min(4, S[k] + Number(el.dataset.v))); render(); break; }
      case "q3base": S.q3ShowBase = !S.q3ShowBase; render(); break;
      case "q3height": S.q3ShowHeight = !S.q3ShowHeight; render(); break;
      case "bplus": case "bminus": { const c = S["b" + el.dataset.q], k = el.dataset.k; c[k] = Math.max(0, Math.min(9, (c[k] || 0) + (a === "bplus" ? 1 : -1))); render(); break; }
      case "breset": S["b" + el.dataset.q] = { pa: 0, pb: 0, a: 0, c: 0 }; render(); break;
      case "q5a": S.q5ShadedA = tog(S.q5ShadedA, Number(el.dataset.i)); render(); break;
      case "q5b": S.q5ShadedB = tog(S.q5ShadedB, Number(el.dataset.i)); render(); break;
      case "q5clear": S.q5ShadedA = []; S.q5ShadedB = []; render(); break;
      case "q6box": S.q6BoxCycle = !S.q6BoxCycle; render(); break;
      case "q6rem": S.q6ShowRem = !S.q6ShowRem; render(); break;
      case "q12cycle": S.q12ShowCycle = !S.q12ShowCycle; render(); break;
      case "q12intro": S.q12ShowIntro = !S.q12ShowIntro; render(); break;
      case "q9gap": S.q9ShowGap = !S.q9ShowGap; render(); break;
      case "q9areas": S.q9ShowAreas = !S.q9ShowAreas; render(); break;
      case "q11mode": S.q11Mode = el.dataset.v; render(); break;
      case "q11eq": S.q11ShowEq = !S.q11ShowEq; render(); break;
    }
  }

  function handleInput(e) {
    if (e.target && e.target.id === "ans") {
      S.answers[S.sel[S.tier]] = e.target.value;
      persistLocalTrainerState();
    }
  }

  function handleKeydown(e) {
    if (e.key === "Enter" && e.target && e.target.id === "ans") {
      e.preventDefault();
      submitAnswer();
    }
  }

  root.ZofTutor.Trainer = {
    render: render,
    jumpToQuestion: jumpToQuestion,
    handleClick: handleClick,
    handleInput: handleInput,
    handleKeydown: handleKeydown
  };
})(window);
