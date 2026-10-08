"use client";

import { useEffect } from "react";

/**
 * Scroll reveal for the whole site, in CSS (globals.css, "Scroll reveal").
 *
 *   data-reveal          the element rises into place when it scrolls in
 *   data-reveal-group    each child does, one after another
 *
 * Items that come into view together are revealed left to right, a row at a
 * time (sorted by their position, STEP apart), which is how a grid reads.
 * Items appended later — the next page of an infinite list, a new route — are
 * picked up by the MutationObserver.
 *
 * html.reveal-ready (which hides what has not been revealed yet) is set by
 * REVEAL_BOOT (./reveal-boot.ts) in <head>, before the first paint, so nothing on screen flashes
 * from shown to hidden. If this component has not started within 4s — the
 * scripts failed — the boot script takes the class off again: content is never
 * left invisible. Reduced motion: the class is never set.
 */

const STEP_MS = 90;
const MAX_STEPS = 6;

export function RevealObserver() {
  useEffect(() => {
    if (!document.documentElement.classList.contains("reveal-ready")) return;
    (window as Window & { __reveal?: boolean }).__reveal = true;

    const io = new IntersectionObserver(
      (entries) => {
        const arriving = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
          .sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            // Same row (tops within 24px): left to right; otherwise top to bottom.
            return Math.abs(ra.top - rb.top) < 24 ? ra.left - rb.left : ra.top - rb.top;
          });
        arriving.forEach((element, index) => {
          element.style.setProperty("--reveal-delay", `${Math.min(index, MAX_STEPS) * STEP_MS}ms`);
          element.dataset["shown"] = "";
          io.unobserve(element);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    const watched = new WeakSet<Element>();
    const scan = () => {
      const items = document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group] > *");
      items.forEach((element) => {
        if (watched.has(element) || "shown" in element.dataset || !hydrated(element)) return;
        watched.add(element);
        io.observe(element);
      });
    };

    // A part of the page still hydrating must not find attributes React did
    // not render, so only hydrated elements are touched, and the page is
    // rescanned while late (streamed) parts hydrate — hydration mutates nothing
    // the MutationObserver could see.
    scan();
    const started = Date.now();
    const timer = setInterval(() => {
      scan();
      if (Date.now() - started > 5000) clearInterval(timer);
    }, 300);
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearInterval(timer);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}

/** React tags each DOM node it has hydrated with an internal `__reactFiber…` key. */
function hydrated(element: Element): boolean {
  return Object.keys(element).some((key) => key.startsWith("__reactFiber"));
}
