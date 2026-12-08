// Small client for the notice board's Express API (see server/).
// In development Vite proxies /api and /uploads to the server (vite.config.js).

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'dnb_auth_token';
const POLL_INTERVAL_MS = 15000;

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage unavailable (private mode); the session lasts until reload.
  }
}

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function networkError() {
  return new ApiError(
    'Cannot reach the notice board server. Make sure it is running (npm run dev).',
    0,
    'unavailable'
  );
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw networkError();
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken('');
      emitDataChange('auth');
    }
    const code =
      res.status === 403 ? 'permission-denied' : res.status >= 500 || !data ? 'unavailable' : 'error';
    throw new ApiError(data?.error || `Request failed (${res.status}).`, res.status, code);
  }
  return data;
}

// Upload with progress reporting (fetch cannot report upload progress).
export function apiUpload(path, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl(path));
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () => reject(networkError());
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(data?.error || `Upload failed (${xhr.status}).`, xhr.status));
    };

    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}

// --- Change notifications -------------------------------------------------
// Mutations call emitDataChange(topic) so open lists refresh immediately;
// polling picks up changes made by other users/browsers.

const listeners = new Map();

export function emitDataChange(topic) {
  (listeners.get(topic) || new Set()).forEach((fn) => fn());
}

export function onDataChange(topic, fn) {
  if (!listeners.has(topic)) listeners.set(topic, new Set());
  listeners.get(topic).add(fn);
  return () => listeners.get(topic).delete(fn);
}

/**
 * Repeatedly loads data, like a live subscription.
 * Returns an unsubscribe function.
 */
export function subscribe({ topic, load, onData, onError, intervalMs = POLL_INTERVAL_MS }) {
  let active = true;
  let inFlight = false;
  let rerun = false;

  const run = async () => {
    if (!active) return;
    if (inFlight) {
      // A change arrived mid-request: load again once this one finishes.
      rerun = true;
      return;
    }
    inFlight = true;
    try {
      const data = await load();
      if (active) onData(data);
    } catch (err) {
      if (active && onError) onError(err);
    } finally {
      inFlight = false;
      if (rerun) {
        rerun = false;
        run();
      }
    }
  };

  run();
  const timer = setInterval(() => {
    if (document.visibilityState !== 'hidden') run();
  }, intervalMs);
  const offChange = onDataChange(topic, run);

  return () => {
    active = false;
    clearInterval(timer);
    offChange();
  };
}
