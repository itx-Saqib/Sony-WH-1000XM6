"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, useScroll, useTransform, AnimatePresence, useMotionValueEvent } from "framer-motion";
import Lenis from "lenis";

// ── Navigation Map ────────────────────────────────────────────────────────────
// Four clean destinations. Features groups all story sections (Engineering,
// Noise Cancelling, Sound Quality, Design) under one logical destination.
const NAV_LINKS = [
  { label: "Home",           id: "home",           vh: 0 },
  { label: "Features",       id: "features",       vh: 37.5 },
  { label: "Specifications", id: "specifications", vh: 360 },
] as const;

// ── NavLink ───────────────────────────────────────────────────────────────────
function NavLink({
  label,
  isActive,
  onClick,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className="relative group flex flex-col items-center gap-0.5 text-sm font-medium tracking-widest uppercase cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan rounded-sm"
    >
      <span
        className="transition-colors duration-300 group-hover:text-white"
        style={{
          color: isActive ? "white" : "rgba(255,255,255,0.45)",
          letterSpacing: "0.12em",
          transitionTimingFunction: "cubic-bezier(0.33, 1, 0.68, 1)",
        }}
      >
        {label}
      </span>
      {/* Animated underline */}
      <span className="relative block w-full h-[1.5px] overflow-hidden rounded-full mt-0.5">
        {/* Hover layer */}
        <motion.span
          className="absolute inset-0 origin-center rounded-full"
          style={{ background: "rgba(255,255,255,0.25)" }}
          initial="inactive"
          animate={isActive ? "active" : "inactive"}
          whileHover={isActive ? "active" : "hover"}
          variants={{
            inactive: { scaleX: 0, opacity: 0 },
            hover:    { scaleX: 1, opacity: 1 },
            active:   { scaleX: 1, opacity: 0 }
          }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
        {/* Active layer */}
        <motion.span
          className="absolute inset-0 origin-center rounded-full"
          style={{ background: "linear-gradient(90deg, #0050FF 0%, #00D6FF 100%)" }}
          initial="inactive"
          animate={isActive ? "active" : "inactive"}
          variants={{
            inactive: { scaleX: 0, opacity: 0 },
            active:   { scaleX: 1, opacity: 1 }
          }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </span>
    </button>
  );
}

// ── MobileNavLink ─────────────────────────────────────────────────────────────
function MobileNavLink({
  label,
  isActive,
  onClick,
  index,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  index: number;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1], delay: index * 0.05 }}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className="flex items-center gap-3 text-2xl font-medium tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan rounded-sm"
    >
      <motion.span
        className="block w-1.5 h-1.5 rounded-full bg-gradient-to-r from-sonyBlue to-sonyCyan"
        animate={{ opacity: isActive ? 1 : 0, scale: isActive ? 1 : 0 }}
        transition={{ duration: 0.25 }}
      />
      <span
        style={{ color: isActive ? "white" : "rgba(255,255,255,0.65)" }}
        className="transition-colors duration-300"
      >
        {label}
      </span>
    </motion.button>
  );
}

