# Development Tasks

## Setup & Scaffolding
- [x] Create project structure
- [x] Copy 320 image sequence frames to `public/headphone_video_320_frames/`
- [x] Install `framer-motion`, `clsx`, `tailwind-merge`

## Configuration
- [ ] Configure `tailwind.config.ts` (colors: #050505, #0050FF, #00D6FF)
- [ ] Set up global CSS for typography (Inter/SF Pro Display) and reset

## Core Components
- [ ] `CanvasSequence.tsx`
  - Implement progressive loading (first 20 frames initially, remaining in background).
  - Implement requestAnimationFrame rendering logic tied to scroll progress.
  - Apply `devicePixelRatio` scaling and ensure `#050505` background matches frames seamlessly.
- [ ] `Navbar.tsx`
  - Create Apple-inspired minimal nav.
  - Implement scroll-based opacity and backdrop blur transition.
- [ ] `StorySection.tsx`
  - Reusable component for text content.
  - Tie text opacity/transforms to scroll progress using Framer Motion.

## Page Assembly
- [ ] Build `page.tsx`
  - Set up 450vh scroll container.
  - Pin the CanvasSequence to the viewport.
  - Map story segments to scroll intervals (0-15%, 15-40%, 40-65%, 65-85%, 85-100%).

## Final Polish & Performance
- [ ] Ensure 60FPS scrolling with zero frame skipping.
- [ ] Confirm accessibility and responsive layouts.
