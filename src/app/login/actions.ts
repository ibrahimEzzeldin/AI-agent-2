'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSessionCookie, getAdminAuth, isAdminConfigured, SESSION_MAX_AGE_MS } from '@/lib/firebase-admin';
import { sendEmail } from '@/ai/flows/send-email';

const SESSION_COOKIE = '__session';

function cookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSec,
  };
}

/**
 * Called from the login page after a successful client-side Firebase sign-in.
 * Exchanges the ID token for a secure, httpOnly session cookie.
 */
export async function createSession(idToken: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const sessionCookie = await createSessionCookie(idToken);
    if (!sessionCookie) {
      return { ok: false, error: 'Server auth is not configured (missing SERVICE_ACCOUNT_KEY).' };
    }
    const store = await cookies();
    store.set(SESSION_COOKIE, sessionCookie, cookieOptions(SESSION_MAX_AGE_MS / 1000));
    return { ok: true };
  } catch (error: any) {
    console.error('createSession error:', error?.message);
    return { ok: false, error: 'Failed to create session.' };
  }
}

/**
 * Dev-only login used when Firebase Admin is not configured, so the app
 * remains usable locally. Sets a clearly-marked dev session cookie.
 */
export async function devLogin(email: string): Promise<{ ok: boolean; error?: string }> {
  if (process.env.NODE_ENV === 'production' || isAdminConfigured()) {
    return { ok: false, error: 'Dev login is disabled.' };
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, `dev:${email || 'dev@local'}`, cookieOptions(SESSION_MAX_AGE_MS / 1000));
  return { ok: true };
}

/**
 * Sends a password-reset email via Gmail.
 *
 * When Admin is configured we generate the reset link ourselves and email it
 * through Gmail (full control over the message). When it isn't, we signal the
 * client to fall back to Firebase's own `sendPasswordResetEmail`.
 *
 * Always reports success to the caller to avoid leaking which emails exist.
 */
export async function requestPasswordReset(
  email: string
): Promise<{ ok: boolean; fallbackToClient?: boolean }> {
  const auth = getAdminAuth();
  if (!auth) {
    return { ok: true, fallbackToClient: true };
  }
  try {
    const link = await auth.generatePasswordResetLink(email);
    const body = `
      <div style="font-family:Arial,sans-serif;line-height:1.6">
        <h2>Reset your Agent Assist AI password</h2>
        <p>We received a request to reset your password. Click the button below to choose a new one:</p>
        <p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">Reset Password</a></p>
        <p>If you didn't request this, you can safely ignore this email.</p>
      </div>`;
    await sendEmail({ to: email, subject: 'Reset your Agent Assist AI password', body });
  } catch (error: any) {
    // user-not-found etc. — swallow to avoid account enumeration.
    console.warn('requestPasswordReset:', error?.message);
  }
  return { ok: true };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect('/login');
}
