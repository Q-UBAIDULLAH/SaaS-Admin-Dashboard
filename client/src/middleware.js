import { NextResponse } from "next/server";

// Fast UX gate only. The real security check is the Express API on every request.
export function middleware(req) {
  const hasToken = req.cookies.has("token");
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/dashboard") && !hasToken) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if ((pathname === "/login" || pathname === "/register") && hasToken) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/login", "/register"] };
