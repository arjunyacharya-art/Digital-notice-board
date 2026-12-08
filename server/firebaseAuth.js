// Firebase Authentication is used for two things only:
//  1. "Continue with Google": checking the Firebase ID token the browser got from Google.
//  2. "Forgot password" emails (below).
//
// Users and passwords live in SQLite. For a reset, we keep a "shadow" Firebase Auth
// account per email (created on demand with a random password) so Firebase can send
// its standard reset email. After the user picks a new password on Firebase's page,
// their next login is checked against Firebase, copied into SQLite, and the Firebase
// password is set back to random so the emailed reset only works once.
//
// Talks to the Firebase Auth REST API, so only the Web API key is needed.

import { randomBytes } from 'node:crypto';

const API_KEY = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '';
// FIREBASE_AUTH_EMULATOR_HOST (e.g. localhost:9099) points at the Firebase Auth emulator for testing.
const EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const BASE = EMULATOR
  ? `http://${EMULATOR}/identitytoolkit.googleapis.com/v1/accounts`
  : 'https://identitytoolkit.googleapis.com/v1/accounts';

export const isFirebaseConfigured = Boolean(API_KEY) && !API_KEY.includes('your_api_key');

class FirebaseError extends Error {
  constructor(code) {
    super(`Firebase: ${code}`);
    this.code = code;
  }
}

async function call(action, body) {
  const res = await fetch(`${BASE}:${action}?key=${encodeURIComponent(API_KEY)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Codes look like "EMAIL_EXISTS" or "WEAK_PASSWORD : Password should be...".
    throw new FirebaseError(String(data?.error?.message || res.status).split(' ')[0]);
  }
  return data;
}

const randomPassword = () => randomBytes(24).toString('hex');

/** Makes sure a Firebase account exists for this email, then sends the reset email. */
export async function sendFirebaseResetEmail(email) {
  try {
    await call('signUp', { email, password: randomPassword(), returnSecureToken: true });
  } catch (err) {
    if (err.code !== 'EMAIL_EXISTS') throw err;
  }
  await call('sendOobCode', { requestType: 'PASSWORD_RESET', email });
}

/**
 * Returns true if Firebase accepts this email/password (i.e. the user just set it
 * through the reset email). On success, the Firebase password is rotated to random.
 */
export async function checkFirebaseResetPassword(email, password) {
  let session;
  try {
    session = await call('signInWithPassword', { email, password, returnSecureToken: true });
  } catch {
    return false;
  }
  try {
    await call('update', { idToken: session.idToken, password: randomPassword(), returnSecureToken: false });
  } catch (err) {
    console.error('Could not rotate Firebase password after reset:', err.message);
  }
  return true;
}

/**
 * Checks a Firebase ID token from "Continue with Google" and returns the verified
 * Google account ({ email, name }), or throws. Firebase only accepts tokens issued
 * for this project's API key, so tokens from other projects are rejected.
 */
export async function verifyGoogleIdToken(idToken) {
  const data = await call('lookup', { idToken });
  const account = data?.users?.[0];
  const viaGoogle = account?.providerUserInfo?.some((p) => p.providerId === 'google.com');
  if (!account?.email || !account.emailVerified || !viaGoogle) {
    throw new FirebaseError('NOT_A_VERIFIED_GOOGLE_ACCOUNT');
  }
  return {
    email: account.email.toLowerCase(),
    name: account.displayName || account.providerUserInfo.find((p) => p.displayName)?.displayName || '',
  };
}
