// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// Assuming NextAuth or similar is set up
import { getToken } from 'next-auth/jwt'; 

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const isAuthPage = request.nextUrl.pathname.startsWith('/login');

  // 1. Redirect unauthenticated users to login
  if (!token && !isAuthPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. Redirect authenticated users away from the login page
  if (token && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 3. (Crucial for SaaS) Ensure the user has an active Tenant ID
  if (token && !token.tenantId && request.nextUrl.pathname !== '/onboarding') {
    return NextResponse.redirect(new URL('/onboarding', request.url));
  }

  return NextResponse.next();
}

// Only run middleware on the dashboard, pos, and settings routes
export const config = {
  matcher: ['/dashboard/:path*', '/pos/:path*', '/settings/:path*', '/login'],
};