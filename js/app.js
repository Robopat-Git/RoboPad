/* RoboPad Tutor Portal — Main Shell & Router */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  let currentView = "dashboard"; // "dashboard" | "trainer" | "study-board" | "upload-paper" | "account"
  let currentAuth = null;
  let currentStudent = null;
  let studentsList = [];

  /* ---------- Confetti & Toast ---------- */
  const cv = document.getElementById("confetti");
  const cx = cv ? cv.getContext("2d") : null;
  let parts = [];
  let raf = null;

  function resizeCanvas() {
    if (!cv) return;
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function confetti(n) {
    if (!cv || !cx) return;
    const cols = ["#3b6fe0", "#ff6fa5", "#f5a524", "#1f9d62", "#7a5af8", "#ffd27a"];
    for (let i = 0; i < n; i++) {
      parts.push({
        x: cv.width / 2 + (Math.random() - 0.5) * cv.width * 0.5,
        y: cv.height * 0.35,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 9 - 3,
        g: 0.25,
        r: 4 + Math.random() * 5,
        c: cols[i % cols.length],
        a: 1,
        rot: Math.random() * 6
      });
    }
    if (!raf) loopConfetti();
  }

  function loopConfetti() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach(function (p) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.a -= 0.012; p.rot += 0.1;
      cx.save(); cx.globalAlpha = Math.max(0, p.a);
      cx.translate(p.x, p.y); cx.rotate(p.rot);
      cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6);
      cx.restore();
    });
    parts = parts.filter(function (p) { return p.a > 0 && p.y < cv.height + 20; });
    if (parts.length) raf = requestAnimationFrame(loopConfetti);
    else { raf = null; cx.clearRect(0, 0, cv.width, cv.height); }
  }

  let toastTimer = null;
  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3800);
  }

  root.ZofTutor.UI = { confetti: confetti, toast: toast };

  /* ---------- Header, Mode Banner & Student Switcher ---------- */
  function renderTopBar() {
    const Z = root.ZofTutor;
    // Nav active states
    document.querySelectorAll("[data-portal-act='nav']").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });

    // Mode status banner
    const banner = document.getElementById("modeBanner");
    if (banner && currentAuth) {
      if (currentAuth.mode === "firebase" && currentAuth.user) {
        banner.className = "mode-banner cloud";
        banner.innerHTML = '<span>☁️ <b>Cloud Sync Active</b> — Signed in with Google as ' + Z.SVG.esc(currentAuth.user.email) + '</span>' +
          '<button class="btn small" data-portal-act="sign-out">Sign out</button>';
      } else {
        banner.className = "mode-banner demo";
        banner.innerHTML = '<span>🧪 <b>Demo Mode — Local Storage</b> • Add Firebase config in <code>js/firebase-config.js</code> to enable Google SSO &amp; Cloud Sync</span>' +
          '<button class="btn small primary" data-portal-act="google-sso">Sign in with Google</button>';
      }
    }

    // Student switcher select
    const switcher = document.getElementById("studentSwitcher");
    if (switcher) {
      switcher.innerHTML = studentsList.map(function (s) {
        return '<option value="' + Z.SVG.esc(s.studentId) + '"' + (currentStudent && s.studentId === currentStudent.studentId ? ' selected' : '') + '>' +
          (s.avatar || '📘') + ' ' + Z.SVG.esc(s.name) + ' (' + Z.SVG.esc(s.level) + ')' +
        '</option>';
      }).join("");
    }
  }

  async function refreshAndRender() {
    const Z = root.ZofTutor;
    if (!currentAuth || !currentAuth.user) return;
    studentsList = await Z.Store.listStudents(currentAuth.user.uid);
    currentStudent = await Z.Store.getStudent(currentAuth.activeStudentId);
    if (!currentStudent && studentsList.length) {
      currentStudent = studentsList[0];
    }
    renderTopBar();

    const mount = document.getElementById("portalMount");
    if (!mount || !currentStudent) return;

    if (currentView === "dashboard") {
      Z.Dashboard.render(mount, currentStudent, currentAuth);
    } else if (currentView === "trainer") {
      Z.Trainer.render(mount, currentStudent);
    } else if (currentView === "study-board") {
      Z.StudyBoard.render(mount, currentStudent);
    } else if (currentView === "upload-paper" && Z.UploadPaper) {
      await Z.UploadPaper.render(mount, currentStudent);
    } else if (currentView === "account") {
      renderAccount(mount, currentStudent, currentAuth);
    }
  }

  /* ---------- Account & Setup View ---------- */
  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }

  function renderAccount(container, student, authState) {
    const Z = root.ZofTutor;
    const cloud = authState && authState.mode === "firebase";
    const live = Z.UploadPaper && Z.UploadPaper.isLiveMode();
    const cfg = Z.FIREBASE_CONFIG || {};
    let html = '<section class="panel">' +
      '<div class="panel-head"><div><h2>⚙️ Account &amp; Setup</h2><p class="panel-sub">Sign-in, cloud sync and offline-paper marking settings for this portal.</p></div></div>' +
      '<div class="acct-grid">' +
        '<div class="acct-card"><b>👤 Active Student</b><span>' + escHtml((student.avatar || "📘") + " " + student.name + " • " + student.level) + '</span><small>Profile ID: <code>' + escHtml(student.studentId) + '</code></small></div>' +
        '<div class="acct-card"><b>🔐 Sign-in &amp; Sync</b><span>' + (cloud ? "Cloud Sync Active (Google SSO)" : "Local Demo Mode — Google SSO not yet configured") + '</span><small>' + studentsList.length + ' student profile' + (studentsList.length === 1 ? '' : 's') + ' on this account</small></div>' +
        '<div class="acct-card"><b>📤 Offline Paper Marking</b><span>' + (live ? "Live Mode — private temporary upload + marking webhook" : "Demo Mode — pipeline simulated locally") + '</span><small>Webhook: ' + (String(cfg.webhookUrl || "").trim() ? "configured" : "not set (<code>webhookUrl</code> in <code>js/firebase-config.js</code>)") + '</small></div>' +
        '<div class="acct-card"><b>🗑️ Image Privacy</b><span>Zero retention of raw test images</span><small>Pages stay in browser memory only and are deleted as soon as analysis finishes.</small></div>' +
      '</div>' +
      '<div class="up-actions">' +
        (cloud ? '<button class="btn" data-portal-act="sign-out">Sign out</button>' : '<button class="btn primary" data-portal-act="google-sso">Sign in with Google</button>') +
        '<button class="btn" data-portal-act="nav" data-view="upload-paper">📤 Upload a Paper</button>' +
      '</div>' +
    '</section>';

    html += '<section class="panel"><div class="panel-head"><div><h2>🛠️ Setup Checklist</h2><p class="panel-sub">Follow the README for full instructions.</p></div></div>' +
      '<ol class="setup-steps">' +
        '<li>Create a Firebase project, enable <b>Authentication → Google</b> and <b>Cloud Firestore</b>, then deploy <code>firestore.rules</code>.</li>' +
        '<li>Paste your Web App keys into <code>js/firebase-config.js</code> to switch on Google SSO and Cloud Sync.</li>' +
        '<li>For live paper marking, enable <b>Firebase Storage</b>, deploy <code>storage.rules</code>, apply <code>storage-lifecycle.json</code> (24-hour safety net), deploy <code>functions/mark-paper-webhook.js</code>, and set <code>webhookUrl</code>.</li>' +
      '</ol></section>';
    container.innerHTML = html;
  }

  /* ---------- Modals (Lightbox, Add Student, Google SSO Setup) ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add("open");
  }
  function closeModals() {
    document.querySelectorAll(".modal-backdrop.open").forEach(function (m) { m.classList.remove("open"); });
  }

  function openLightbox(csId) {
    const cs = (root.ZofTutor.CHEATSHEETS || []).find(function (c) { return c.id === csId; });
    if (!cs) return;
    document.getElementById("lbTitle").textContent = cs.q + " — " + cs.title;
    document.getElementById("lbImg").src = cs.file;
    document.getElementById("lbImg").alt = cs.q + " — " + cs.title;
    document.getElementById("lbTakeaway").textContent = cs.takeaway;
    openModal("lightboxModal");
  }

  /* ---------- Event Delegation ---------- */
  document.addEventListener("click", async function (e) {
    const portalEl = e.target.closest("[data-portal-act]");
    if (portalEl) {
      const act = portalEl.dataset.portalAct;
      switch (act) {
        case "nav":
          currentView = portalEl.dataset.view;
          await refreshAndRender();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        case "jump-question":
          root.ZofTutor.Trainer.jumpToQuestion(Number(portalEl.dataset.qid));
          currentView = "trainer";
          await refreshAndRender();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        case "cs-filter":
          root.ZofTutor.StudyBoard.setFilter(portalEl.dataset.filter);
          await refreshAndRender();
          return;
        case "open-lightbox":
          openLightbox(portalEl.dataset.csId);
          return;
        case "open-add-student":
          openModal("addStudentModal");
          return;
        case "close-modal":
          closeModals();
          return;
        case "google-sso": {
          const res = await root.ZofTutor.Auth.signInWithGoogle();
          if (!res.ok && res.reason === "firebase_not_configured") {
            openModal("ssoSetupModal");
          }
          return;
        }
        case "sign-out":
          await root.ZofTutor.Auth.signOut();
          toast("Signed out cleanly.");
          return;
      }
    }

    // Close modal if clicking directly on backdrop
    if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
      closeModals();
      return;
    }

    // Delegate trainer actions when in trainer view
    const trainerEl = e.target.closest("[data-act]");
    if (trainerEl && currentView === "trainer") {
      await root.ZofTutor.Trainer.handleClick(trainerEl);
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "studentSwitcher") {
      root.ZofTutor.Auth.switchLocalStudent(e.target.value);
      toast("Switched student profile!");
    }
  });

  document.addEventListener("submit", async function (e) {
    if (e.target && e.target.id === "addStudentForm") {
      e.preventDefault();
      const name = document.getElementById("newStudentName").value.trim();
      const level = document.getElementById("newStudentLevel").value.trim() || "Primary 5";
      const school = document.getElementById("newStudentSchool").value.trim();
      const avatar = document.getElementById("newStudentAvatar").value || "🎒";
      if (!name) return;
      await root.ZofTutor.Auth.createLocalStudent({
        name: name,
        level: level,
        school: school,
        targetExam: level.indexOf("6") !== -1 ? "PSLE 2026" : "PSLE 2027",
        avatar: avatar
      });
      e.target.reset();
      closeModals();
      currentView = "dashboard";
      toast("Created isolated profile for " + name + "! 🎉");
    }
  });

  document.addEventListener("input", function (e) {
    if (currentView === "trainer") root.ZofTutor.Trainer.handleInput(e);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModals();
    if (currentView === "trainer") root.ZofTutor.Trainer.handleKeydown(e);
  });

  /* ---------- Boot ---------- */
  root.ZofTutor.Auth.onAuthStateChanged(async function (authState) {
    currentAuth = authState;
    if (authState.ready) {
      await refreshAndRender();
    }
  });

  root.ZofTutor.App = {
    refreshStudent: async function () {
      if (!currentAuth || !currentAuth.user) return;
      studentsList = await root.ZofTutor.Store.listStudents(currentAuth.user.uid);
      const fresh = await root.ZofTutor.Store.getStudent(currentStudent ? currentStudent.studentId : currentAuth.activeStudentId);
      if (fresh) currentStudent = fresh;
      renderTopBar();
    },
    getView: function () { return currentView; }
  };

  root.ZofTutor.Auth.init();
})(window);
