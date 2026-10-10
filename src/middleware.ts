import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/auth.config';

// Edge-safe instance: reads the session cookie only, never touches the database.
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const user = req.auth?.user;

  if (!user) {
    return NextResponse.redirect(new URL('/', nextUrl));
  }

  const path = nextUrl.pathname;
  const inSuperArea = path === '/admin/super' || path.startsWith('/admin/super/');
  if (inSuperArea && user.role !== 'SUPER_ADMIN') {
    return NextResponse.redirect(new URL('/dashboard', nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/journal/:path*',
    '/insights/:path*',
    '/settings/:path*',
    '/admin/:path*',
  ],
};
