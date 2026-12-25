# RoboPad Tutor Portal — Zofie's PSLE Maths Hub

A static, GitHub Pages-compatible interactive tutoring portal for Singapore Primary 5/6 PSLE Mathematics, architected from day one for **multi-student isolation**, **Google Single Sign-On (Firebase Authentication)**, **Cloud Firestore progress tracking**, and **adaptive question selection**.

---

## 1. What's Live in Phase 1 (GitHub Pages Test Phase)

- **Student Dashboard:** Live KPI cards (Sessions Logged, Exercises Mastered, Brain Checks Passed, Average Topic Mastery %), per-topic **Strengths & Focus Areas** breakdown across 6 core PSLE heuristics, an **Adaptive "Recommended Next Up" Queue**, and **Session & Past Paper History** (pre-seeded for Zofie with her 19 December 2026 Henry Park P5 WA1 12/30 diagnostic baseline).
- **Interactive Practice Trainer:** All 12 Python-verified PSLE Maths questions (6 Tier 1 Mastery Checks + 6 Tier 2 "Spanner in the Works" PSLE twists, with entertaining stories on every alternate question), interactive SVG visualisations, 2-step progressive hints, trap-specific nudges, visual worked solutions, Quick Brain Checks, confetti, and sincere encouragement — wired directly into the multi-student progress store.
- **Study Board & Mini Cheat Sheets:** Full Henry Park Primary 2025 P5 Maths WA1 diagnostic card, 3 Golden Exam Habits, and a filterable gallery of all **9 Mini Cheat-Sheet Infographics** with click-to-zoom lightbox.
- **Upload Paper (Offline Test Papers):** Upload photos or PDFs of a completed school paper (drag-and-drop, file picker or mobile camera), with a strict zero-retention flow: pages stay only in browser memory and are purged as soon as analysis finishes. A Submission & Purge Audit Log shows a green **Raw images deleted** badge with the deletion time, and an **Import Marked Result (JSON)** panel lets a parent merge a marked assessment from Zofie's Tutor. Works today in Local Demo Mode.
- **Account & Setup:** Active student, sign-in/sync mode, paper-marking mode and the setup checklist.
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
│   ├── upload-paper.js         # Upload Paper view: in-memory pages, demo/live pipeline, audit log, JSON import
│   └── app.js                  # Navigation, student switcher, Account & Setup, modals, confetti & toasts
├── assets/
│   └── infographics/           # 9 verified high-resolution WA1 mini cheat-sheet PNGs
├── functions/
│   └── mark-paper-webhook.js   # Serverless marking webhook scaffold with guaranteed image purge
├── firestore.rules             # Production multi-student Firestore security rules
├── storage.rules               # Private temporary upload rules (owner-only, 10 MB, images/PDFs, no reads)
├── storage-lifecycle.json      # 24-hour auto-delete safety net for temp-uploads/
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
- `students/{studentId}/assessments/{assessmentId}` — School papers (e.g. Henry Park P5 WA1 `12/30`), marked offline papers (`type: "offline-paper"`) and future adaptive diagnostic questionnaires.
- `students/{studentId}/submissions/{submissionId}` — Offline paper submission **metadata only** (`paperTitle`, `subject`, `level`, `completedDate`, `pageCount`, `status`, `imagesDeleted`, `imagesDeletedAt`, `assessmentId`). Image binaries and base64 are never stored here.
- `students/{studentId}/followUpQuestions/{questionId}` — Follow-up practice generated from weaknesses found in marked offline papers.
- **Future shared collections (Phase 3+):** `questionBank/{questionId}` (10,000+ verified PSLE questions) and `adaptiveDiagnostics/{diagnosticId}`.

---

## 5. Roadmap to the Grand Vision

| Phase | Milestone | Key Capabilities |
|-------|-----------|------------------|
| **Phase 1 (Live)** | Zofie on GitHub Pages | Static portal, WA1 diagnostic board, 9 cheat sheets, 12 verified visual questions, Firebase SSO & Firestore scaffolding, multi-student schema. |
| **Phase 2** | Sisters & Friends Onboarding | Activate live Firebase Google SSO + Firestore sync, add parent/guardian dashboard view across linked children, upload additional school WA/SA papers. |
| **Phase 3** | 10,000+ Question Bank & Adaptive Diagnostics | Populate `questionBank` across MOE P4–P6 Maths (then Science & English) with automated Python answer verification; launch onboarding adaptive diagnostic questionnaire; upgrade `getAdaptiveRecommendations()` to BKT/IRT difficulty routing. |
| **Phase 4** | Free Public Portal (`.com` / `.ai`) | Deploy on a dedicated custom domain with CDN caching and zero-cost access for students who cannot afford conventional tutoring. |

