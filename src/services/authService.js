import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { apiRequest, emitDataChange, getToken, setToken, subscribe } from '../api/client';
import { auth as firebaseAuth, isGoogleLoginConfigured } from '../firebase/config';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIREBASE_POPUP_ERRORS = {
  'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.',
  'auth/operation-not-allowed':
    'Google sign-in is not enabled. Enable it in Firebase Console -> Authentication -> Sign-in method.',
  'auth/unauthorized-domain':
    'This website address is not authorized for Google sign-in. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains.',
  'auth/network-request-failed': 'Network error. Please check your internet connection.',
};

export function mapAuthError(error) {
  return (
    FIREBASE_POPUP_ERRORS[error?.code] || error?.message || 'Authentication failed. Please try again.'
  );
}

export { isGoogleLoginConfigured };

/**
 * "Continue with Google": Google sign-in through Firebase, then the server checks the
 * Firebase token and logs in (or creates) the account with that email.
 */
export async function loginWithGoogle({ expectedRole } = {}) {
  if (!isGoogleLoginConfigured || !firebaseAuth) {
    throw new Error('Google sign-in is not configured. Add the VITE_FIREBASE_* keys to .env.');
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(firebaseAuth, provider);

  try {
    const idToken = await credential.user.getIdToken();
    const { token, user } = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: { idToken, expectedRole },
    });
    setToken(token);
    emitDataChange('auth');
    return { user, profile: user };
  } finally {
    // The app keeps its own session; the Firebase session is not needed after this.
    signOut(firebaseAuth).catch(() => {});
  }
}

export async function registerStudent({ name, fullName, email, password, department }) {
  const trimmedName = (fullName || name || '').trim();
  const trimmedEmail = email.trim().toLowerCase();

  if (trimmedName.length < 2) {
    throw new Error('Full Name must be at least 2 characters.');
  }
  if (!EMAIL_RE.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const { token, user } = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { fullName: trimmedName, email: trimmedEmail, password, department },
  });
  setToken(token);
  emitDataChange('auth');
  return { user, profile: user };
}

export async function loginUser({ email, password, expectedRole }) {
  const trimmedEmail = email.trim().toLowerCase();
  if (!EMAIL_RE.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const { token, user } = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: trimmedEmail, password, expectedRole },
  });
  setToken(token);
  emitDataChange('auth');
  return { user, profile: user };
}

export async function resetPassword(email) {
  const trimmedEmail = email.trim().toLowerCase();
  if (!EMAIL_RE.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address to reset your password.');
  }
  // The server sends the reset email through Firebase Authentication.
  const { message } = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: trimmedEmail },
  });
  return message;
}

/** Returns the logged-in user's profile, or null if not logged in. */
export async function fetchCurrentUser() {
  if (!getToken()) return null;
  try {
    const { user } = await apiRequest('/api/auth/me');
    return user;
  } catch (err) {
    if (err?.status === 401) return null;
    throw err;
  }
}

export function subscribeToUsers({ onData, onError }) {
  return subscribe({
    topic: 'users',
    load: async () => (await apiRequest('/api/users')).users,
    onData,
    onError,
  });
}

export async function logoutUser() {
  setToken('');
  emitDataChange('auth');
}
