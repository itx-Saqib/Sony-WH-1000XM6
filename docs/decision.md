# Key Decisions

## 1. Canvas over Video/Image Elements
**Decision**: Use HTML5 `<canvas>` instead of a `<video>` or a sequence of `<img>` tags.
**Reasoning**: A video cannot scrub smoothly backwards and forwards tied exactly to scroll position without skipping or buffering issues across devices. An `<img>` sequence can trigger DOM reflows and flicker. Drawing preloaded `ImageBitmap` objects to a single Canvas using `requestAnimationFrame` ensures buttery smooth 60FPS frame-by-frame scrubbing.

## 2. Progressive Preloading
**Decision**: Load the first 20 frames immediately to ensure an instant first paint, then asynchronously load the remaining 300 frames.
**Reasoning**: Loading 320 high-res frames synchronously would cause a massive network and memory bottleneck on initial load, degrading Core Web Vitals and user experience.

## 3. Framer Motion over GSAP
**Decision**: Use `framer-motion` (`useScroll`, `useTransform`).
**Reasoning**: Framer Motion integrates seamlessly with React's render lifecycle and App Router, whereas GSAP often requires `useLayoutEffect` and manual DOM manipulations that can fight with React. Framer Motion keeps the declarative paradigm intact while delivering high-performance animations.

## 4. Background Color Matching
**Decision**: The page body and canvas background must strictly be `#050505`.
**Reasoning**: The image sequence frames have a `#050505` background. By matching the CSS background perfectly, the image borders become invisible, creating the illusion of the 3D model floating freely in the viewport.
