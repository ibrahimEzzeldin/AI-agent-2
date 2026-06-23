'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSessionCookie, isAdminConfigured, SESSION_MAX_AGE_MS } from '@/lib/firebase-admin';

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

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect('/login');
}
