"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  useTransform,
  useAnimation,
  useMotionValueEvent,
  MotionValue,
  motion,
  useVelocity,
  AnimatePresence,
} from "framer-motion";

// ─── Constants ───────────────────────────────────────────────────────────────
const TOTAL_FRAMES = 320;
const REVEAL_THRESHOLD = 25; // Phase 3: Load first 25 frames high priority
const MAX_WAIT_MS = 15_000;
const CACHE_LIMIT = 150; // LRU Cache size limit to prevent memory bloat

type FrameImage = ImageBitmap | HTMLImageElement;

// ─── Format & Network Detectors ──────────────────────────────────────────────
async function detectAvifSupport(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const canvas = document.createElement("canvas");
  return canvas.toDataURL("image/avif").indexOf("data:image/avif") === 0;
}

function getFrameBase(): string {
  if (typeof window === "undefined") return "/headphoneframes/desktop";
  const w = window.innerWidth;
  if (w <= 768) return "/headphoneframes/mobile";
  if (w <= 1200) return "/headphoneframes/tablet";
  return "/headphoneframes/desktop";
}

function getNetworkCapabilities() {
  if (typeof window === "undefined") return { isSlow: false, concurrency: 4 };
  const nav = navigator as any;
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  if (!conn) return { isSlow: false, concurrency: 4 };
  const isSlow = conn.effectiveType === "2g" || conn.effectiveType === "slow-2g" || conn.saveData;
  return { isSlow, concurrency: isSlow ? 2 : 6 };
}

// ─── Cover-fit canvas geometry ────────────────────────────────────────────────
function coverGeometry(
  imgW: number, imgH: number,
  dstW: number, dstH: number
) {
  const imgAspect = imgW / imgH;
  const dstAspect = dstW / dstH;
  let sw: number, sh: number, sx: number, sy: number;
  if (imgAspect > dstAspect) {
    sh = imgH; sw = imgH * dstAspect; sx = (imgW - sw) / 2; sy = 0;
  } else {
    sw = imgW; sh = imgW / dstAspect; sx = 0; sy = (imgH - sh) / 2;
  }
  return { sx, sy, sw, sh, dx: 0, dy: 0, dw: dstW, dh: dstH };
}

// ─── Dev instrumentation ──────────────────────────────────────────────────────
function devMark(label: string) {
  if (process.env.NODE_ENV !== "development") return;
  performance.mark(label);
  console.log(`[Perf] ${label} @ ${performance.now().toFixed(1)}ms`);
}

