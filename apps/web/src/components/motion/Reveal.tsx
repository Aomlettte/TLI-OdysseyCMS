"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Entrance animation: slide in from a side + fade, once, on page load.
 * Timing lives in REVEAL so every entrance on the site feels the same.
 * Distances are % of the element's own box (responsive) unless given in px.
 * Skipped for prefers-reduced-motion.
 */
export const REVEAL = {
  duration: 0.9,
  ease: [0.22, 1, 0.36, 1] as const, // ease-out-quint
  distance: { top: "-40px", bottom: "25%", left: "-30%" },
};

export type RevealFrom = keyof typeof REVEAL.distance;

export function Reveal({
  from,
  delay = 0,
  distance,
  className = "absolute inset-0",
  children,
}: {
  from: RevealFrom;
  delay?: number;
  /** Override travel, e.g. "-60px" or "40%". */
  distance?: string;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const d = distance ?? REVEAL.distance[from];
  const offset = from === "left" ? { x: d } : { y: d };

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, ...offset }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: REVEAL.duration, ease: REVEAL.ease, delay }}
    >
      {children}
    </motion.div>
  );
}
