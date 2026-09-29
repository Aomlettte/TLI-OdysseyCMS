"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * A sidebar item. The current section gets the Odyssey sparkle, as the site's
 * navigation bar marks the page you are on.
 */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}>
      <span className="nav-spark" aria-hidden />
      {children}
    </Link>
  );
}
