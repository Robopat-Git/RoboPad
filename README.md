# RoboPad Tutor Portal — Zofie's PSLE Maths Hub

A static, GitHub Pages-compatible interactive tutoring portal for Singapore Primary 5/6 PSLE Mathematics, architected from day one for **multi-student isolation**, **Google Single Sign-On (Firebase Authentication)**, **Cloud Firestore progress tracking**, and **adaptive question selection**.

---

## 1. What's Live in Phase 1 (GitHub Pages Test Phase)

- **Student Dashboard:** Live KPI cards (Sessions Logged, Exercises Mastered, Brain Checks Passed, Average Topic Mastery %), per-topic **Strengths & Focus Areas** breakdown across 6 core PSLE heuristics, an **Adaptive "Recommended Next Up" Queue**, and **Session & Past Paper History** (pre-seeded for Zofie with her 19 December 2026 Henry Park P5 WA1 12/30 diagnostic baseline).
- **Interactive Practice Trainer:** All 12 Python-verified PSLE Maths questions (6 Tier 1 Mastery Checks + 6 Tier 2 "Spanner in the Works" PSLE twists, with entertaining stories on every alternate question), interactive SVG visualisations, 2-step progressive hints, trap-specific nudges, visual worked solutions, Quick Brain Checks, confetti, and sincere encouragement — wired directly into the multi-student progress store.
- **Study Board & Mini Cheat Sheets:** Full Henry Park Primary 2025 P5 Maths WA1 diagnostic card, 3 Golden Exam Habits, and a filterable gallery of all **9 Mini Cheat-Sheet Infographics** with click-to-zoom lightbox.
- **Multi-Student Switcher & Local Demo Mode:** Works immediately on GitHub Pages with zero backend setup (using `localStorage` mirroring the exact Firestore schema) so you can create and switch between isolated student profiles right away, then flip on live Google SSO + Cloud Firestore in 5 minutes.

---

## 2. Architecture & File Layout

```text
.
├── .nojekyll                   # Ensures GitHub Pages serves all assets cleanly
├── index.html                  # Single-page portal shell (relative paths only)
├── css/
│   └── portal.css              # Responsive laptop & iPad stylesheet
├── js/
│   ├── firebase-config.js      # Firebase config placeholder + isFirebaseConfigured()
│   ├── auth.js                 # Dynamic Firebase Auth (Google SSO) + Local Demo fallback
│   ├── store.js                # Unified PortalStore (Firestore + localStorage mirror) & adaptive engine
│   ├── questions-data.js       # 12 verified PSLE Maths questions with topic taxonomy & cheat sheets
│   ├── svg-diagrams.js         # Interactive SVG visualisations & worked-solution diagrams
│   ├── dashboard.js            # Dashboard KPIs, topic mastery bars, adaptive queue & history
│   ├── trainer.js              # Interactive trainer wired into PortalStore
│   ├── study-board.js          # WA1 diagnostic board & 9-card cheat-sheet gallery
│   └── app.js                  # Navigation, student switcher, modals, confetti & toasts
├── assets/
│   └── infographics/           # 9 verified high-resolution WA1 mini cheat-sheet PNGs
├── firestore.rules             # Production multi-student Firestore security rules
├── schema/
│   └── data-model.json         # Formal JSON specification of current & Phase 3+ collections
└── README.md                   # This file
```

---

## 3. Five-Minute Setup: Activate Live Google SSO & Cloud Firestore

1. **Create a Firebase project** at [console.firebase.google.com](https://console.firebase.google.com/).
2. **Enable Google SSO:** Go to **Authentication → Sign-in method → Google** and toggle it on.
3. **Authorise your domain:** Under **Authentication → Settings → Authorised domains**, add `robopat-git.github.io` (and later your custom `.com` / `.ai` domain).
4. **Enable Cloud Firestore:** Create a Firestore database (Singapore region `asia-southeast1` recommended) and deploy `firestore.rules` from this repository.
5. **Paste your Web App keys** into `js/firebase-config.js`. Once the placeholder keys are replaced, `js/auth.js` dynamically loads the Firebase v10 modular SDK and switches the portal from Local Demo Mode to live Google SSO + Cloud Sync automatically — zero UI code changes required.

---

## 4. Multi-Student Firestore Data Model

Full JSON specification: [`schema/data-model.json`](schema/data-model.json) | Security rules: [`firestore.rules`](firestore.rules)

- `users/{uid}` — Authenticated account (`student | parent | guardian`) with `linkedStudentIds[]`. Supports both a parent managing multiple children and a student signing in directly.
- `students/{studentId}` — Isolated learner profile (`name`, `level`, `school`, `targetExam`, `ownerUid`, `guardianUids[]`, aggregate `stats`).
- `students/{studentId}/sessions/{sessionId}` — Timestamped practice sessions with questions attempted, accuracy %, Brain Checks passed, and topics covered.
- `students/{studentId}/topicMastery/{topicId}` — Per-topic mastery score (0–100%), status (`strength | developing | focus`), mastered question IDs, and baseline notes.
- `students/{studentId}/attempts/{attemptId}` — Granular event log of every attempt (`questionId`, `topicId`, `tier`, `isCorrect`, `trapHit`, `hintsUsed`, `timestamp`) ready for future Bayesian Knowledge Tracing (BKT) / Item Response Theory (IRT) calibration.
- `students/{studentId}/assessments/{assessmentId}` — School papers (e.g. Henry Park P5 WA1 `12/30`) and future adaptive diagnostic questionnaires.
- **Future shared collections (Phase 3+):** `questionBank/{questionId}` (10,000+ verified PSLE questions) and `adaptiveDiagnostics/{diagnosticId}`.

---

## 5. Roadmap to the Grand Vision

| Phase | Milestone | Key Capabilities |
|-------|-----------|------------------|
| **Phase 1 (Live)** | Zofie on GitHub Pages | Static portal, WA1 diagnostic board, 9 cheat sheets, 12 verified visual questions, Firebase SSO & Firestore scaffolding, multi-student schema. |
| **Phase 2** | Sisters & Friends Onboarding | Activate live Firebase Google SSO + Firestore sync, add parent/guardian dashboard view across linked children, upload additional school WA/SA papers. |
| **Phase 3** | 10,000+ Question Bank & Adaptive Diagnostics | Populate `questionBank` across MOE P4–P6 Maths (then Science & English) with automated Python answer verification; launch onboarding adaptive diagnostic questionnaire; upgrade `getAdaptiveRecommendations()` to BKT/IRT difficulty routing. |
| **Phase 4** | Free Public Portal (`.com` / `.ai`) | Deploy on a dedicated custom domain with CDN caching and zero-cost access for students who cannot afford conventional tutoring. |
