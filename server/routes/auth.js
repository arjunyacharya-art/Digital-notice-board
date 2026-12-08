import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { HttpError, requireAdmin, requireUser, signToken } from '../auth.js';
import { DEFAULT_DEPARTMENT } from '../config.js';
import { db, toUser } from '../db.js';
import { EMAIL_RE, str } from '../validate.js';
import {
  checkFirebaseResetPassword,
  isFirebaseConfigured,
  sendFirebaseResetEmail,
  verifyGoogleIdToken,
} from '../firebaseAuth.js';

// Firebase reset links expire after 1 hour; allow a little slack.
const RESET_WINDOW_MS = 2 * 60 * 60 * 1000;
const RESET_RESEND_MS = 60 * 1000;

const router = Router();

const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const insertUser = db.prepare(`
  INSERT INTO users (id, full_name, email, password_hash, role, department, created_at)
  VALUES (?, ?, ?, ?, 'user', ?, ?)
`);
const listUsers = db.prepare('SELECT * FROM users ORDER BY created_at DESC');
const setResetRequested = db.prepare('UPDATE users SET reset_requested_at = ? WHERE id = ?');
const applyResetPassword = db.prepare(
  'UPDATE users SET password_hash = ?, reset_requested_at = NULL WHERE id = ?'
);

function resetIsPending(row) {
  if (!row?.reset_requested_at) return false;
  return Date.now() - Date.parse(row.reset_requested_at) < RESET_WINDOW_MS;
}

router.post('/auth/register', async (req, res) => {
  const fullName = str(req.body?.fullName ?? req.body?.name, 120);
  const email = str(req.body?.email, 254).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const department = str(req.body?.department, 120) || DEFAULT_DEPARTMENT;

  if (fullName.length < 2) throw new HttpError(400, 'Full Name must be at least 2 characters.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters long.');
  if (findByEmail.get(email)) {
    throw new HttpError(409, 'An account with this email already exists. Please log in instead.');
  }

  const id = randomUUID();
  const passwordHash = await bcrypt.hash(password, 10);
  // New accounts are always plain users; admins are promoted with `npm run make-admin`.
  insertUser.run(id, fullName, email, passwordHash, department, new Date().toISOString());

  const user = toUser(findByEmail.get(email));
  res.status(201).json({ token: signToken(user), user });
});

router.post('/auth/login', async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const expectedRole = req.body?.expectedRole;

  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (!password) throw new HttpError(400, 'Please enter your password.');

  const row = findByEmail.get(email);
  let ok = row ? await bcrypt.compare(password, row.password_hash) : false;

  // After a reset email, the new password is held by Firebase: check it there and copy it over.
  if (!ok && resetIsPending(row) && isFirebaseConfigured) {
    ok = await checkFirebaseResetPassword(email, password);
    if (ok) applyResetPassword.run(await bcrypt.hash(password, 10), row.id);
  }

  if (!ok) {
    throw new HttpError(401, 'Invalid email or password. Please check your credentials and try again.');
  }
  if (expectedRole === 'admin' && row.role !== 'admin') {
    throw new HttpError(
      403,
      'Access denied: This account does not have Administrator privileges. Please use User Login.'
    );
  }

  const user = toUser(row);
  res.json({ token: signToken(user), user });
});

// "Continue with Google": the browser signs in with Google through Firebase and sends
// us the Firebase ID token. Existing accounts are matched by email; new ones become users.
router.post('/auth/google', async (req, res) => {
  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
  const expectedRole = req.body?.expectedRole;
  if (!idToken) throw new HttpError(400, 'Missing Google sign-in token.');
  if (!isFirebaseConfigured) {
    throw new HttpError(503, 'Google sign-in is not set up on the server. Add FIREBASE_API_KEY to .env.');
  }

  let google;
  try {
    google = await verifyGoogleIdToken(idToken);
  } catch (err) {
    console.error('Google sign-in check failed:', err.message);
    throw new HttpError(401, 'Google sign-in could not be verified. Please try again.');
  }

  let row = findByEmail.get(google.email);
  if (!row) {
    if (expectedRole === 'admin') {
      throw new HttpError(
        403,
        'Access denied: No administrator account uses this Google email. Please use User Login.'
      );
    }
    // Google-only account: it gets a random password nobody knows (Forgot Password can set one).
    const unusablePassword = await bcrypt.hash(randomUUID() + randomUUID(), 10);
    const fullName = google.name || google.email.split('@')[0];
    insertUser.run(
      randomUUID(), fullName.slice(0, 120), google.email, unusablePassword,
      DEFAULT_DEPARTMENT, new Date().toISOString()
    );
    row = findByEmail.get(google.email);
  }

  if (expectedRole === 'admin' && row.role !== 'admin') {
    throw new HttpError(
      403,
      'Access denied: This account does not have Administrator privileges. Please use User Login.'
    );
  }

  const user = toUser(row);
  res.json({ token: signToken(user), user });
});

router.post('/auth/forgot-password', async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address to reset your password.');
  }
  if (!isFirebaseConfigured) {
    throw new HttpError(
      503,
      'Password reset email is not set up. Add FIREBASE_API_KEY to .env, or ask an administrator to reset your password.'
    );
  }

  // Same reply whether or not the account exists, so emails cannot be probed.
  const reply = {
    message: 'If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.',
  };

  const row = findByEmail.get(email);
  if (!row) return res.json(reply);
  if (row.reset_requested_at && Date.now() - Date.parse(row.reset_requested_at) < RESET_RESEND_MS) {
    return res.json(reply);
  }

  try {
    await sendFirebaseResetEmail(email);
  } catch (err) {
    console.error('Firebase reset email failed:', err.message);
    throw new HttpError(
      502,
      'Could not send the reset email right now. Please try again later or contact an administrator.'
    );
  }
  setResetRequested.run(new Date().toISOString(), row.id);
  res.json(reply);
});

router.get('/auth/me', requireUser, (req, res) => {
  res.json({ user: req.user });
});

router.get('/users', requireAdmin, (_req, res) => {
  res.json({ users: listUsers.all().map(toUser) });
});

export default router;
