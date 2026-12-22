# Frozen Orders

Order management PWA for a frozen food distributor. React (Vite) + Tailwind + Firebase.

This README covers setup for the current build step. Full setup and deployment notes are completed in step 9.

## 1. Prerequisites

- Node.js 18 or later
- A Firebase project
- Firebase CLI for deploying: `npm install -g firebase-tools`

## 2. Firebase project setup (one time)

1. **Authentication:** Firebase console > Build > Authentication > Get started > Sign-in method > enable **Email/Password**.
2. **Firestore:** Build > Firestore Database > Create database. Pick a location close to your staff (for example `asia-south1`, Mumbai). The location cannot be changed later.
3. **Web app config:** Project settings > General > Your apps > Add app > Web. Copy the config values.
4. **Environment file:** copy `.env.example` to `.env` and paste in the values.
5. **Temporary security rules:** paste the contents of `firestore.rules` into Firestore > Rules and publish (or run `firebase deploy --only firestore:rules`). These rules let any signed-in user read and write. They are replaced with role-based rules in step 9.

## 3. Create the first admin

Staff accounts are created in two parts: a login in Firebase Authentication, and a staff profile in the `users` collection. Until the Staff screen exists (step 3), the first admin is set up by hand:

1. Authentication > Users > **Add user**: enter the email and password.
2. Copy the new user's **User UID**.
3. Firestore > Start collection `users` > Document ID: paste the UID. Add these fields:

| Field  | Type    | Value                 |
|--------|---------|-----------------------|
| name   | string  | the person's name     |
| email  | string  | same email as login   |
| phone  | string  | optional              |
| role   | string  | `admin`               |
| active | boolean | `true`                |

`active` must be the boolean `true` (not the text "true"), and `role` must be exactly `admin` or `office`. Otherwise the app shows a message and signs the user out.

The first time an admin opens the app while online, it creates the default settings lists (customer types, billing types, payment modes) in the `settings` collection. Office users need this to have happened before they can add customers.

## 4. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173 and sign in as the admin.

Run the unit tests:

```bash
npm test
```

## 5. Testing on phones

Installing the app to the home screen needs HTTPS, so phone testing is easiest on Firebase Hosting:

```bash
firebase login
firebase use --add        # choose your project
npm run build
firebase deploy --only hosting
```

Open the Hosting URL on each phone:

- **Android (Chrome):** menu > **Add to Home screen** / **Install app**.
- **iPhone (Safari):** Share > **Add to Home Screen**.

On iPhone, the installed app keeps its own storage, separate from Safari, so staff sign in once more after installing.
