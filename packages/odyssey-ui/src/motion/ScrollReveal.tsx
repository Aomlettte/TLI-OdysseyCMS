"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { REVEAL } from "./Reveal";

/**
 * Scroll entrances: things rise into place the first time they scroll into
 * view, with the same timing as the page-load Reveal.
 *   ScrollReveal          one block (a section's content, a heading, a CTA)
 *   Stagger + StaggerItem a list whose items come in one after another
 * Skipped for prefers-reduced-motion by a CSS rule on [data-scroll-reveal]
 * (globals.css), not by useReducedMotion: the server cannot know the setting,
 * so the first paint is always the hidden state and only CSS can undo it.
 */
const RISE = 32;
const VIEWPORT = { once: true, amount: 0.15 } as const;

const item: Variants = {
  hidden: { opacity: 0, y: RISE },
  shown: { opacity: 1, y: 0, transition: { duration: REVEAL.duration, ease: REVEAL.ease } },
};

export function ScrollReveal({
  delay = 0,
  className,
  children,
}: {
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      data-scroll-reveal
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={VIEWPORT}
      // A variant's own transition wins over the prop, so the delay goes in it.
      variants={{
        hidden: item.hidden,
        shown: { opacity: 1, y: 0, transition: { duration: REVEAL.duration, ease: REVEAL.ease, delay } },
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * The list itself does not move; it starts its StaggerItems, `step` seconds
 * apart, once it scrolls into view. Items may sit anywhere below it.
 */
export function Stagger({
  as = "div",
  step = 0.12,
  delay = 0,
  className,
  children,
}: {
  as?: "div" | "ul";
  step?: number;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const Tag = as === "ul" ? motion.ul : motion.div;
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={VIEWPORT}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: step, delayChildren: delay } } }}
    >
      {children}
    </Tag>
  );
}

export function StaggerItem({
  as = "div",
  className,
  children,
}: {
  as?: "div" | "li";
  className?: string;
  children: ReactNode;
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag data-scroll-reveal className={className} variants={item}>
      {children}
    </Tag>
  );
}
