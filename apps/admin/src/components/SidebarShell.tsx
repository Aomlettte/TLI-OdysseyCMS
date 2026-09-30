"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * The sidebar, and on a phone the bar that replaces it.
 *
 * Wider than 860px nothing changes: the sidebar sits on the left. Narrower, a
 * sticky top bar holds the logo, the current section and a menu button, and
 * the sidebar becomes a drawer over the page — otherwise the whole menu stacks
 * above the content and fills the first screen. The drawer closes on a link,
 * Escape or a tap outside; while closed it is `inert`, so neither a tap nor
 * the keyboard reaches links you cannot see.
 */
const MOBILE = "(max-width: 860px)";

export function SidebarShell({
  section,
  children,
}: {
  /** Name of the current section, shown in the top bar. */
  section: Record<string, string>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);

  useEffect(() => {
    const query = window.matchMedia(MOBILE);
    const sync = () => {
      setMobile(query.matches);
      if (!query.matches) setOpen(false);
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // A link was followed: the page behind is the new one, so get out of the way.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("drawer-open");
    drawer.current?.querySelector<HTMLElement>('a[aria-current="page"], a')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("drawer-open");
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current =
    Object.entries(section).find(([href]) => pathname === href || pathname.startsWith(`${href}/`))?.[1] ?? "";

  return (
    <>
      <header className="topbar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-mark.svg" alt="" width={31} height={24} className="brand-mark" />
        <span className="topbar-title">{current || "Back Office"}</span>
        <button
          ref={toggle}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="sidebar"
          aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
          onClick={() => setOpen((value) => !value)}
        >
          <span
            className="btn-icon"
            style={{ ["--glyph" as string]: `url(/brand/ic/${open ? "x" : "list"}.svg)` }}
            aria-hidden
          />
        </button>
      </header>
      <aside
        id="sidebar"
        ref={drawer}
        className="sidebar"
        data-open={open || undefined}
        inert={mobile && !open}
        aria-label="เมนู"
      >
        {children}
      </aside>
      <div className="drawer-scrim" data-open={open || undefined} onClick={() => setOpen(false)} aria-hidden />
    </>
  );
}
