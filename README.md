# Hamdaan’s Mission Control

This folder contains the unified site, all four learning apps, and Firebase deployment configuration. The existing learning websites remain available during testing.

## Try the integrated preview

Extract the ZIP and double-click **Start Preview.cmd**. Node.js needs to be installed. Keep the command window open while using the preview. The browser opens to http://127.0.0.1:8765/?preview.

The preview runs the four included subjects inside the shared navigation. It also lets you open a parent demo with the activity recorded in this browser during the preview. It uses local storage. The deployed Firebase version keeps the login and private reports.

Opening public/index.html directly shows the home design with links to the existing sites. Use the launcher to test the integrated transitions.

## Set up a dedicated Firebase project

1. Create a Firebase project and register a web app. Put its web configuration in `public/firebase-config.js`. The web config belongs in the site code. Keep service account credentials out of this folder.
2. Enable Google and Email/Password in Authentication and create one learner account and one parent account. Use the same learner account on Hamdaan’s iPad, phone, and PC.
3. Create a Firestore database. In the console, create one document in `members` for each account. Use each account’s Authentication UID as the document ID. Give both documents the same `household` string, such as `hamdaan-family`. Set the `role` string to `learner` or `parent` respectively.
4. From this folder, run `npx firebase-tools login` and then `npx firebase-tools deploy --only firestore:rules,hosting --project YOUR_PROJECT_ID`. Use a dedicated project so the bundled rules do not replace rules for another app.
5. Open the Hosting URL in Safari on the iPad and phone and in the browser on the PC. Sign in as the learner and complete one activity per subject. Check the parent account for all four results. Use another browser or sign out and switch accounts to view the parent report on a shared device.

## What gets saved

The app keeps the original subject pages under one home. It stores a subject snapshot for resuming and a dated history of recorded learning activity. The parent account can read the activity report. The learner account saves progress. Creating or changing family membership is an administrator action in Firebase.

An open learner session queues progress locally when its connection drops and retries after it reconnects. The first sign-in and first load of each subject need a connection. Same-field edits on two offline devices resolve to the latest edit uploaded for most fields. Independent edits are merged. Parent report dates use the local learning device’s calendar date.

Existing progress on the old websites is stored separately. This package does not import the previous site data. Keep the existing links available if you want to migrate that history.

## Verification

Tested the shared sign-in screen, each subject’s automatic saving, restore in a fresh learner session, and the parent report in Chrome with a simulated Firebase service. Real Firebase permissions, production hosting, and physical-device testing require the configured project.



