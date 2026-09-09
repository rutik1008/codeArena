# CodeArena

A LeetCode-style coding judge platform. Users register, browse problems, write code
in an in-browser editor, and get their solutions judged against test cases via Judge0.
Admins can create/update/delete problems.

```
codeArena/
├── backend/     Express + MongoDB + Redis API
└── frontend/    React + Vite client
```

## ⚠️ Before you push this anywhere

Your git history has a **real Redis password and RapidAPI key** committed in
`backend/src/config/redis.js` and `backend/src/utils/problemUtility.js` (older commits).
Both files are now fixed to read from environment variables, but the *old* secrets are
still sitting in your git history and are public on GitHub right now.

1. Rotate both credentials today — Redis Cloud dashboard, RapidAPI dashboard.
2. Either scrub history (`git filter-repo` / BFG Repo-Cleaner) or start a fresh repo
   if you haven't shared this one widely yet.

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env      # fill in your real values
npm run seed:admin        # creates an admin account from ADMIN_EMAIL/ADMIN_PASSWORD in .env
npm run dev                # http://localhost:3000
```

You'll need:
- A MongoDB connection string (Atlas free tier works)
- A Redis instance (Redis Cloud free tier works) — used for token blacklisting on logout
- A Judge0 RapidAPI key (judge0-ce on RapidAPI) — used to run/judge submitted code

### Frontend

```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL should point at your backend
npm run dev                 # http://localhost:5173
```

### Creating problems

There's no admin UI yet — use `npm run seed:admin` in the backend to get an admin
account, log in as that user, and hit `POST /problem/create` directly (Postman/Thunder
Client) with a body matching `backend/src/models/problem.js`. A simple admin form is
the natural next thing to add to the frontend if you want one.

## What was fixed / added

**Backend bugs fixed:**
- `middleware/*.js` imported a non-existent `../models/user` — pointed at the real
  `userSchema.js`. Every authenticated request was crashing before this.
- `userSchema.js` had `problemSolved: { type: [string] }` (lowercase, not a real JS
  type) and was missing the `password` field entirely — logins were silently broken.
- `adminMiddleware.js` checked `payload.role`, but the JWT is only ever signed with
  `_id` and `emailId` — so `role` was always `undefined` and **no admin route could
  ever work**. Now it checks the user's role from the DB instead.
- `problem.js` model had `reqiured` typo (silently disabled that validation).
- `routes/problemCreator.js` was missing the `solvedAllProblembyUser` import and had
  `/user` registered *after* `/:id`, so it could never be reached — Express would try
  to treat `"user"` as a problem ID first.
- `index.js` only mounted the auth router — the problem and submission routes existed
  but were never wired into the app, and Redis was never actually connected.
- `getProfile` was returning the full user document, hashed password included.
- Hardcoded Redis password and RapidAPI key removed from source, moved to `.env`.

**Added:**
- `models/submission.js`, `controllers/submitCode.js`, `routes/submit.js` — there was
  no way for a regular user to actually submit code and get a verdict; only admins
  could create problems. This is the core "judge" feature of a judge platform.
- `scripts/seedAdmin.js` — a way to create your first admin account, since
  registration only ever creates `role: 'user'`.
- Full React frontend: login/register, protected routes, problem list with
  difficulty/tag filtering and solved tracking, and a problem detail view with a
  Monaco code editor, language switcher, Run (visible test cases) and Submit
  (hidden test cases, saved to your record).

## Known gaps / good next steps

- No admin UI for creating problems (currently API-only, see above)
- No pagination on the problem list
- No password-reset flow
- Judge0's free RapidAPI tier has fairly low request limits — fine for a demo, not
  for real traffic
