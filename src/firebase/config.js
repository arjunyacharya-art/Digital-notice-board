// Firebase is used in the browser only for "Continue with Google".
// Everything else goes through the Express API (src/api/client.js).
import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const isSet = (value) => Boolean(value) && !/^your_/.test(value);

export const isGoogleLoginConfigured =
  isSet(firebaseConfig.apiKey) && isSet(firebaseConfig.authDomain) && isSet(firebaseConfig.projectId);

let auth = null;
if (isGoogleLoginConfigured) {
  const app = getApps()[0] || initializeApp(firebaseConfig);
  auth = getAuth(app);
}

export { auth };
