import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = '__session';

// Public routes that never require authentication.
const PUBLIC_PATHS = ['/login', '/signup', '/reset-password', '/widget'];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Edge middleware: gate every app route on the presence of a session cookie.
 * Cryptographic verification of the cookie (Firebase Admin) happens in server
 * components/actions, which cannot run on the Edge runtime.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = !!req.cookies.get(SESSION_COOKIE)?.value;

  // Authenticated users shouldn't see the login page.
  if (pathname === '/login' && hasSession) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  if (!hasSession) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Run on all routes except Next internals, the auth API, and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|widget.js|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico)$).*)'],
};
