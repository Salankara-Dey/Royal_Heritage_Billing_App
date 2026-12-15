// Next.js middleware – protects all dashboard routes
// Runs at the Edge before any page renders

import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { getJwtSecretBytes } from "@/lib/auth/secret";

const PUBLIC_PATHS = ["/login", "/forgot-password", "/api/auth", "/api/health"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public paths through
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  if (isPublic) return NextResponse.next();

  const isApi = pathname.startsWith("/api/");

  // Check for session cookie
  const sessionCookie = request.cookies.get("rh_session");
  if (!sessionCookie?.value) {
    if (isApi) {
      return NextResponse.json(
        { message: "Session expired or unauthorized. Please sign in again." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify cryptographically at the Edge
  try {
    await jwtVerify(sessionCookie.value, getJwtSecretBytes());
  } catch {
    if (isApi) {
      const res = NextResponse.json(
        { message: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
      res.cookies.delete("rh_session");
      return res;
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete("rh_session");
    return res;
  }

  // Add security headers to every response
  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimisation)
     * - favicon.ico
     * - public folder assets
     */
    "/((?!_next/static|_next/image|favicon.ico|logos|icons).*)",
  ],
};
