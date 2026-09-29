import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/server/auth-cookie";

/**
 * Cheap gate: no cookie at all → straight to the login page, so an anonymous
 * visitor never waits on a database round trip.
 *
 * It deliberately does NOT verify the signature. A proxy runs on the edge
 * runtime where `node:crypto` is unavailable, and a cookie's signature and the
 * user's current role have to be checked against the database anyway — which
 * `requireUser()` does in the layout of every protected page.
 */
export default function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|media|brand|images|_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
