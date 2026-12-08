# Digital Notice Board System

A complete, modern, responsive **Digital Notice Board System** built as a 5th-semester Computer Science & Engineering (CSE) Software Engineering and Project Management project using **React.js, Vite, and Tailwind CSS** on the frontend and **Node.js, Express, and SQLite** on the backend.

---

## Project Objective

Replace traditional paper-based college notice boards with a centralized, real-time, eco-friendly digital platform where administrators can publish verified announcements and students/users can view, search, filter, sort, and download notices anytime from any device.

---

## Key Features

- **Home Page**: Project title, welcome overview, live updating date & time clock, live board summary counters, Urgent/Important notices highlight, Latest College Announcements, and 7 category channels.
- **User Authentication**: Continue with Google, Registration (`Full Name`, `Email`, `Password`, `Confirm Password`), Login, Logout, input validation, persistent sessions (JWT), and bcrypt-hashed passwords. New accounts always start with `role: "user"`.
- **User Dashboard** (`/student` / `/dashboard`): Read-only access to published active notices, latest announcements, urgent highlights, category browsing, keyword search (title & description), category/priority/date filters, publication date sorting (Latest / Oldest), PDF downloads, and image previews.
- **Admin Dashboard** (`/admin`): Role-protected (`role: "admin"` in the database) console to view Total Notices, Active Notices, Expired Notices, Urgent Notices, and Total Registered Users; add, edit, and delete notices; upload PDFs & images (stored in `server/uploads/`); manage attachments; toggle Active/Expired status; and review Contact feedback.
- **Notice Categories**:
  1. College Announcements
  2. Examination Notices
  3. Events and Workshops
  4. Placement Notifications
  5. Department Notices
  6. General Announcements
  7. Holiday Notices
- **Security**: Every write is checked on the server. Only admins can create, edit, or delete notices, upload files, or view users and feedback, and users cannot make themselves `admin`.

---

## Architecture

```
Local:   React (Vite :5173) ──/api──▶ Express (server/, :4000) ──▶ SQLite file (server/data/notice-board.db)
                                                              └──▶ Uploads on disk (server/uploads/)

Vercel:  React (static, dist/) ──/api──▶ Express as a serverless function (api/index.js) ──▶ Turso (hosted SQLite)
                     └────────── attachments uploaded directly ──────────▶ Vercel Blob
```

The same Express app (`server/app.js`) runs in both places. Which database and file storage it uses
depends only on environment variables: `TURSO_DATABASE_URL` switches to Turso and
`BLOB_READ_WRITE_TOKEN` switches to Vercel Blob. Without them, everything is stored locally.

| Folder / file | Purpose |
| :--- | :--- |
| `server/app.js` | Express app: API routes and error handling |
| `server/index.js` | Local server (`npm run dev` / `npm start`), also serves the built frontend |
| `api/index.js` | Vercel serverless function wrapping `server/app.js` |
| `vercel.json` | Vercel build settings and URL rewrites |
| `server/db.js` | Database connection (libSQL: local file or Turso) and tables |
| `server/auth.js` | JWT login tokens and admin checks |
| `server/firebaseAuth.js` | Google sign-in check and password reset emails via Firebase Auth |
| `server/routes/` | `auth.js`, `notices.js`, `feedback.js`, `uploads.js` |
| `server/scripts/` | `make-admin.js`, `reset-password.js` |
| `src/api/client.js` | Frontend API client (token storage, uploads, auto-refresh) |
| `src/services/` | Auth, notice, and feedback functions used by the pages |

---

## Database Structure (SQLite)

### 1. `users`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `TEXT` (UUID) | Primary key |
| `full_name` | `TEXT` | Full name of user or admin |
| `email` | `TEXT` (unique) | Email address (stored lowercase) |
| `password_hash` | `TEXT` | bcrypt hash; plain passwords are never stored |
| `role` | `TEXT` | `'user'` (default on signup) or `'admin'` |
| `department` | `TEXT` | Academic department |
| `created_at` | `TEXT` | ISO timestamp |

### 2. `notices`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `TEXT` (UUID) | Primary key |
| `title` | `TEXT` | Notice headline |
| `description` | `TEXT` | Full notice description |
| `category` | `TEXT` | One of the 7 notice categories |
| `published_date` | `TEXT` | `YYYY-MM-DD` publication date |
| `expiry_date` | `TEXT` | `YYYY-MM-DD` expiry date |
| `priority` | `TEXT` | `'High'`, `'Medium'`, or `'Low'` |
| `status` | `TEXT` | `'Active'` or `'Expired'` |
| `attachment_url` | `TEXT` | `/uploads/...` file or external link |
| `attachment_name` | `TEXT` | Display filename for attachment |
| `attachment_type` | `TEXT` | MIME type for image/PDF rendering |
| `created_by` | `TEXT` | Issuer name |
| `created_by_uid` | `TEXT` | Issuer user ID |
| `created_at` / `updated_at` | `TEXT` | ISO timestamps |

### 3. `feedback`
Stores Contact Page submissions (`name`, `email`, `department`, `subject`, `message`, `created_at`).

---

