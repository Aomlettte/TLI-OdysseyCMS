"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Locale, PostDetail } from "@odyssey/contract";
import { previewPostAction } from "@/server/actions";
import type { PostInput } from "@/server/types";
import { Alert } from "./Alert";

/**
 * "ดูตัวอย่าง": the post as the site will show it, unsaved edits included.
 *
 * The site's /preview page sits in a frame and renders whatever `PostDetail`
 * it is sent with the detail page's own component, header and footer around
 * it. This side builds that `PostDetail` on the server (previewPostAction) and
 * posts it once the frame says it is ready — to the site's origin only.
 *
 * Desktop draws the page 1440px wide and scales it to fit, so it looks like a
 * real screen rather than a squeezed one; mobile is a 390px phone.
 */
const READY = "odyssey-preview-ready";
const POST = "odyssey-preview-post";
const DESKTOP_WIDTH = 1440;

type Device = "desktop" | "mobile";

export function PreviewModal({
  value,
  webBaseUrl,
  onClose,
}: {
  value: PostInput;
  webBaseUrl: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [locale, setLocale] = useState<Locale>("th");
  const [post, setPost] = useState<PostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const siteOrigin = new URL(webBaseUrl).origin;

  useEffect(() => dialog.current?.showModal(), []);

  useEffect(() => {
    let live = true;
    setError(null);
    previewPostAction(value, locale).then((result) => {
      if (!live) return;
      if (result.ok) setPost(result.post);
      else setError(result.error);
    });
    return () => {
      live = false;
    };
  }, [value, locale]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== siteOrigin || event.source !== frame.current?.contentWindow) return;
      if ((event.data as { type?: string } | null)?.type === READY) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [siteOrigin]);

  useEffect(() => {
    // The language goes too: the site's own words around the draft follow it.
    if (ready && post) frame.current?.contentWindow?.postMessage({ type: POST, post, locale }, siteOrigin);
  }, [ready, post, locale, siteOrigin]);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A new device is a new page load; wait for the frame to say ready again.
  const switchDevice = (next: Device) => {
    if (next === device) return;
    setReady(false);
    setDevice(next);
  };

  const scale = device === "desktop" && stageSize.width ? Math.min(1, stageSize.width / DESKTOP_WIDTH) : 1;

  return (
    <dialog
      ref={dialog}
      className="preview-modal"
      aria-labelledby="preview-title"
      onClose={onClose}
    >
      <header className="preview-bar">
        <div className="preview-bar-title">
          <h2 id="preview-title">ดูตัวอย่าง</h2>
          <span className="muted">หน้าตาเหมือนหน้าเว็บจริง · ยังไม่บันทึกก็ดูได้ · ลิงก์ในตัวอย่างกดไม่ได้</span>
        </div>
        <div className="tabs" role="group" aria-label="ขนาดจอ">
          {(
            [
              ["desktop", "คอมพิวเตอร์"],
              ["mobile", "มือถือ"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={device === key ? "on" : undefined}
              aria-pressed={device === key}
              onClick={() => switchDevice(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="tabs" role="group" aria-label="ภาษา">
          {(
            [
              ["th", "ไทย"],
              ["en", "English"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={locale === key ? "on" : undefined}
              aria-pressed={locale === key}
              onClick={() => setLocale(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="alert-close preview-close" aria-label="ปิด" onClick={() => dialog.current?.close()}>
          <span aria-hidden />
        </button>
      </header>

      {error && (
        <div className="preview-error">
          <Alert type="error" title="แสดงตัวอย่างไม่ได้">
            {error}
          </Alert>
        </div>
      )}

      <div ref={stage} className="preview-stage" data-device={device}>
        {device === "desktop" ? (
          <div
            className="preview-screen"
            style={{
              width: DESKTOP_WIDTH,
              height: stageSize.height / scale || "100%",
              transform: `scale(${scale})`,
            }}
          >
            <iframe ref={frame} key="desktop" src={`${webBaseUrl}/preview`} title="ตัวอย่างบนคอมพิวเตอร์" />
          </div>
        ) : (
          <div className="preview-phone">
            <iframe ref={frame} key="mobile" src={`${webBaseUrl}/preview`} title="ตัวอย่างบนมือถือ" />
          </div>
        )}
        {!(ready && post) && !error && (
          <div className="preview-loading" role="status">
            <span className="loading-dots" aria-hidden><i /><i /><i /><i /></span>
            กำลังเตรียมตัวอย่าง…
          </div>
        )}
      </div>
    </dialog>
  );
}
