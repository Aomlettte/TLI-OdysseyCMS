"use client";

import { useState } from "react";

/**
 * Figma 170:9315 "Content detail share" — the rail beside the article.
 *
 * It sits in the right margin on desktop and becomes a row under the title on
 * narrow screens, where there is no margin to sit in. The view count comes from
 * `post_stat`, which the backend writes; it is never an editor field.
 */

const NETWORKS = [
  { icon: "/icons/detail-share-x.svg", label: "X", href: (u: string, t: string) => `https://x.com/intent/tweet?url=${u}&text=${t}` },
  { icon: "/icons/detail-share-facebook.svg", label: "Facebook", href: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  { icon: "/icons/detail-share-linkedin.svg", label: "LinkedIn", href: (u: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  { icon: "/icons/detail-share-line.svg", label: "LINE", href: (u: string, t: string) => `https://social-plugins.line.me/lineit/share?url=${u}&text=${t}` },
];

export function ShareRail({ title, viewCount }: { title: string; viewCount: number }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard access can be refused; the address bar still has the URL.
    }
  }

  // Built in the browser so it is the address the reader actually has, rather
  // than one the server guessed from a header.
  const share = (make: (url: string, text: string) => string) => () => {
    const url = encodeURIComponent(window.location.href);
    window.open(make(url, encodeURIComponent(title)), "_blank", "noopener,width=640,height=560");
  };

  return (
    <aside className="flex flex-row items-center justify-center gap-(--space-24) bg-surface px-(--space-12) py-(--space-24) lg:flex-col lg:gap-(--space-32)">
      <div className="flex flex-row items-center justify-center gap-(--space-16) lg:flex-col lg:gap-(--space-24)">
        <p className="type-heading-s text-fg">Share</p>
        {NETWORKS.map((network) => (
          <button
            key={network.label}
            type="button"
            onClick={share(network.href)}
            title={`แชร์ไปที่ ${network.label}`}
            aria-label={`แชร์ไปที่ ${network.label}`}
            className="size-[24px] shrink-0 overflow-clip transition-opacity hover:opacity-60"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={network.icon} alt="" className="size-full" />
          </button>
        ))}
        <button
          type="button"
          onClick={copyLink}
          title={copied ? "คัดลอกแล้ว" : "คัดลอกลิงก์"}
          aria-label="คัดลอกลิงก์"
          className="size-[24px] shrink-0 overflow-clip transition-opacity hover:opacity-60"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/detail-link-simple.svg" alt="" className="size-full" />
        </button>
        {copied && <span className="type-body-xs text-accent">คัดลอกแล้ว</span>}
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
