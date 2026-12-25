/* RoboPad Tutor Portal — Firebase Configuration (Google SSO + Cloud Firestore)
 *
 * HOW TO ACTIVATE LIVE GOOGLE SSO & CLOUD SYNC (5 minutes):
 * 1. Create a Firebase project at https://console.firebase.google.com/
 * 2. Enable Authentication -> Sign-in method -> Google
 * 3. Add your GitHub Pages domain (e.g. robopat-git.github.io) to Authorised domains
 * 4. Enable Cloud Firestore and deploy firestore.rules from this repository
 * 5. Register a Web App in Project Settings and paste your firebaseConfig values below.
 *
 * OFFLINE PAPER UPLOAD — webhookUrl
 * Leave webhookUrl empty to keep the Upload Paper screen in Local Demo Mode.
 * Live Mode activates only when BOTH the Firebase keys below are filled in AND
 * webhookUrl is set. Pages are then uploaded to the private temporary Firebase
 * Storage path temp-uploads/{studentId}/{submissionId}/ (see storage.rules and
 * storage-lifecycle.json) and the submission is POSTed to webhookUrl.
 *   Phase 1: webhookUrl -> functions/mark-paper-webhook.js, which forwards the
 *            submission to Zofie's Tutor for marking and analysis.
 *   Phase 2: point the SAME webhookUrl at a dedicated serverless Vision-AI
 *            marking endpoint when scaling to thousands of students.
 * storageBucket below is the Firebase Storage bucket that holds temp uploads
 * only; raw images are deleted immediately after analysis (24h safety net).
 *
 * While placeholder values remain below, the portal runs seamlessly in Local Demo Mode
 * (using localStorage with the exact same multi-student Firestore document schema)
 * and makes ZERO external network calls.
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  const FIREBASE_CONFIG = {
    apiKey: "REPLACE_WITH_YOUR_FIREBASE_API_KEY",
    authDomain: "REPLACE_WITH_YOUR_PROJECT.firebaseapp.com",
    projectId: "REPLACE_WITH_YOUR_PROJECT_ID",
    storageBucket: "REPLACE_WITH_YOUR_PROJECT.appspot.com",
    messagingSenderId: "REPLACE_WITH_YOUR_SENDER_ID",
    appId: "REPLACE_WITH_YOUR_APP_ID",
    // HTTPS endpoint that receives offline-paper submissions (metadata + storage paths only).
    webhookUrl: ""
  };

  function isFirebaseConfigured() {
    return Boolean(
      FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.projectId &&
      FIREBASE_CONFIG.authDomain &&
      !String(FIREBASE_CONFIG.apiKey).startsWith("REPLACE_WITH_") &&
      !String(FIREBASE_CONFIG.projectId).startsWith("REPLACE_WITH_")
    );
  }

  root.ZofTutor.FIREBASE_CONFIG = FIREBASE_CONFIG;
  root.ZofTutor.isFirebaseConfigured = isFirebaseConfigured;
})(window);
