# Project Context

This is the codebase for the **Sony WH-1000XM6 Scrollytelling Landing Page**. The goal is to build an ultra-premium, cinematic, Apple-level product reveal driven by scroll interactions.

## Architecture
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS, utilizing custom corporate colors (charcoal `#050505`, Sony blue `#0050FF`, electric cyan `#00D6FF`).
- **Animation**: Framer Motion for scroll mapping and DOM animations.
- **Rendering**: HTML5 Canvas for a 320-frame image sequence.

## Critical Rules
1. **Never generate new frames**: Use only the images provided in `public/headphone_video_320_frames/`.
2. **Performance First**: The Canvas implementation must be perfectly smooth. Avoid heavy React state updates for scroll; use Framer Motion's `useScroll` `MotionValue`s directly.
3. **No visible edges**: The background color `#050505` must blend seamlessly with the frames.

## Frame Loading Strategy
- Preload the first 20 frames synchronously to render the hero shot instantly.
- Begin an asynchronous background task to `fetch` and decode the remaining 300 frames.
- Use `ImageBitmap` (if supported) for optimal decoding speed and reduced memory footprint.
- Display a minimal loading indicator if the user scrolls faster than frames load.