// ── Navbar ─────────────────────────────────────────────────────────────────────
export default function Navbar() {
  const { scrollY } = useScroll();
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("home");

  // ── Navbar scroll effects ─────────────────────────────────────────────────
  const backgroundColor = useTransform(
    scrollY,
    [0, 80],
    ["rgba(5, 5, 5, 0)", "rgba(5, 5, 5, 0.45)"]
  );
  const backdropBlur = useTransform(scrollY, [0, 80], ["blur(0px)", "blur(28px)"]);
  const borderBottom = useTransform(
    scrollY,
    [0, 80],
    ["1px solid rgba(255,255,255,0)", "1px solid rgba(255,255,255,0.06)"]
  );
  const paddingY = useTransform(scrollY, [0, 80], ["1.5rem", "1rem"]);

  // ── Active link detection via scroll position ─────────────────────────────
  useMotionValueEvent(scrollY, "change", (latestPixels) => {
    const vhInPixels = window.innerHeight / 100;
    const currentVh = latestPixels / vhInPixels;

    const sorted = [...NAV_LINKS].reverse();
    const active = sorted.find((l) => currentVh >= l.vh - 5);
    if (active) setActiveId(active.id);
  });

  // ── Lock body scroll when mobile menu is open ─────────────────────────────
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // ── Scroll to section via Lenis (eliminates conflict with premiumScrollTo) ─
  // We let Lenis own the scroll position entirely. Using window.scrollTo()
  // alongside Lenis would cause two systems fighting over the scroll position.
  const scrollToSection = useCallback((vh: number) => {
    setIsOpen(false);
    const vhInPixels = window.innerHeight / 100;
    const targetY = vh * vhInPixels;

    // Prefer Lenis's own scrollTo for seamless physics hand-off
    // Fall back to native behavior if Lenis is not yet initialized
    const lenisInstance = (window as unknown as { __lenis?: Lenis }).__lenis;
    if (lenisInstance) {
      lenisInstance.scrollTo(targetY, {
        duration: 1.6,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  }, []);

  const scrollToBuy = useCallback(() => {
    setIsOpen(false);
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const lenisInstance = (window as unknown as { __lenis?: Lenis }).__lenis;
    if (lenisInstance) {
      lenisInstance.scrollTo(total, {
        duration: 1.6,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    } else {
      window.scrollTo({ top: total, behavior: "smooth" });
    }
  }, []);

  return (
    <>
      <motion.nav
        role="navigation"
        aria-label="Primary navigation"
        style={{ backgroundColor, backdropFilter: backdropBlur, borderBottom, paddingTop: paddingY, paddingBottom: paddingY }}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 md:px-12 transition-colors duration-300"
      >
        {/* ── Logo / Wordmark ───────────────────────────────────────────── */}
        <button
          onClick={() => scrollToSection(0)}
          className="text-white/90 font-semibold tracking-tight text-base md:text-lg z-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan rounded-sm"
          aria-label="Go to top"
        >
          WH-1000XM6
        </button>

        {/* ── Desktop Links: centered with generous spacing ──────────────── */}
        <div className="hidden lg:flex items-center gap-12 xl:gap-16" role="menubar" aria-label="Sections">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.id}
              label={link.label}
              isActive={activeId === link.id}
              onClick={() => scrollToSection(link.vh)}
            />
          ))}
        </div>

        {/* ── Buy Now CTA + Hamburger ────────────────────────────────────── */}
        <div className="flex items-center gap-5 z-50">
          <button
            onClick={scrollToBuy}
            className="hidden sm:flex relative px-6 py-2.5 text-sm font-semibold text-white overflow-hidden rounded-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan"
            aria-label="Buy now"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-sonyBlue to-sonyCyan opacity-85 group-hover:opacity-100 transition-opacity duration-300" />
            <span className="relative z-10 tracking-wide">Buy Now</span>
          </button>

          {/* Hamburger — hidden on lg+ */}
          <button
            className="lg:hidden flex flex-col justify-center items-center w-9 h-9 focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan rounded-sm"
            onClick={() => setIsOpen((o) => !o)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
          >
            <motion.span
              animate={isOpen ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.25, ease: [0.33, 1, 0.68, 1] }}
              className="block w-6 h-0.5 bg-white mb-1.5"
            />
            <motion.span
              animate={isOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.2 }}
              className="block w-6 h-0.5 bg-white mb-1.5"
            />
            <motion.span
              animate={isOpen ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.25, ease: [0.33, 1, 0.68, 1] }}
              className="block w-6 h-0.5 bg-white"
            />
          </button>
        </div>
      </motion.nav>

      {/* ── Mobile Menu Overlay ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-menu"
            role="menu"
            aria-label="Mobile navigation"
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="fixed inset-0 z-40 flex flex-col justify-center items-center px-8"
            style={{ background: "rgba(5,5,5,0.92)", backdropFilter: "blur(24px)" }}
          >
            {/* Nav links */}
            <div className="flex flex-col items-center gap-8 mb-12">
              {NAV_LINKS.map((link, i) => (
                <MobileNavLink
                  key={link.id}
                  label={link.label}
                  isActive={activeId === link.id}
                  onClick={() => scrollToSection(link.vh)}
                  index={i}
                />
              ))}
            </div>

            {/* Buy Now CTA */}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.3, ease: [0.33, 1, 0.68, 1], delay: NAV_LINKS.length * 0.05 }}
              onClick={scrollToBuy}
              className="relative px-10 py-4 text-lg font-semibold text-white overflow-hidden rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sonyCyan"
              aria-label="Buy Now"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-sonyBlue to-sonyCyan" />
              <span className="relative z-10">Buy Now</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
