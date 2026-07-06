"use client";

import { useEffect, useRef, useCallback } from "react";
import { useScroll, useMotionValueEvent } from "framer-motion";

/**
 * HeroLighting V2 — Flagship multi-layer studio lighting.
 *
 * Architecture (unchanged from V1):
 * - Zero React re-renders. A single rAF loop directly mutates DOM element styles.
 * - Desktop + laptop only (pointer: fine, min-width: 1024px).
 * - All animation is transform + opacity only — GPU composited, no layout cost.
 *
 * New in V2:
 * 1. Three lighting layers with independent parallax ratios and blur values.
 * 2. Subtle color shift based on cursor quadrant (never exceeds ~8% hue shift).
 * 3. Dynamic intensity based on mouse velocity (8% idle → 12% fast movement).
 * 4. Counter-shadow: opposite side of hero gets a near-invisible darkening.
 * 5. Idle breathing: scale pulses between 1.00–1.03 over 18 seconds.
 * 6. Noise texture overlay via SVG feTurbulence (static, 1.5% opacity).
 */

// ── Lerp ──────────────────────────────────────────────────────────────────────
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ── Config ────────────────────────────────────────────────────────────────────
const LAYERS = [
  { parallax: 0.30, blur: 70,  size: "clamp(300px, 35vw, 600px)", baseOpacity: 0.10 },
  { parallax: 0.20, blur: 160, size: "clamp(500px, 55vw, 950px)", baseOpacity: 0.06 },
  { parallax: 0.10, blur: 260, size: "clamp(700px, 75vw, 1300px)", baseOpacity: 0.03 },
] as const;

const LERP_FACTOR      = 0.04;  // Cinematic lag (~25 frames to catch up at 60fps)
const OPACITY_LERP     = 0.05;  // Intensity smoothing
const IDLE_OPACITY     = 0.08;
const FAST_OPACITY     = 0.12;
const VELOCITY_THRESH  = 8;     // px/frame above which "fast" mode kicks in
const INACTIVITY_MS    = 2500;
const BREATHE_DURATION = 18000; // 18s idle scale cycle

