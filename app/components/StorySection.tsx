"use client";

import { motion, useScroll, useTransform, useSpring, MotionValue } from "framer-motion";
import { ReactNode } from "react";

interface StorySectionProps {
  children: ReactNode;
  align?: "left" | "right" | "center";
  startOffset: number; // 0 to 1
  endOffset: number;   // 0 to 1
  progress?: MotionValue<number>;
}

export default function StorySection({ children, align = "center", startOffset, endOffset, progress }: StorySectionProps) {
  const { scrollYProgress: defaultScroll } = useScroll();
  const sourceProgress = progress || defaultScroll;

  const fadeRange = (endOffset - startOffset) * 0.25; 
  const fadeInEnd = startOffset + fadeRange;
  const fadeOutStart = endOffset - fadeRange;

  // ── Scroll Animations (Hardware Accelerated Only) ──────────────────────────
  // Removed `filter: blur()` to eliminate GPU Paint Storms during scrolling.
  // Using only opacity and transform guarantees 60 FPS.
  const opacity = useTransform(
    sourceProgress,
    [startOffset, fadeInEnd, fadeOutStart, endOffset],
    [0, 1, 1, 0]
  );

  const y = useTransform(
    sourceProgress,
    [startOffset, fadeInEnd, fadeOutStart, endOffset],
    [50, 0, 0, -50]
  );

  const scale = useTransform(
    sourceProgress,
    [startOffset, fadeInEnd, fadeOutStart, endOffset],
    [0.95, 1, 1, 1.05]
  );

  // Mobile: ALWAYS center aligned. 
  // Tablet/Desktop (md:): Respect the requested align prop.
  let alignmentClasses = "items-center text-center justify-center px-6 md:px-12";
  if (align === "left") alignmentClasses = "items-center text-center md:items-start md:text-left justify-center px-6 md:pl-24";
  if (align === "right") alignmentClasses = "items-center text-center md:items-end md:text-right justify-center px-6 md:pr-24";

  return (
    <motion.div
      style={{ opacity, y, scale }}
      className={`fixed inset-0 pointer-events-none flex flex-col z-10 w-full max-w-7xl mx-auto h-[100dvh] ${alignmentClasses}`}
    >
      <div className="pointer-events-auto max-w-[90vw] md:max-w-xl">
        {children}
      </div>
    </motion.div>
  );
}
