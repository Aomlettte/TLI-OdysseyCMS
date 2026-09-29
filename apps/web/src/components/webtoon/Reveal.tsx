"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/**
 * Slides its content up into place the first time it scrolls into view
 * (`boo-reveal` in globals.css), `delay` ms after that. Until then it is
 * transparent — except for anyone who asks for reduced motion, who sees it
 * straight away.
 */
export function Reveal({
  as = "div",
  delay = 0,
  className = "",
  children,
}: {
  as?: "div" | "h2" | "p" | "li";
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const Tag = as;
  return (
    <Tag
      // One ref type for four tags: all of them are plain HTMLElements here.
      ref={ref as RefObject<never>}
      className={`${className} ${
        shown
          ? "animate-[boo-reveal_700ms_cubic-bezier(.22,1,.36,1)_both] motion-reduce:animate-none"
          : "opacity-0 motion-reduce:opacity-100"
      }`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
