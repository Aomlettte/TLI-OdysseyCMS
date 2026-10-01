"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, dictionary, isLocale, type Dictionary, type Locale } from ".";

/**
 * The page's language, for client components. The layout sets it from its
 * `[locale]` param; server components get the locale as a prop instead.
 */
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = (): Locale => useContext(LocaleContext);
export const useT = (): Dictionary => dictionary(useContext(LocaleContext));

/**
 * The page's path as the visitor sees it. `usePathname()` alone is not: while
 * a page is prerendered it returns the rewritten `/th/discover`, in the
 * browser `/discover` — and the two would not hydrate.
 */
export function usePagePath(): string {
  const pathname = usePathname();
  const [, first, ...rest] = pathname.split("/");
  return isLocale(first) ? `/${rest.join("/")}` : pathname;
}

type Args<K extends keyof Dictionary> = Dictionary[K] extends (...args: infer A) => string ? A : [];

/**
 * One entry of the dictionary as text — how a server component, which cannot
 * read the context, still prints the page's language: `<T k="noPosts" />`,
 * `<T k="episodeRow" args={[17]} />`.
 */
export function T<K extends keyof Dictionary>({ k, args }: { k: K; args?: Args<K> }) {
  const entry: unknown = useT()[k];
  return <>{typeof entry === "function" ? entry(...(args ?? [])) : entry}</>;
}
