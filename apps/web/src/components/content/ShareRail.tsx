"use client";

import { useState } from "react";
import { useT } from "@/i18n/LocaleProvider";

/**
 * Figma 170:9315 "Content detail share" — the rail beside the article.
 *
 * It sits in the right margin on desktop and becomes a row under the title on
 * narrow screens, where there is no margin to sit in. The view count comes from
 * `post_stat`, which the backend writes; it is never an editor field.
 *
 * The first network is Instagram (the Figma glyph is the IG camera). Instagram
 * has no web share URL, so on a phone it opens the system share sheet — where
 * Instagram is one of the choices — and elsewhere it copies the link and opens
 * Instagram for the reader to paste it.
 */

const NETWORKS = [
  {
    icon: "/icons/detail-share-facebook.svg",
    label: "Facebook",
    href: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  },
  {
    icon: "/icons/detail-share-linkedin.svg",
    label: "LinkedIn",
    href: (u: string) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  },
  {
    icon: "/icons/detail-share-line.svg",
    label: "LINE",
    href: (u: string, t: string) =>
      `https://social-plugins.line.me/lineit/share?url=${u}&text=${t}`,
  },
];

export function ShareRail({
  title,
  viewCount,
}: {
  title: string;
  viewCount: number;
}) {
  const t = useT();
  const [copied, setCopied] = useState<string | null>(null);

  async function copyLink(note = t.copied) {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(note);
      setTimeout(() => setCopied(null), 2400);
      return true;
    } catch {
      // Clipboard access can be refused; the address bar still has the URL.
      return false;
    }
  }

  async function shareInstagram() {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
      } catch {
        // Dismissing the sheet is not an error worth showing.
      }
      return;
    }
    // Start the copy while this page still has focus, then open Instagram in
    // the same click, before a popup blocker stops counting it as one.
    const copying = copyLink(t.copiedForInstagram);
    window.open("https://www.instagram.com/", "_blank", "noopener");
    await copying;
  }

  // Built in the browser so it is the address the reader actually has, rather
  // than one the server guessed from a header.
  const share = (make: (url: string, text: string) => string) => () => {
    const url = encodeURIComponent(window.location.href);
    window.open(
      make(url, encodeURIComponent(title)),
      "_blank",
      "noopener,width=640,height=560",
    );
  };

  return (
    <aside className="flex flex-row items-center justify-center gap-(--space-24) bg-surface px-(--space-12) py-(--space-24) lg:flex-col lg:gap-(--space-32)">
      <div className="flex flex-row items-center justify-center gap-(--space-16) lg:flex-col lg:gap-(--space-24)">
        <p className="type-heading-s text-fg">Share</p>
        <button
          type="button"
          onClick={shareInstagram}
          title={t.shareTo("Instagram")}
          aria-label={t.shareTo("Instagram")}
          className="size-[24px] shrink-0 overflow-clip transition-opacity hover:opacity-60"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/detail-share-instagram.svg"
            alt=""
            className="size-full"
          />
        </button>
        {NETWORKS.map((network) => (
          <button
            key={network.label}
            type="button"
            onClick={share(network.href)}
            title={t.shareTo(network.label)}
            aria-label={t.shareTo(network.label)}
            className="size-[24px] shrink-0 overflow-clip transition-opacity hover:opacity-60"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={network.icon} alt="" className="size-full" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => void copyLink()}
          title={copied ? t.copied : t.copyLink}
          aria-label={t.copyLink}
          className="size-[24px] shrink-0 overflow-clip transition-opacity hover:opacity-60"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/detail-link-simple.svg"
            alt=""
            className="size-full"
          />
        </button>
        {copied && (
          <span role="status" className="type-body-xs text-accent">
            {copied}
          </span>
        )}
      </div>

      <div className="h-[48.898px] w-px bg-[#bec9cf] lg:h-px lg:w-[48.898px]" />

      <div className="flex flex-row items-center gap-(--space-4) lg:flex-col">
        <div className="size-[24px] shrink-0 overflow-clip">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/detail-eye.svg" alt="" className="size-full" />
        </div>
        <p className="type-label-s text-center text-fg-subtle">
          {viewCount.toLocaleString("en-US")}
          <span className="lg:block"> Views</span>
        </p>
      </div>
    </aside>
  );
}
