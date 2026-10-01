"use client";

import { buttonClass } from "@/components/ui/Button";
import { useLocale, usePagePath, useT } from "@/i18n/LocaleProvider";

/**
 * ไทย ⇄ EN. Goes to /en/<this page> (or /th/…), which proxy.ts turns into the
 * language cookie and a redirect back here.
 *
 * A plain <a> with a full page load, on purpose: a Next <Link> would prefetch
 * /en/… on hover — and that request alone would switch the language — and
 * the client router would keep serving pages it cached in the old language.
 */
export function LanguageSwitch({ onClick }: { onClick?: () => void }) {
  const locale = useLocale();
  const pathname = usePagePath();
  const other = locale === "th" ? "en" : "th";
  // Each language named in itself: "EN" on the Thai site, "ไทย" on the English one.
  const label = other === "th" ? "ไทย" : "EN";
  return (
    <a
      href={`/${other}${pathname === "/" ? "" : pathname}`}
      onClick={(event) => {
        onClick?.();
        // Keep ?chip=… and #… — not read during render, so the page can stay static.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        const { pathname: path, search, hash } = window.location;
        // A full load is the point here (see above), not router.push().
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/${other}${path === "/" ? "" : path}${search}${hash}`);
      }}
      hrefLang={other}
      lang={other}
      // Starts with the visible label, so voice control finds it by what it says.
      aria-label={`${label} · ${useT().switchLanguage}`}
      className={buttonClass({ variant: "outline", size: "l" })}
    >
      {label}
    </a>
  );
}
