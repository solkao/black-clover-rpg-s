import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const APP_ID = import.meta.env.VITE_APP_ID || 'black-clover-rpg-s-v2';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

let app = null;
let auth = null;
let googleProvider = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  db = getFirestore(app);
}

export { app, auth, googleProvider, db };

export const paths = {
  personalSheets: (userId) => `artifacts/${APP_ID}/users/${userId}/sheets`,
  campaigns: () => `artifacts/${APP_ID}/campaigns`,
  campaignSheets: (campaignId) => `artifacts/${APP_ID}/campaigns/${campaignId}/sheets`,
  campaignRolls: (campaignId) => `artifacts/${APP_ID}/campaigns/${campaignId}/rolls`,
  community: () => `artifacts/${APP_ID}/community`,
};
