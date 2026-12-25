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

  function writeLocalDb(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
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
      tm.masteryScore = Math.min(100, score);
      tm.brainChecksPassed = bCount;
      if (tm.masteryScore >= 80) tm.status = "strength";
      else if (tm.masteryScore >= 40) tm.status = "developing";
      else tm.status = "focus";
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
    getAdaptiveRecommendations: getAdaptiveRecommendations
  };
})(window);
