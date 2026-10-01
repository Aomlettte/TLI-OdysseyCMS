"use client";

import type { ReactNode } from "react";
import { useT } from "@/i18n/LocaleProvider";

/** The loading.tsx skeletons' live region, named in the page's language. */
export function LoadingStatus({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-label={useT().loading} className="skeleton-delayed">
      {children}
    </div>
  );
}
