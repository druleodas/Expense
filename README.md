# D₹-Leo

Your Money. Your Control. Your Future.

React + Vite + Tailwind + Recharts + Lucide, on Firebase (Auth, Firestore, Hosting). No custom backend.

## What is built (all 10 phases)
1. **Setup:** env-based Firebase config (`src/lib/firebase.js`), Tailwind, routing.
2. **Landing + Google sign-in:** light/dark toggle, auth-aware routing, profile created on first sign-in.
3. **Onboarding:** 3 steps (about you, work and base salary, incentive toggle), saved in one atomic write.
4. **Salary and incentives:** one `salaryHistory/{YYYY-MM}` record per month. Saved months can't be edited; a revision goes to a later month. Incentives are separate entries. Total income = base + incentives. A month uses the latest salary saved at or before it.
5. **Expenses:** **+ ADD SPEND NOW** has two fields (reason, amount). Date, time, month and year are captured automatically (IST). Optional reason chips. History with Today / Yesterday / This week / This month / Custom range, search, edit, delete with confirmation, CSV export.
6. **Dashboard:** greeting, month selector, income, incentives, expenses, remaining, savings %, insights computed only from your records.
7. **Reports:** Weekly / Monthly / Annual with tappable charts and the figures listed in the spec. Empty states instead of misleading charts.
8. **Reminders:** 10:00, 13:00, 18:00 and 22:00 IST, each switchable, with browser-permission handling.
9. **Profile and settings:** edit profile (never touches history), salary revision, income history, reminder and theme settings, sign out, account deletion (re-confirms with Google, removes all Firestore data, then the account).
10. **PWA:** manifest, icons, service worker (app shell, offline open), mobile-first layout with bottom navigation.

## Setup
1. Firebase Console: create a project.
2. Authentication → Sign-in method → enable **Google**.
3. Firestore Database → create a database (production mode).
4. Project settings → Your apps → add a **Web app** and copy its config.
5. `cp .env.example .env` and fill in the five values.
6. `npm install` then `npm run dev` (http://localhost:5173).
7. Rules: `npm i -g firebase-tools`, `firebase login`, copy `.firebaserc.example` to `.firebaserc` with your project id, then `firebase deploy --only firestore:rules`.
8. Hosting: `npm run deploy`. Add your `*.web.app` / custom domain under Authentication → Settings → Authorized domains if it isn't listed.

## Reminders: an important limitation
Reminders run in the app while it is open (a tab, or the installed app running). With notification permission granted they also appear as system notifications. **They cannot be delivered when the app is completely closed.** That needs a trusted scheduler: Firebase Cloud Messaging plus Cloud Functions with Cloud Scheduler, which needs the Blaze plan. This project deliberately doesn't claim otherwise. Adding it later means storing each device's FCM token and sending from a scheduled function at the four IST times.

## Security
- Strict `firestore.rules`: only the signed-in owner can read or write their own data; amounts must be positive whole paise; salary months are create-only.
- Money is integer paise. Dates and reports use Asia/Kolkata.
- The web config in `.env` is not secret; the rules protect data. Never add service account keys to this project.
- CSV export neutralises cells that start with `=`, `+`, `-` or `@`.

## Checked and not checked
Checked: production build, and unit checks of income carry-forward (the Jan to Apr example in the spec), week/month date maths, rupee parsing and savings %.
Not checked: sign-in, Firestore rules and account deletion against a live Firebase project, and push behaviour on real devices. Test those after setup, ideally with the Firebase Emulator Suite for the rules.
