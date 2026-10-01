"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * A Link that prefetches on intent — pointer over it, a touch, or keyboard
 * focus — instead of as soon as it is on screen.
 *
 * For the links present on every page (menu, logo, breadcrumb). The pages they
 * point at are prerendered, and Next prefetches a prerendered page in full,
 * images included: left to the default, every page would quietly download the
 * home hero and the Discover art while its own content loads. A hover still
 * gives the prefetch a head start of a few hundred milliseconds before the click.
 */
export function IntentLink({ href, onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const warm = () => {
    if (typeof href === "string" && href.startsWith("/")) router.prefetch(href);
  };
  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={(event) => {
        warm();
        onPointerEnter?.(event);
      }}
      onTouchStart={(event) => {
        warm();
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        warm();
        onFocus?.(event);
      }}
      {...props}
    />
  );
}