## REST API

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Create a user account, returns a token |
| `POST` | `/api/auth/login` | Public | Log in (`expectedRole: "admin"` for admin login) |
| `POST` | `/api/auth/google` | Public | Log in with a Firebase Google ID token |
| `POST` | `/api/auth/forgot-password` | Public | Send a reset email via Firebase |
| `GET` | `/api/auth/me` | Logged in | Current user's profile |
| `GET` | `/api/notices` | Public | Active notices (`?all=1` for admins: all notices) |
| `POST` | `/api/notices` | Admin | Create a notice |
| `PUT` | `/api/notices/:id` | Admin | Edit a notice |
| `PATCH` | `/api/notices/:id/status` | Admin | Set `Active` / `Expired` |
| `DELETE` | `/api/notices/:id` | Admin | Delete a notice and its uploaded file |
| `POST` | `/api/uploads` | Admin | Upload a PDF/image/DOC (max 10 MB) |
| `POST` | `/api/feedback` | Public | Submit the contact form |
| `GET` / `DELETE` | `/api/feedback[/:id]` | Admin | View or delete feedback |
| `GET` | `/api/users` | Admin | List registered users |

Lists refresh automatically every 15 seconds and immediately after any change you make. If the server
is unreachable or has no active notices yet, public pages show clearly labeled preview notices.

---

## Local Installation & Running

Requires **Node.js 22.9 or newer**. No database setup is needed locally.

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **(Optional) Settings**: copy `.env.example` to `.env` to change the port or set `JWT_SECRET`.
   Without it, sensible defaults are used.
3. **Start the backend and frontend together**:
   ```bash
   npm run dev
   ```
   Open http://localhost:5173. The database file is created automatically on first run.
4. **Production**: build the frontend, then serve everything from Express on port 4000:
   ```bash
   npm run build
   npm start
   ```

---

## Admin Access

1. Register an account through the website's **Register** tab (`/login`).
2. In a terminal in the project folder, promote it:
   ```bash
   npm run make-admin -- your@email.com
   ```
   (Add `--revoke` at the end to turn an admin back into a normal user.)
3. Sign in on the **Admin Login** tab (`/login` or `/admin-login`) to access `/admin`.

### Sign in with Google (Firebase)
The login page has a **Continue with Google** button (on both User and Admin login).

**Setup:** in the Firebase Console, enable **Authentication → Sign-in method → Google**, and put the
Web app config in `.env` (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`; see `.env.example`). Restart `npm run dev`.
When you deploy to a real domain, add it under **Authentication → Settings → Authorized domains**.

**How it works:** the browser signs in with Google through Firebase and sends the Firebase ID token
to `POST /api/auth/google`. The server confirms the token with Firebase, then logs in the account with
the same email, or creates a new **user** account for it. Roles still come from SQLite, so a Google
login only reaches `/admin` if that email was promoted with `npm run make-admin`.

### Forgotten passwords (Firebase email)
Firebase is used only for Google sign-in and password reset emails; all other data stays in SQLite.

**Setup:** in the [Firebase Console](https://console.firebase.google.com/), enable
**Authentication → Sign-in method → Email/Password**. The server uses the same
`VITE_FIREBASE_API_KEY` from `.env`.

**How it works:**
1. The user clicks **Forgot Password** and enters their email.
2. The server creates a matching Firebase account for that email if needed (random password)
   and asks Firebase to send its standard reset email.
3. The user chooses a new password on Firebase's page, then logs in to the notice board with it.
4. On that login, the server confirms the password with Firebase, saves it to SQLite, and
   scrambles the Firebase password again, so each reset link works only once. The new password
   is accepted for up to 2 hours after the reset request.

Without Firebase, an administrator can still reset a password from the terminal:
```bash
npm run reset-password -- student@college.edu NewPassword123
```

### Backups
Locally, all data lives in `server/data/` (database and login secret) and `server/uploads/`
(attachments); copy both folders to back up. They are excluded from Git. On Vercel, the data is in
your Turso database (`turso db shell notice-board .dump > backup.sql`) and your Vercel Blob store.

---

## Deploy to Vercel

Vercel's servers do not keep files, so the hosted site stores data in **Turso** (hosted SQLite,
free tier) and attachments in **Vercel Blob** (free tier). Everything else is the same code.

1. **Create the Turso database** (https://turso.tech, sign up free), then in a terminal:
   ```bash
   curl -sSfL https://get.tur.so/install.sh | bash   # install the Turso CLI
   turso auth login
   turso db create notice-board
   turso db show notice-board --url                  # -> TURSO_DATABASE_URL (libsql://...)
   turso db tokens create notice-board               # -> TURSO_AUTH_TOKEN
   ```
2. **Import the project in Vercel**: https://vercel.com/new → pick this GitHub repository. Vercel
   reads `vercel.json`, so the build settings need no changes.
3. **Add Environment Variables** (Project → Settings → Environment Variables), then deploy:
   | Name | Value |
   | :--- | :--- |
   | `TURSO_DATABASE_URL` | from step 1 |
   | `TURSO_AUTH_TOKEN` | from step 1 |
   | `JWT_SECRET` | a long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | same as your local `.env` |
4. **Create the Blob store**: Project → **Storage** → **Create Database** → **Blob** → connect it to
   the project. This adds `BLOB_READ_WRITE_TOKEN` automatically. **Redeploy** afterwards
   (Deployments → ⋯ → Redeploy) so the new variable is picked up.
5. **Allow Google sign-in on the new domain**: Firebase Console → Authentication → Settings →
   Authorized domains → add `your-project.vercel.app`.
6. **Make yourself admin on the live site**: register on the deployed site, then run locally with
   the Turso values in your `.env`:
   ```bash
   npm run make-admin -- you@college.edu
   ```
   (`npm run make-admin` and `npm run reset-password` use Turso whenever `TURSO_DATABASE_URL` is set.)

Every push to `main` on GitHub redeploys the site automatically.
