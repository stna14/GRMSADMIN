// proxy.ts
// Next.js 16 renamed "middleware" to "proxy".
// Runs before every matched request.
// Blocks access to /dashboard/* unless the "admin_token" cookie exists.
// Does NOT verify the JWT signature (that's the backend's job) — just
// checks presence, then redirects unauthenticated users to /login.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const TOKEN_COOKIE = "admin_token";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;

  const isDashboard = pathname.startsWith("/dashboard");
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");

  // 1) Not logged in + trying to hit dashboard → send to login
  if (isDashboard && !token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // 2) Logged in + hitting an auth page → send to dashboard
  if (isAuthPage && token) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Only run on dashboard and auth pages. Skip static assets, api, _next.
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/forgot-password",
    "/reset-password",
  ],
};