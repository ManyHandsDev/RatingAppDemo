/**
 * Next.js Middleware
 *
 * Runs on every request. Handles:
 * 1. Session refresh (keeps auth tokens fresh)
 * 2. Auth redirect (unauthenticated users → /login)
 * 3. Auth redirect (authenticated users on /login → /)
 */

import { NextRequest, NextResponse } from "next/server";
import { createMiddlewareClient } from "@/shared/lib/supabase/middleware";

/** Routes that don't require authentication */
const PUBLIC_ROUTES = ["/login", "/register", "/auth/callback"];

export async function middleware(request: NextRequest) {
  const client = createMiddlewareClient(request);

  // Refresh session (this updates cookies if the token was refreshed).
  // Access client.response AFTER getUser() so the getter returns the
  // latest NextResponse (with refreshed session cookies).
  const {
    data: { user },
  } = await client.supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // Unauthenticated user trying to access protected route → redirect to login
  if (!user && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user on auth pages → redirect to home
  if (user && isPublicRoute) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return client.response;
}

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder files (icons, fonts, manifest)
     * - api routes (handled separately)
     */
    "/((?!_next/static|_next/image|favicon.ico|icons|fonts|manifest.json|api).*)",
  ],
};