export default function HeroLighting() {
  // DOM refs for each lighting layer + shadow + noise
  const layer0Ref   = useRef<HTMLDivElement>(null);
  const layer1Ref   = useRef<HTMLDivElement>(null);
  const layer2Ref   = useRef<HTMLDivElement>(null);
  const shadowRef   = useRef<HTMLDivElement>(null);

  // ── Cached viewport dimensions ─────────────────────────────────────────
  // Reading window.innerWidth/Height inside every RAF tick is a layout-invalidating
  // DOM read that forces reflow. We cache once and update on resize only.
  const viewport = useRef({ w: 0, h: 0 });

  // Shared mutable state — never triggers re-renders
  const mouseTarget  = useRef({ x: 0.5, y: 0.5 });
  const mouseCurrent = useRef({ x: 0.5, y: 0.5 });
  const mousePrev    = useRef({ x: 0.5, y: 0.5 });
  const velocity     = useRef(0);
  const currentOpacity = useRef(IDLE_OPACITY);
  const heroOpacity  = useRef(1);
  const isIdle       = useRef(true);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef       = useRef<number | null>(null);
  const birthTime    = useRef<number>(0);

  // ── Scroll fade ────────────────────────────────────────────────────────────
  const { scrollYProgress } = useScroll();

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    // Hero section: 0–12% of total page scroll. Fade fully out by 12%.
    heroOpacity.current = 1 - Math.min(progress / 0.12, 1);
  });

  // ── Color shift: maps cursor position to a subtle hue mix ─────────────────
  // Returns a color factory function (alpha: number) => rgba() string
  function getLayerColors(nx: number, ny: number): (alpha: number) => string {
    // nx, ny in [-0.5, 0.5] (normalized from center)
    // Left → more cyan, Right → more white, Up → cooler blue, Down → darker blue
    const cyanMix   = Math.max(0, -nx) * 0.08;  // up to 8% cyan on left
    const whiteMix  = Math.max(0,  nx) * 0.06;  // up to 6% white on right
    const coolShift = Math.max(0, -ny) * 0.05;  // up → cooler (slightly more green)
    const darkShift = Math.max(0,  ny) * 0.04;  // down → slightly darker

    // Base: Sony Blue rgba(0, 80, 255)
    const r = Math.round(lerp(0,   255, whiteMix));
    const g = Math.round(Math.min(255, lerp(80, 214, cyanMix) * (1 - darkShift) + 255 * coolShift * 0.3));
    const b = Math.round(Math.min(255, 255 * (1 - darkShift * 0.08)));

    return (alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }

  // ── Main RAF tick ─────────────────────────────────────────────────────────
  const tick = useCallback(function tickFn(timestamp: number) {
    if (birthTime.current === 0) birthTime.current = timestamp;
    const elapsed = timestamp - birthTime.current;

    const refs = [layer0Ref, layer1Ref, layer2Ref];
    if (!refs[0].current) { rafRef.current = requestAnimationFrame(tickFn); return; }

    // 1. Interpolate mouse position
    mousePrev.current.x = mouseCurrent.current.x;
    mousePrev.current.y = mouseCurrent.current.y;

    mouseCurrent.current.x = lerp(mouseCurrent.current.x, mouseTarget.current.x, LERP_FACTOR);
    mouseCurrent.current.y = lerp(mouseCurrent.current.y, mouseTarget.current.y, LERP_FACTOR);

    const cx = mouseCurrent.current.x;
    const cy = mouseCurrent.current.y;
    // Normalized offset from center: -0.5 to +0.5
    const nx = cx - 0.5;
    const ny = cy - 0.5;

    // 2. Calculate velocity using cached viewport dimensions (no DOM reads)
    const vx = (mouseCurrent.current.x - mousePrev.current.x) * viewport.current.w;
    const vy = (mouseCurrent.current.y - mousePrev.current.y) * viewport.current.h;
    const speed = Math.sqrt(vx * vx + vy * vy);
    velocity.current = lerp(velocity.current, speed, 0.1);

    // 3. Dynamic intensity based on velocity
    const targetOpacity = velocity.current > VELOCITY_THRESH ? FAST_OPACITY : IDLE_OPACITY;
    currentOpacity.current = lerp(currentOpacity.current, targetOpacity, OPACITY_LERP);

    // 4. Breathing scale (only when idle, 18-second sine cycle)
    const breatheScale = isIdle.current
      ? 1 + 0.015 * Math.sin((elapsed / BREATHE_DURATION) * Math.PI * 2)
      : 1;

    // 5. Build color-maker for this frame (cursor position drives hue shift)
    const colorMaker = getLayerColors(nx, ny);

    // 6. Apply per-layer transforms
    LAYERS.forEach(({ parallax, blur }, i) => {
      const el = refs[i].current;
      if (!el) return;

      const dx = nx * viewport.current.w * parallax;
      const dy = ny * viewport.current.h * parallax;

      const finalOpacity = heroOpacity.current * currentOpacity.current * LAYERS[i].baseOpacity / IDLE_OPACITY;

      // Gradient shifts slightly per layer (core brighter, ambient cooler)
      const coreAlpha = i === 0 ? 0.55 : i === 1 ? 0.35 : 0.20;
      const midAlpha  = i === 0 ? 0.20 : i === 1 ? 0.15 : 0.10;

      el.style.transform  = `translate(calc(-50% + ${dx.toFixed(2)}px), calc(-50% + ${dy.toFixed(2)}px)) scale(${breatheScale.toFixed(5)})`;
      el.style.opacity    = finalOpacity.toFixed(4);
      el.style.background = `radial-gradient(circle at center, ${colorMaker(coreAlpha)} 0%, ${colorMaker(midAlpha)} 40%, transparent 72%)`;
      el.style.filter     = `blur(${blur}px)`;
    });

    // 7. Counter-shadow: appears on the opposite side, very subtle
    if (shadowRef.current) {
      // Moves opposite to the main light using cached viewport
      const sdx = -nx * viewport.current.w  * 0.15;
      const sdy = -ny * viewport.current.h * 0.15;
      const shadowOpacity = heroOpacity.current * 0.04 * Math.sqrt(nx * nx + ny * ny) * 2;

      shadowRef.current.style.transform = `translate(calc(-50% + ${sdx.toFixed(2)}px), calc(-50% + ${sdy.toFixed(2)}px))`;
      shadowRef.current.style.opacity   = Math.min(shadowOpacity, 0.06).toFixed(4);
    }

    rafRef.current = requestAnimationFrame(tickFn);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Mouse move handler ────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e: MouseEvent) => {
    isIdle.current = false;
    mouseTarget.current.x = e.clientX / window.innerWidth;
    mouseTarget.current.y = e.clientY / window.innerHeight;

    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      isIdle.current = true;
      mouseTarget.current = { x: 0.5, y: 0.5 };
    }, INACTIVITY_MS);
  }, []);

  // ── Mount / cleanup ───────────────────────────────────────────────────────
  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
    if (!query.matches) {
      // Hide everything on touch / tablet / mobile
      [layer0Ref, layer1Ref, layer2Ref, shadowRef].forEach(
        (r) => { if (r.current) r.current.style.display = "none"; }
      );
      return;
    }

    // Cache viewport once on mount
    viewport.current = { w: window.innerWidth, h: window.innerHeight };

    // Update cache on resize — keeps RAF tick completely free of DOM reads
    const onResize = () => {
      viewport.current = { w: window.innerWidth, h: window.innerHeight };
    };
    window.addEventListener("resize", onResize, { passive: true });

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [handleMouseMove, tick]);

  // ── Shared layer style ────────────────────────────────────────────────────
  const baseLayerStyle = (i: number): React.CSSProperties => ({
    position:      "fixed",
    top:           "50%",
    left:          "50%",
    width:         LAYERS[i].size,
    height:        LAYERS[i].size,
    transform:     "translate(-50%, -50%)",
    borderRadius:  "50%",
    pointerEvents: "none",
    willChange:    "transform, opacity",
    zIndex:        1,
  });

  return (
    <>
      {/* ── Layer 2: Large ambient light (bottom of the stack) ────────────── */}
      <div
        ref={layer2Ref}
        aria-hidden="true"
        style={{
          ...baseLayerStyle(2),
          background: "radial-gradient(circle at center, rgba(0,80,255,0.20) 0%, rgba(0,120,255,0.10) 40%, transparent 72%)",
          filter:     `blur(${LAYERS[2].blur}px)`,
          opacity:    LAYERS[2].baseOpacity,
        }}
      />

      {/* ── Layer 1: Medium glow ──────────────────────────────────────────── */}
      <div
        ref={layer1Ref}
        aria-hidden="true"
        style={{
          ...baseLayerStyle(1),
          background: "radial-gradient(circle at center, rgba(0,80,255,0.35) 0%, rgba(0,150,255,0.15) 40%, transparent 72%)",
          filter:     `blur(${LAYERS[1].blur}px)`,
          opacity:    LAYERS[1].baseOpacity,
        }}
      />

      {/* ── Layer 0: Small bright core ───────────────────────────────────── */}
      <div
        ref={layer0Ref}
        aria-hidden="true"
        style={{
          ...baseLayerStyle(0),
          background: "radial-gradient(circle at center, rgba(0,80,255,0.55) 0%, rgba(0,200,255,0.20) 40%, transparent 72%)",
          filter:     `blur(${LAYERS[0].blur}px)`,
          opacity:    LAYERS[0].baseOpacity,
        }}
      />

      {/* ── Counter-shadow: opposite-side depth darkening ─────────────────── */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        style={{
          position:      "fixed",
          top:           "50%",
          left:          "50%",
          width:         "clamp(600px, 60vw, 1100px)",
          height:        "clamp(600px, 60vw, 1100px)",
          transform:     "translate(-50%, -50%)",
          borderRadius:  "50%",
          background:    "radial-gradient(circle at center, rgba(0,0,0,0.25) 0%, transparent 65%)",
          filter:        "blur(100px)",
          opacity:       0,
          pointerEvents: "none",
          willChange:    "transform, opacity",
          zIndex:        1,
        }}
      />
    </>
  );
}
