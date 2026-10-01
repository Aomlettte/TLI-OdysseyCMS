"use client";

import { useEffect, useState } from "react";
import { PostDetail } from "@odyssey/contract";
import { detailToPostFull } from "@/lib/content/from-bff";
import type { PostFull } from "@/lib/content/types";
import { dictionary, toLocale, type Locale } from "@/i18n";
import { LocaleProvider, useLocale } from "@/i18n/LocaleProvider";
import { PostArticle } from "./PostArticle";

/**
 * The receiving end of the back office's preview (PreviewModal there).
 *
 * The frame says "ready"; the back office answers with the draft as a
 * `PostDetail` — the BFF's own contract, built by the same body mapping — and
 * this renders it with PostArticle. A message from any other origin, or one
 * that does not parse, is ignored. Links do nothing here: a preview that
 * navigates away is no longer a preview.
 */
export const PREVIEW_READY = "odyssey-preview-ready";
export const PREVIEW_POST = "odyssey-preview-post";

const NO_COVER = { src: "/images/preview-no-cover.svg", alt: "", width: 1058, height: 704 };

export function PostPreview({ adminOrigins }: { adminOrigins: string[] }) {
  const [post, setPost] = useState<PostFull | null>(null);
  const [broken, setBroken] = useState(false);
  // The back office's TH/EN toggle, not the site's cookie.
  const [locale, setLocale] = useState<Locale>(useLocale());

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!adminOrigins.includes(event.origin)) return;
      const data = event.data as { type?: string; post?: unknown; locale?: unknown } | null;
      if (data?.type !== PREVIEW_POST) return;
      const parsed = PostDetail.safeParse(data.post);
      if (!parsed.success) {
        console.error("preview: not a PostDetail", parsed.error.issues);
        setBroken(true);
        return;
      }
      const next = toLocale(data.locale);
      setBroken(false);
      setLocale(next);
      setPost(detailToPostFull(parsed.data, [], next, parsed.data.cover ? undefined : NO_COVER));
    };
    window.addEventListener("message", onMessage);
    // The draft goes only to an allowed origin; "ready" carries nothing.
    window.parent.postMessage({ type: PREVIEW_READY }, "*");

    const stayHere = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest("a[href]")) event.preventDefault();
    };
    document.addEventListener("click", stayHere, true);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", stayHere, true);
    };
  }, [adminOrigins]);

  if (broken) {
    return <p className="container-page type-body-m py-(--space-72) text-fg-subtle">{dictionary(locale).previewFailed}</p>;
  }
  if (!post) {
    return (
      <div className="container-page flex flex-col items-center gap-(--space-24) py-(--space-72)" aria-busy>
        <div className="ds-skeleton h-12 w-2/3" />
        <div className="ds-skeleton h-5 w-1/3" />
        <div className="ds-skeleton aspect-[1058/704] w-full max-w-[1058px]" />
      </div>
    );
  }
  return (
    <LocaleProvider locale={locale}>
      <PostArticle post={post} />
    </LocaleProvider>
  );
}