---

## 6. Offline Test Paper Upload & Zero-Retention Image Flow

**Privacy promise shown on the Upload Paper screen:** *Uploaded paper images are used only for marking and are automatically deleted the moment analysis finishes. Only your structured scores, topic strengths/weaknesses, and new practice questions are kept.*

Uploaded papers are **never** committed to this public GitHub repository.

### Phase 1 — Tutor Bot webhook loop (Zofie, sisters & friends)

1. **Upload on RoboPad:** Zofie or a parent adds the paper details and pages (images/PDF, up to 10 MB each) on **Upload Paper**.
2. **Private temporary storage:** In Live Mode the pages go to `temp-uploads/{studentId}/{submissionId}/` in Firebase Storage — private, owner-only writes, no client reads. A metadata record is created at `students/{studentId}/submissions/{submissionId}` with `status: "uploaded"` and `imagesDeleted: false`.
3. **Webhook:** The portal POSTs the submission metadata (never the image bytes) to `webhookUrl`. `functions/mark-paper-webhook.js` checks that the caller owns the student, creates 15-minute signed URLs, and forwards them to Zofie's Tutor.
4. **Mark & analyse:** Zofie's Tutor marks each question with counter-checked Singapore PSLE methods, identifies mistake patterns and topic strengths/weaknesses, and prepares follow-up questions.
5. **Structured results written back:** Only the structured assessment, topic mastery updates and follow-up questions are written to `assessments`, `topicMastery` and `followUpQuestions`.
6. **Raw images deleted immediately:** The function deletes `temp-uploads/{studentId}/{submissionId}/` in a `finally` block and sets `imagesDeleted: true` and `imagesDeletedAt` on the submission. The Dashboard, topic mastery and audit log update.

### Local Demo Mode (default on GitHub Pages)

With no Firebase keys or `webhookUrl`, **Submit for Marking & Auto-Purge** runs the full pipeline on the device: *1. Staging pages in memory → 2. Marking & analysing topic patterns → 3. Updating Dashboard & topic mastery → 4. Purging all raw test images*. All object URLs are revoked, the file inputs and in-memory page list are cleared, and a clearly labelled **sample** structured assessment (the pages are not actually read in Demo Mode) is saved to the active student with `imagesDeleted: true`. To use a real marking before Firebase is set up, paste or upload the marked JSON in **Import Marked Result (JSON)**.

### Phase 2 — Serverless Vision-AI endpoint (thousands of students, `.com` / `.ai`)

The portal only ever talks to one `webhookUrl`. To scale, set `MARKING_PHASE=2` so the function forwards to `VISION_AI_ENDPOINT_URL` (a dedicated serverless Vision-AI marker), or point `webhookUrl` straight at that endpoint. The upload screen, temporary storage path, submission schema and purge guarantees stay exactly the same, and moving to a custom domain is just a DNS change.

### Defence-in-depth privacy

| Layer | Protection |
|-------|------------|
| Browser | Pages are held only as in-memory object URLs (`URL.createObjectURL`), revoked after analysis; the store strips any image/base64 fields before writing `localStorage`. |
| `storage.rules` | `temp-uploads/{studentId}/{submissionId}/{fileName}`: writes only by the student's owner/guardian, max 10 MB, images/PDFs only, **no client reads**, everything else denied. |
| Immediate purge | `functions/mark-paper-webhook.js` calls `bucket.deleteFiles({ prefix })` in a `finally` block and records `imagesDeleted: true`, `imagesDeletedAt`. |
| `storage-lifecycle.json` | Deletes any object under `temp-uploads/` after 1 day, even if a worker crashes mid-run. |
| `firestore.rules` | Submission metadata is isolated per student (owner/guardian only) and rejects image-like fields. |

Apply the lifecycle rule with: `gcloud storage buckets update gs://YOUR_BUCKET --lifecycle-file=storage-lifecycle.json`
