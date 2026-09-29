"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Scroll parallax.
 *
 *   <ParallaxScene as="section">          one scroll timeline (scene top hits viewport top → scene leaves)
 *     <ParallaxLayer depth={0.3}>…</ParallaxLayer>
 *   </ParallaxScene>
 *
 * depth = extra travel as a fraction of the distance scrolled.
 *   0     scrolls with the page
 *   +0.3  moves 30% slower than the page (lags → feels far away)
 *   -0.15 moves 15% faster than the page (leads → feels close)
 * All layers share one progress value + the scene height, so small (text) and
 * large (artwork) layers use the same scale. Disabled for prefers-reduced-motion.
 */

type Scene = { progress: MotionValue<number>; height: MotionValue<number> };
const SceneContext = createContext<Scene | null>(null);

export function ParallaxScene({
  as: Tag = "div",
  className,
  style,
  children,
  ...rest
}: {
  as?: "div" | "section";
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
} & Record<`aria-${string}`, string>) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const height = useMotionValue(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => height.set(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, [height]);

  return (
    <SceneContext.Provider value={{ progress: scrollYProgress, height }}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Tag ref={ref as any} className={className} style={style} {...rest}>
        {children}
      </Tag>
    </SceneContext.Provider>
  );
}

export function ParallaxLayer({
  depth,
  scale,
  className = "absolute inset-0",
  children,
}: {
  depth: number;
  /** End scale at full scroll, e.g. 1.08. */
  scale?: number;
  className?: string;
  children: ReactNode;
}) {
  const scene = useContext(SceneContext);
  if (!scene) throw new Error("ParallaxLayer must be inside ParallaxScene");
  const reduce = useReducedMotion();

  const y = useTransform([scene.progress, scene.height], ([p, h]: number[]) => (reduce ? 0 : p * h * depth));
  const s = useTransform(scene.progress, (p) => (reduce ? 1 : 1 + p * ((scale ?? 1) - 1)));

  return (
    <motion.div className={className} style={{ y, scale: s, willChange: "transform" }}>
      {children}
    </motion.div>
  );
}
