import 'server-only';
import admin from 'firebase-admin';

/**
 * Centralized Firebase Admin SDK access.
 *
 * The app is designed to run in two modes:
 *  - **Configured:** SERVICE_ACCOUNT_KEY is set -> real Firebase Auth / session cookies.
 *  - **Dev/mock:** key absent -> Admin is unavailable and callers fall back to a
 *    lightweight dev session so the app stays usable locally.
 */

let initialized = false;

export function isAdminConfigured(): boolean {
  const key = process.env.SERVICE_ACCOUNT_KEY;
  return !!key && key.trim() !== '';
}

/** Returns the admin app, initializing once, or null when not configured. */
function getAdminApp(): admin.app.App | null {
  if (admin.apps.length > 0) return admin.app();
  if (!isAdminConfigured()) return null;

  try {
    const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT_KEY as string);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    initialized = true;
    return admin.app();
  } catch (error: any) {
    console.error('Firebase Admin initialization error:', error.message);
    return null;
  }
}

export function getAdminAuth(): admin.auth.Auth | null {
  const app = getAdminApp();
  return app ? app.auth() : null;
}

/** Session cookie lifetime: 5 days. */
export const SESSION_MAX_AGE_MS = 60 * 60 * 24 * 5 * 1000;

/**
 * Exchanges a Firebase ID token for a session cookie.
 * Returns null when Admin is not configured (caller uses dev fallback).
 */
export async function createSessionCookie(idToken: string): Promise<string | null> {
  const auth = getAdminAuth();
  if (!auth) return null;
  return auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
}

export type SessionUser = {
  uid: string;
  email?: string;
  name?: string;
  role?: string;
  dev?: boolean;
};

/**
 * Verifies a session cookie and returns the decoded user, or null if invalid.
 * Handles the dev session ("dev:<email>") used when Admin is not configured.
 */
export async function verifySession(cookieValue: string | undefined): Promise<SessionUser | null> {
  if (!cookieValue) return null;

  // Dev session fallback (no Firebase configured).
  if (cookieValue.startsWith('dev:')) {
    const email = cookieValue.slice(4) || 'dev@local';
    return { uid: 'dev-user', email, name: 'Dev User', role: 'Admin', dev: true };
  }

  const auth = getAdminAuth();
  if (!auth) return null;
  try {
    const decoded = await auth.verifySessionCookie(cookieValue, true);
    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
      role: (decoded.role as string) || 'agent',
    };
  } catch {
    return null;
  }
}
