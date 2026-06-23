
// Firebase client SDK initialization.
// Config is read from NEXT_PUBLIC_* env vars, falling back to the values
// provisioned by Firebase Studio so local dev keeps working out of the box.
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyDoM47hStXmeITj_Px5gQrgFn9Po4y4XC4",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "agent-assist-ai-ke1xh.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "agent-assist-ai-ke1xh",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "agent-assist-ai-ke1xh.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "720783401355",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:720783401355:web:7de01eb17754310ac3cf8e",
};

// Initialize Firebase (singleton)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth };
