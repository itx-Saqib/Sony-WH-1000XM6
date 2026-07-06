"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";

/**
 * SmoothScroller — Wraps the page with Lenis physics-based smooth scroll.
 *
 * CRITICAL ARCHITECTURE NOTE:
 * Lenis MUST be driven by `requestAnimationFrame`. Previously we had a free-running
 * RAF loop. The fix here is to use a single shared RAF via the `raf` method, which
 * lets Lenis synchronize with the browser's compositing schedule.
 *
 * Physics tuning (Apple / Awwwards quality):
 * - lerp: 0.06  → heavy, weighty inertia. Not floaty (0.03), not mechanical (0.12).
 * - wheelMultiplier: 0.9 → slightly heavier wheel resistance for a premium feel.
 * - touchMultiplier: 2.0 → responsive on trackpad / touchscreen.
 * - syncTouch: true → critical for silky trackpad momentum on macOS.
 */
export default function SmoothScroller({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.06,
      wheelMultiplier: 0.9,
      touchMultiplier: 2.0,
      syncTouch: true,
      infinite: false,
      // Prevent Lenis from fighting with reduced-motion preference
      ...(window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? { lerp: 1 }
        : {}),
    });

    lenisRef.current = lenis;
    // Expose globally so Navbar and other components can call lenis.scrollTo()
    // without needing to fight Lenis with a separate window.scrollTo() loop.
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;

    // Single RAF loop — owned by Lenis, no competing loops
    function raf(time: number) {
      lenis.raf(time);
      rafIdRef.current = requestAnimationFrame(raf);
    }

    rafIdRef.current = requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
      lenisRef.current = null;
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);

  return <>{children}</>;
}
