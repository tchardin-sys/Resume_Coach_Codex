# Resume Fit Coach

Resume Fit Coach is a local Vite/React app with an Express API. User accounts and workspace data are saved locally so each person can sign in and keep a separate resume workspace between sessions.

## Local Persistence and Authentication

- Accounts are created through `/api/auth/signup`.
- Passwords are hashed with `bcryptjs` before they are stored.
- Sessions use signed JWTs.
- Each user's resume, job description, analysis result, journal entries, and saved resumes are stored under their own account.
- The database file is created automatically at `data/db.json` when the server first needs it.
- `data/` is ignored by git so local user data is not committed.

## Run Locally

**Prerequisite:** Node.js

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set `JWT_SECRET` to a long random string.
4. Set `ANTHROPIC_API_KEY` if you want AI analysis and bullet generation.
5. Optional: set `RAPIDAPI_KEY` if you want job search results.
6. Start the app:
   `npm run dev`

The app runs from the Express server, which serves both the API and the Vite frontend.

