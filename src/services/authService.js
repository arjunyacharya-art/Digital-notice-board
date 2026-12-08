import { apiRequest, emitDataChange, getToken, setToken, subscribe } from '../api/client';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function mapAuthError(error) {
  return error?.message || 'Authentication failed. Please try again.';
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
