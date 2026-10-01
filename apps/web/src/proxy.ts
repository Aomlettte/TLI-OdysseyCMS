import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/i18n";

/**
 * The language switch (src/i18n/index.ts).
 *
 *   /en/<path>, /th/<path>   remember the language in a cookie and redirect to
 *                            <path> — the switcher's link, and a shareable one
 *   anything else            rewritten to /<cookie or th>/<path>, i.e. into
 *                            app/[locale], unseen by the visitor
 *
 * Never Accept-Language: Thai is the default, whatever the browser says.
 * The matcher leaves out what is not a page: route handlers, the media proxy,
 * Next's own files and anything with a file extension (images, fonts, icons).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const [, first, ...rest] = pathname.split("/");

  if (isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${rest.join("/")}`;
    url.search = search;
    const response = NextResponse.redirect(url, 307);
    response.cookies.set(LOCALE_COOKIE, first, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api/|media/|_next/|_vercel/|.*\\.[^/]+$).*)"],
};
