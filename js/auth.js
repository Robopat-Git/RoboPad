/* RoboPad Tutor Portal — Authentication Module
 * Supports:
 * 1. Live Google Single Sign-On (Firebase Auth v10 modular SDK loaded dynamically ONLY when firebaseConfig is set)
 * 2. Local Multi-Student Demo Mode (zero network calls, full multi-student profile switching & creation)
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  const FIREBASE_VERSION = "10.12.5";
  const AUTH_STORAGE_KEY = "robopad_portal_auth_v1";

  let firebaseApp = null;
  let firebaseAuth = null;
  let firebaseDb = null;
  let firebaseModules = null;

  let state = {
    mode: "demo", // "demo" | "firebase"
    user: null,   // { uid, displayName, email, photoURL, role }
    activeStudentId: "student-zofie",
    ready: false
  };

  const listeners = new Set();

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(Object.assign({}, state)); } catch (err) { console.error("Auth listener error:", err); }
    });
  }

  function saveLocalAuth() {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({
        activeStudentId: state.activeStudentId
      }));
    } catch (e) {}
  }

  function loadLocalAuth() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.activeStudentId) {
          state.activeStudentId = parsed.activeStudentId;
        }
      }
    } catch (e) {}
  }

  async function loadFirebaseSdk() {
    if (firebaseModules) return firebaseModules;
    const base = "https://www.gstatic.com/firebasejs/" + FIREBASE_VERSION + "/";
    const [appMod, authMod, fsMod] = await Promise.all([
      import(base + "firebase-app.js"),
      import(base + "firebase-auth.js"),
      import(base + "firebase-firestore.js")
    ]);
    firebaseApp = appMod.initializeApp(root.ZofTutor.FIREBASE_CONFIG);
    firebaseAuth = authMod.getAuth(firebaseApp);
    firebaseDb = fsMod.getFirestore(firebaseApp);
    firebaseModules = { appMod: appMod, authMod: authMod, fsMod: fsMod, app: firebaseApp, auth: firebaseAuth, db: firebaseDb };
    return firebaseModules;
  }

  async function init() {
    loadLocalAuth();

    if (root.ZofTutor.isFirebaseConfigured && root.ZofTutor.isFirebaseConfigured()) {
      try {
        const fb = await loadFirebaseSdk();
        state.mode = "firebase";
        if (root.ZofTutor.Store && root.ZofTutor.Store.attachFirestore) {
          root.ZofTutor.Store.attachFirestore(fb.db, fb.fsMod);
        }
        fb.authMod.onAuthStateChanged(fb.auth, async function (fbUser) {
          if (fbUser) {
            state.user = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || "Student",
              email: fbUser.email || "",
              photoURL: fbUser.photoURL || null,
              role: "student"
            };
            await root.ZofTutor.Store.ensureUserAndDefaultStudent(state.user);
            const students = await root.ZofTutor.Store.listStudents(state.user.uid);
            if (!students.some(function (s) { return s.studentId === state.activeStudentId; }) && students.length) {
              state.activeStudentId = students[0].studentId;
              saveLocalAuth();
            }
          } else {
            state.user = null;
          }
          state.ready = true;
          notify();
        });
        return;
      } catch (err) {
        console.warn("Firebase init fell back to Local Demo Mode:", err);
      }
    }

    // Default: Local Demo Mode (zero external network calls)
    state.mode = "demo";
    state.user = {
      uid: "demo-owner",
      displayName: "Demo Family Account",
      email: "demo@robopad.local",
      photoURL: null,
      role: "parent"
    };
    await root.ZofTutor.Store.ensureDemoSeed(state.user);
    const students = await root.ZofTutor.Store.listStudents(state.user.uid);
    if (!students.some(function (s) { return s.studentId === state.activeStudentId; }) && students.length) {
      state.activeStudentId = students[0].studentId;
      saveLocalAuth();
    }
    state.ready = true;
    notify();
  }

  async function signInWithGoogle() {
    if (state.mode === "firebase" && firebaseModules) {
      const provider = new firebaseModules.authMod.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await firebaseModules.authMod.signInWithPopup(firebaseModules.auth, provider);
      return { ok: true, mode: "firebase" };
    }
    // In Demo Mode, signal UI to show the helpful Firebase SSO setup modal
    return { ok: false, mode: "demo", reason: "firebase_not_configured" };
  }

  async function signOut() {
    if (state.mode === "firebase" && firebaseModules) {
      await firebaseModules.authMod.signOut(firebaseModules.auth);
      return;
    }
    // In Demo Mode, simply switch back to Zofie's default profile
    state.activeStudentId = "student-zofie";
    saveLocalAuth();
    notify();
  }

  function switchLocalStudent(studentId) {
    state.activeStudentId = studentId;
    saveLocalAuth();
    notify();
  }

  async function createLocalStudent(profile) {
    if (!state.user) return null;
    const created = await root.ZofTutor.Store.createStudent(state.user.uid, profile);
    state.activeStudentId = created.studentId;
    saveLocalAuth();
    notify();
    return created;
  }

  function onAuthStateChanged(fn) {
    listeners.add(fn);
    if (state.ready) fn(Object.assign({}, state));
    return function () { listeners.delete(fn); };
  }

  function getState() {
    return Object.assign({}, state);
  }

  root.ZofTutor.Auth = {
    init: init,
    signInWithGoogle: signInWithGoogle,
    signOut: signOut,
    switchLocalStudent: switchLocalStudent,
    createLocalStudent: createLocalStudent,
    onAuthStateChanged: onAuthStateChanged,
    getState: getState
  };
})(window);
