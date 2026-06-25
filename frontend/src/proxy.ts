import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected route prefixes
const protectedRoutePrefixes = ['/admin', '/organizer', '/staff'];

// Define specifically protected customer routes
const customerProtectedRoutes = [
  '/customer/profile',
  '/customer/checkout',
  '/customer/orders',
];

// Define login routes
const loginRoutes = [
  '/admin/login',
  '/customer/login',
  '/organizer/login',
  '/staff/login',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Ignore static files and API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Check for refresh token in HttpOnly cookies
  const hasRefreshToken = request.cookies.has('refresh_token');

  const isLoginRoute = loginRoutes.includes(pathname);
  const isOrganizerLoginRoute = pathname === '/organizer/login';
  const isProtectedRoute =
    (protectedRoutePrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ) ||
      customerProtectedRoutes.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`),
      )) &&
    !isLoginRoute;

  // Protect dashboard routes
  if (isProtectedRoute && !hasRefreshToken) {
    let loginUrl = new URL('/', request.url);
    if (pathname.startsWith('/admin'))
      loginUrl = new URL('/admin/login', request.url);
    if (pathname.startsWith('/customer'))
      loginUrl = new URL('/customer/login', request.url);
    if (pathname.startsWith('/organizer'))
      loginUrl = new URL('/organizer/login', request.url);
    if (pathname.startsWith('/staff'))
      loginUrl = new URL('/staff/login', request.url);

    return NextResponse.redirect(loginUrl);
  }

  // Prevent accessing login if already authenticated
  if (isLoginRoute && hasRefreshToken && !isOrganizerLoginRoute) {
    let dashboardUrl = new URL('/', request.url);
    if (pathname.startsWith('/admin'))
      dashboardUrl = new URL('/admin/dashboard', request.url);
    if (pathname.startsWith('/customer'))
      dashboardUrl = new URL('/customer', request.url);
    if (pathname.startsWith('/organizer'))
      dashboardUrl = new URL('/organizer/dashboard', request.url);
    if (pathname.startsWith('/staff'))
      dashboardUrl = new URL('/staff/dashboard', request.url);

    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