function lockScroll() {
  document.documentElement.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
}
function unlockScroll() {
  document.documentElement.style.overflow = "";
  document.body.style.overflow = "";
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CanvasSequence({ progress }: { progress: MotionValue<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasDims = useRef({ cssW: 0, cssH: 0, physW: 0, physH: 0 });
  
  // Settings resolved on mount
  const settingsRef = useRef({
    basePath: "",
    ext: ".webp",
    isSlow: false,
    concurrency: 4,
  });

  const scrollVelocity = useVelocity(progress);
  const driftControls = useAnimation();

  // Progress UI state (only triggers re-render for the bar)
  const [imagesLoaded, setImagesLoaded] = useState(0);
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [loaderFading, setLoaderFading] = useState(false);

  // ── Intelligent Loading State ───────────────────────────────────────────────
  // Using refs to avoid React renders for every frame download
  const loadedFramesRef = useRef<Set<number>>(new Set());
  const fetchingFramesRef = useRef<Map<number, Promise<void>>>(new Map());
  
  // LRU Cache for memory management
  const cacheRef = useRef<Map<number, FrameImage>>(new Map());
  
  const currentFrameRef = useRef<number>(-1);
  const currentFloatFrameRef = useRef<number>(-1);
  const lastTimeRef = useRef<number>(0);
  const rAFIdRef = useRef<number>(0);
  const resizeObRef = useRef<ResizeObserver | null>(null);
  const revealedRef = useRef(false);

  const scrollFrameIndex = useTransform(progress, [0, 1], [0, TOTAL_FRAMES - 1]);
  const cinematicScale = useTransform(progress, [0, 0.15], [1.06, 1]);

  // Ambient drift
  const startDrift = useCallback(() => {
    driftControls.start({
      y: [-2, 2, -2],
      rotate: [-0.2, 0.2, -0.2],
      transition: { duration: 16, ease: "easeInOut", repeat: Infinity },
    });
  }, [driftControls]);

  useEffect(() => { startDrift(); }, [startDrift]);
  useMotionValueEvent(scrollVelocity, "change", (v) => {
    if (Math.abs(v) > 0.01) driftControls.stop();
    else startDrift();
  });

  // ── Draw Frame (Phase 10: Render nearest available) ───────────────────────
  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const { cssW, cssH, physW, physH } = canvasDims.current;
    if (cssW === 0 || cssH === 0) return;

    // Find the closest available frame
    let bestIndex = -1;
    let minDiff = Infinity;
    for (const [loadedIdx] of cacheRef.current.entries()) {
      const diff = Math.abs(loadedIdx - index);
      if (diff < minDiff) {
        minDiff = diff;
        bestIndex = loadedIdx;
      }
      if (diff === 0) break; // Exact match found
    }

    if (bestIndex === -1) return; // No frames loaded at all

    const img = cacheRef.current.get(bestIndex);
    if (!img) return;

    if (canvas.width !== physW || canvas.height !== physH) {
      canvas.width = physW; canvas.height = physH;
    }
    const dpr = physW / cssW;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, cssW, cssH);
    const { sx, sy, sw, sh, dx, dy, dw, dh } = coverGeometry(img.width, img.height, cssW, cssH);
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }, []);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    devMark("canvas-revealed");
    setLoaderFading(true);
    setTimeout(() => {
      setLoaderVisible(false);
      unlockScroll();
    }, 750);
  }, []);

  // ── Loader Sequence ────────────────────────────────────────────────────────
  useEffect(() => {
    let isActive = true;
    let idleCbId: number;

    lockScroll();
    devMark("frame-loader-start");

    if (currentFloatFrameRef.current === -1) {
      currentFloatFrameRef.current = scrollFrameIndex.get();
    }
    lastTimeRef.current = performance.now();

    // RAF loop
    const render = (time: number) => {
      if (!isActive) return;

      const dt = Math.max(1, Math.min(time - lastTimeRef.current, 50));
      lastTimeRef.current = time;

      const targetFrame = scrollFrameIndex.get();
      
      const lerpFactor = 1 - Math.exp(-dt * 0.015);
      currentFloatFrameRef.current += (targetFrame - currentFloatFrameRef.current) * lerpFactor;

      if (Math.abs(targetFrame - currentFloatFrameRef.current) > 30) {
        currentFloatFrameRef.current += (targetFrame - currentFloatFrameRef.current) * 0.3;
      }

      if (Math.abs(targetFrame - currentFloatFrameRef.current) < 0.001) {
        currentFloatFrameRef.current = targetFrame;
      }

      const safeIndex = Math.max(0, Math.min(Math.round(currentFloatFrameRef.current), TOTAL_FRAMES - 1));
      
      if (safeIndex !== currentFrameRef.current) {
        drawFrame(safeIndex);
        currentFrameRef.current = safeIndex;
      }
      rAFIdRef.current = requestAnimationFrame(render);
    };

    // LRU Cache insertion
    const storeFrame = (index: number, img: FrameImage) => {
      if (!isActive) return;
      const cache = cacheRef.current;
      if (cache.has(index)) return;

      // Enforce limit
      if (cache.size >= CACHE_LIMIT) {
        // Evict oldest (Map iterates in insertion order)
        const firstKey = cache.keys().next().value;
        if (firstKey !== undefined) {
          const oldImg = cache.get(firstKey);
          if (oldImg && "close" in oldImg) (oldImg as ImageBitmap).close();
          cache.delete(firstKey);
        }
      }
      cache.set(index, img);
      loadedFramesRef.current.add(index);
      
      setImagesLoaded(loadedFramesRef.current.size);
      
      // If the current target frame was just loaded, render immediately
      const currentTarget = Math.round(scrollFrameIndex.get());
      if (index === currentTarget) {
        drawFrame(index);
      }
    };

    // Single frame fetcher with error recovery
    const fetchFrame = async (index: number, isHighPriority: boolean, attempt = 0): Promise<void> => {
      if (!isActive || loadedFramesRef.current.has(index)) return;

      const { basePath, ext } = settingsRef.current;
      const frameStr = (index + 1).toString().padStart(3, "0");
      
      // Error recovery: Fallback to WebP if AVIF fails
      const currentExt = (attempt >= 2 && ext === ".avif") ? ".webp" : ext;
      const url = `${basePath}/frame_${frameStr}${currentExt}`;

      try {
        const fetchOpts: RequestInit = isHighPriority ? {} : { priority: "low" } as any;
        const res = await fetch(url, fetchOpts);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const blob = await res.blob();
        if ("createImageBitmap" in window) {
          const bitmap = await createImageBitmap(blob);
          storeFrame(index, bitmap);
        } else {
          const img = new Image();
          const obj = URL.createObjectURL(blob);
          await new Promise((resolve, reject) => {
            img.onload = () => { URL.revokeObjectURL(obj); resolve(img); };
            img.onerror = reject;
            img.src = obj;
          });
          storeFrame(index, img);
        }
      } catch (err) {
        if (attempt < 3) {
          // Exponential backoff
          await new Promise(r => setTimeout(r, 500 * Math.pow(2, attempt)));
          return fetchFrame(index, isHighPriority, attempt + 1);
        }
      } finally {
        fetchingFramesRef.current.delete(index);
      }
    };

    // Managed fetch wrapper
    const requestFrame = (index: number, isHighPriority: boolean) => {
      if (!isActive || loadedFramesRef.current.has(index)) return;
      if (fetchingFramesRef.current.has(index)) return; // Already fetching
      const p = fetchFrame(index, isHighPriority);
      fetchingFramesRef.current.set(index, p);
      return p;
    };

    // Phase 4: Intelligent Priority Queue drainer
    const drainQueue = async () => {
      if (!isActive) return;
      if (loadedFramesRef.current.size >= TOTAL_FRAMES) {
        devMark("frame-loader-complete");
        return;
      }

      const { concurrency } = settingsRef.current;
      if (fetchingFramesRef.current.size >= concurrency) {
        // Yield to next idle callback if full
        scheduleIdle();
        return;
      }

      const currentTarget = Math.round(scrollFrameIndex.get());
      
      // Score missing frames based on distance to currentTarget
      const missing = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!loadedFramesRef.current.has(i) && !fetchingFramesRef.current.has(i)) {
          // Frames ahead are weighted slightly better than frames behind
          const distance = i - currentTarget;
          const score = distance >= 0 ? distance : Math.abs(distance) * 1.5;
          missing.push({ index: i, score });
        }
      }

      // Sort by score (lowest distance first)
      missing.sort((a, b) => a.score - b.score);

      // Fill remaining concurrency slots
      const slots = concurrency - fetchingFramesRef.current.size;
      for (let i = 0; i < Math.min(slots, missing.length); i++) {
        const frame = missing[i];
        const isHighPriority = frame.score < 20; // Within 20 frames = high priority
        requestFrame(frame.index, isHighPriority);
      }

      scheduleIdle();
    };

    const scheduleIdle = () => {
      if (!isActive) return;
      if ("requestIdleCallback" in window) {
        idleCbId = (window as any).requestIdleCallback(drainQueue, { timeout: 1000 });
      } else {
        idleCbId = setTimeout(drainQueue, 50) as unknown as number;
      }
    };

    // Bootstrap
    const initialize = async () => {
      // Phase 2: Format Detection
      const supportsAvif = await detectAvifSupport();
      
      // Phase 7 & 8: Responsive Delivery & Network Awareness
      settingsRef.current = {
        basePath: getFrameBase(),
        ext: supportsAvif ? ".avif" : ".webp",
        ...getNetworkCapabilities()
      };

      devMark(`using-${settingsRef.current.ext}`);

      // Fallback reveal
      const fallback = setTimeout(() => {
        if (!revealedRef.current) {
          console.warn("[Loader] Fallback timeout reached.");
          if (!rAFIdRef.current) rAFIdRef.current = requestAnimationFrame(render);
          reveal();
        }
      }, MAX_WAIT_MS);

      // Phase 3: Progressive initial reveal (first 25 frames, sequential)
      // They are required to be loaded immediately
      const initialPromises = [];
      for (let i = 0; i < REVEAL_THRESHOLD; i++) {
        initialPromises.push(requestFrame(i, true));
      }
      
      await Promise.allSettled(initialPromises);

      if (!isActive) { clearTimeout(fallback); return; }

      // Force draw frame 0 and reveal
      drawFrame(0);
      currentFrameRef.current = 0;
      rAFIdRef.current = requestAnimationFrame(render);
      clearTimeout(fallback);
      reveal();

      // Phase 5: Start background intelligent queue
      scheduleIdle();
    };

    initialize();

    // ResizeObserver
    const updateDimensions = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.offsetWidth;
      const cssH = canvas.offsetHeight;
      canvasDims.current = {
        cssW, cssH,
        physW: Math.round(cssW * dpr),
        physH: Math.round(cssH * dpr),
      };
      if (currentFrameRef.current >= 0) drawFrame(currentFrameRef.current);
    };

    resizeObRef.current = new ResizeObserver(() => requestAnimationFrame(updateDimensions));
    if (canvasRef.current) {
      resizeObRef.current.observe(canvasRef.current);
      updateDimensions();
    }

    return () => {
      isActive = false;
      if (rAFIdRef.current) cancelAnimationFrame(rAFIdRef.current);
      if (idleCbId) {
        if ("cancelIdleCallback" in window) (window as any).cancelIdleCallback(idleCbId);
        else clearTimeout(idleCbId);
      }
      resizeObRef.current?.disconnect();
      unlockScroll();
      cacheRef.current.forEach(f => {
        if (f && "close" in f) (f as ImageBitmap).close();
      });
      cacheRef.current.clear();
      loadedFramesRef.current.clear();
      fetchingFramesRef.current.clear();
    };
  }, [drawFrame, scrollFrameIndex, startDrift, reveal]);

  const percentage = Math.min(100, Math.round((imagesLoaded / TOTAL_FRAMES) * 100));

  return (
    <motion.div
      style={{ scale: cinematicScale }}
      className="fixed inset-0 overflow-hidden bg-[#050505] z-0 h-[100dvh]"
    >
      <AnimatePresence>
        {loaderVisible && (
          <motion.div
            key="loader"
            animate={{ opacity: loaderFading ? 0 : 1 }}
            transition={{ duration: 0.7, ease: [0.33, 1, 0.68, 1] }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050505] select-none"
            aria-live="polite"
            aria-label={`Loading: ${percentage}%`}
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.33, 1, 0.68, 1] }}
              className="text-[11px] tracking-[0.35em] uppercase text-white/30 font-medium mb-16 select-none"
            >
              Sony · WH-1000XM6
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="flex flex-col items-center gap-5"
            >
              <span
                className="text-[13px] font-medium text-white/40 tabular-nums tracking-widest"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {String(percentage).padStart(3, "\u2007")}%
              </span>

              <div className="relative w-60 h-px bg-white/10 overflow-hidden rounded-full">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[rgba(0,80,255,0.9)] to-[rgba(0,214,255,0.9)]"
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                />
                <motion.div
                  className="absolute inset-y-0 w-16 rounded-full bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.25)_50%,transparent_100%)]"
                  style={{ left: `${percentage - 8}%` }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
                />
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="text-[10px] tracking-[0.25em] uppercase text-white/30 font-light"
              >
                {percentage < 100 ? "Loading experience" : "Ready"}
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        animate={driftControls}
        className="w-full h-full"
        style={{
          opacity: loaderFading ? 1 : 0,
          scale: loaderFading ? 1 : 1.04,
          transition: loaderFading
            ? "opacity 0.9s cubic-bezier(0.33,1,0.68,1), scale 1.1s cubic-bezier(0.33,1,0.68,1)"
            : "none",
        }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block will-change-transform"
          role="img"
          aria-label="Sony WH-1000XM6 headphone 3D animation"
        />
      </motion.div>
    </motion.div>
  );
}
