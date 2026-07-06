"use client";

import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { useState } from "react";

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const [isVisible, setIsVisible] = useState(true);

  // Auto-hide when scroll reaches 98% (the end of the experience)
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (latest > 0.98) setIsVisible(false);
    else setIsVisible(true);
  });

  // Premium glow and gradient styling
  return (
    <motion.div
      style={{
        scaleX: scrollYProgress,
        transformOrigin: "0%",
        opacity: isVisible ? 1 : 0,
        transition: "opacity 0.6s cubic-bezier(0.33, 1, 0.68, 1)",
      }}
      className="fixed top-0 left-0 right-0 h-[2px] z-[100] pointer-events-none"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-sonyBlue to-sonyCyan shadow-[0_0_8px_rgba(0,214,255,0.8)]" />
    </motion.div>
  );
}
