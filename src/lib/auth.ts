import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifySession, type SessionUser } from '@/lib/firebase-admin';

const SESSION_COOKIE = '__session';

/** Returns the current authenticated user from the session cookie, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/** Redirects to /login if unauthenticated; returns the user otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

/**
 * Requires the user to hold one of the given roles, else redirects home.
 * Dev sessions (no Firebase configured) are treated as Admin.
 */
export async function requireRole(roles: string[]): Promise<SessionUser> {
  const user = await requireUser();
  if (user.dev) return user;
  if (!user.role || !roles.includes(user.role)) redirect('/');
  return user;
}
