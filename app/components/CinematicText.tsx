"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform, MotionValue } from "framer-motion";

interface CinematicTextProps {
  text: string;
  el?: React.ElementType;
  className?: string;
  style?: React.CSSProperties;
}

function CinematicWord({ word, index, progress }: { word: string; index: number; progress: MotionValue<number> }) {
  // Stagger start based on index
  const start = index * 0.03;
  const end = start + 0.4;
  
  // Opacity fade in
  const opacity = useTransform(progress, [start, end], [0, 1]);
  
  // Word slides up from below (masked by overflow-hidden on the parent span)
  const y = useTransform(progress, [start, end], ["100%", "0%"]);

  return (
    <span className="inline-flex overflow-hidden mr-[0.25em] last:mr-0 align-bottom leading-tight pb-1 -mb-1">
      <motion.span
        style={{ opacity, y, display: "inline-block", transformOrigin: "bottom left" }}
        className="will-change-transform"
      >
        {word}
      </motion.span>
    </span>
  );
}

export default function CinematicText({ text, el: Wrapper = "div", className, style }: CinematicTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  
  // Map scroll progress while the element is in view
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "center 50%"],
  });

  const words = text.split(" ");

  return (
    <Wrapper ref={ref} className={className} style={style}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-block">
        {words.map((word, i) => (
          <CinematicWord key={i} word={word} index={i} progress={scrollYProgress} />
        ))}
      </span>
    </Wrapper>
  );
}
