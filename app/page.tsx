"use client";

import Navbar from "./components/Navbar";
import ScrollIndicator from "./components/ScrollIndicator";
import ScrollProgress from "./components/ScrollProgress";
import CinematicText from "./components/CinematicText";
import { motion, useScroll, useTransform } from "framer-motion";

import { useRef } from "react";
import dynamic from "next/dynamic";

const CanvasSequence = dynamic(() => import("./components/CanvasSequence"), {
  ssr: false, // Canvas is strictly client-side
});

const HeroLighting = dynamic(() => import("./components/HeroLighting"), {
  ssr: false, // Requires window dimensions and pointer-events
});

const StorySection = dynamic(() => import("./components/StorySection"), {
  ssr: true, 
});


const SPECS = [
  { label: "Audio Processing", title: "Integrated V6 Processor", desc: "Unprecedented noise cancellation and high-resolution audio processing, delivered in real-time with zero latency." },
  { label: "Acoustic Architecture", title: "Dual 40mm Carbon-Fiber Drivers", desc: "Engineered for extreme precision, delivering a frequency response from 4Hz to 40,000Hz for studio-grade fidelity." },
  { label: "Microphone System", title: "8-Mic Beamforming Array", desc: "Four microphones on each earcup isolate your voice while neutralizing background environments with surgical accuracy." },
  { label: "Endurance", title: "40 Hours Playback", desc: "30 hours with Active Noise Cancelling enabled. A 3-minute rapid charge delivers 3 hours of listening." }
];

function SpecsTable() {
  return (
    <motion.div 
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      variants={{
        visible: { transition: { staggerChildren: 0.15 } }
      }}
      className="w-full max-w-4xl mx-auto mt-24 mb-32 grid gap-12 text-left relative z-20"
    >
      {SPECS.map((spec, i) => (
        <motion.div 
          key={i}
          variants={{
            hidden: { opacity: 0, y: 30 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }
          }}
          className="flex flex-col md:flex-row gap-6 md:gap-12 pb-6 border-b border-white/10"
        >
          <div className="md:w-1/3 text-white/50 text-sm tracking-widest uppercase font-semibold">{spec.label}</div>
          <div className="md:w-2/3">
            <h4 className="text-xl font-medium mb-2">{spec.title}</h4>
            <p className="text-white/60 leading-relaxed text-sm">{spec.desc}</p>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Track scroll just for the 350vh container
  const { scrollYProgress: containerProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const { scrollYProgress } = useScroll();
  const footerOpacity = useTransform(scrollYProgress, [0.85, 0.95], [0, 1]);
  const footerY = useTransform(scrollYProgress, [0.85, 0.95], [100, 0]);

  return (
    <main className="relative bg-[#050505] text-white selection:bg-sonyBlue selection:text-white overflow-hidden">
      <ScrollProgress />
      <Navbar />

      {/* The main canvas storytelling sequence (350vh) */}
      <div ref={containerRef} className="relative" style={{ height: "350vh" }}>
        <ScrollIndicator />
        <CanvasSequence progress={containerProgress} />
        {/* Premium mouse-driven studio spotlight — desktop only, zero re-renders */}
        <HeroLighting />

        {/* 0-15% Hero / Home */}
        <StorySection align="center" startOffset={0.0} endOffset={0.15} progress={containerProgress}>
          <div className="flex flex-col items-center">
            <CinematicText 
              el="h1"
              text="WH-1000XM6"
              style={{ fontSize: "var(--text-hero)", lineHeight: 1.05 }}
              className="font-bold tracking-tight mb-4 bg-gradient-to-b from-white to-[#A0A0A0] bg-clip-text text-transparent"
            />
            <CinematicText 
              el="p"
              text="Silence, perfected."
              style={{ fontSize: "var(--text-h2)" }}
              className="text-white/90 font-medium mb-4"
            />
            <CinematicText 
              el="p"
              text="The new standard in wireless acoustic fidelity."
              style={{ fontSize: "var(--text-body)" }}
              className="text-white/60 max-w-[50ch] mx-auto font-light"
            />
          </div>
        </StorySection>

        {/* 15-40% Engineering */}
        <StorySection align="left" startOffset={0.15} endOffset={0.38} progress={containerProgress}>
          <div className="w-full">
            <div className="text-sonyCyan text-xs font-semibold tracking-widest uppercase mb-4">Engineering</div>
            <CinematicText 
              el="h2"
              text="Precision in every frequency."
              style={{ fontSize: "var(--text-h2)", lineHeight: 1.1 }}
              className="font-bold tracking-tight mb-6 max-w-[15ch]"
            />
            <div className="space-y-6 text-white/60 font-light max-w-[45ch]" style={{ fontSize: "var(--text-body)" }}>
              <CinematicText text="We re-engineered the acoustic chamber from the ground up. Custom 40mm carbon-fiber drivers deliver studio-grade clarity with zero distortion." />
              <CinematicText text="Every component is painstakingly tuned to reproduce sound exactly as the artist intended." />
            </div>
          </div>
        </StorySection>

        {/* 40-65% Noise Cancelling */}
        <StorySection align="right" startOffset={0.38} endOffset={0.62} progress={containerProgress}>
          <div className="w-full flex flex-col md:items-end text-center md:text-right">
            <div className="text-sonyCyan text-xs font-semibold tracking-widest uppercase mb-4">Active Noise Cancelling</div>
            <CinematicText 
              el="h2"
              text="The world, muted."
              style={{ fontSize: "var(--text-h2)", lineHeight: 1.1 }}
              className="font-bold tracking-tight mb-6 max-w-[15ch]"
            />
            <div className="space-y-6 text-white/60 font-light max-w-[45ch]" style={{ fontSize: "var(--text-body)" }}>
              <CinematicText text="Powered by the new V6 Integrated Processor, an 8-microphone array analyzes ambient sound in real time." />
              <CinematicText text="Planes, trains, and city crowds fade into absolute silence, leaving nothing but pure music." />
            </div>
          </div>
        </StorySection>

        {/* 62-80% Sound Quality */}
        <StorySection align="left" startOffset={0.62} endOffset={0.80} progress={containerProgress}>
          <div className="w-full">
            <div className="text-sonyCyan text-xs font-semibold tracking-widest uppercase mb-4">Sound Quality</div>
            <CinematicText 
              el="h2"
              text="Hear the unseen."
              style={{ fontSize: "var(--text-h2)", lineHeight: 1.1 }}
              className="font-bold tracking-tight mb-6 max-w-[15ch]"
            />
            <div className="space-y-6 text-white/60 font-light max-w-[45ch]" style={{ fontSize: "var(--text-body)" }}>
              <CinematicText text="High-Resolution Audio Wireless supports LDAC, transmitting three times more data than conventional Bluetooth." />
              <CinematicText text="DSEE Extreme™ uses Edge-AI to upscale compressed digital files in real time, restoring the high-range sound lost in compression." />
            </div>
          </div>
        </StorySection>

        {/* 80-100% Design */}
        <StorySection align="center" startOffset={0.80} endOffset={1.0} progress={containerProgress}>
          <div className="flex flex-col items-center">
            <div className="text-sonyCyan text-xs font-semibold tracking-widest uppercase mb-4">Design & Comfort</div>
            <CinematicText 
              el="h2"
              text="Crafted for the human form."
              style={{ fontSize: "var(--text-h2)", lineHeight: 1.1 }}
              className="font-bold tracking-tight mb-6 max-w-[20ch]"
            />
            <CinematicText 
              el="p"
              text="Soft fit synthetic leather and a seamless chassis design. You'll forget you're wearing them."
              style={{ fontSize: "var(--text-body)" }}
              className="text-white/60 font-light max-w-[45ch] mx-auto"
            />
          </div>
        </StorySection>
      </div>

      {/* Specifications & CTA Section (Normal scrolling, ~150vh) */}
      <div className="relative w-full bg-[#050505] z-20 px-6 pt-32 pb-48 flex flex-col items-center min-h-[150vh]">
        
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.33, 1, 0.68, 1] }}
          className="w-full max-w-4xl flex flex-col items-center text-center mb-24"
        >
          <div className="text-sonyCyan text-xs font-semibold tracking-widest uppercase mb-6">Specifications</div>
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">Uncompromising performance.</h2>
          <p className="text-white/60 text-lg font-light max-w-2xl">Every detail engineered to deliver the ultimate listening experience.</p>
        </motion.div>

        <SpecsTable />

        <motion.div 
          style={{ opacity: footerOpacity, y: footerY }}
          className="flex flex-col items-center w-full max-w-2xl mx-auto text-center mt-auto"
        >
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-8 bg-gradient-to-b from-white to-[#A0A0A0] bg-clip-text text-transparent">
            Ready to upgrade?
          </h2>
          <div className="flex flex-col sm:flex-row gap-6 items-center w-full justify-center">
            <motion.button 
              whileHover={{ scale: 1.02, boxShadow: "0px 0px 20px rgba(255,255,255,0.2)" }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full sm:w-auto px-10 py-4 rounded-full bg-white text-black font-semibold text-lg relative overflow-hidden group"
            >
              <span className="relative z-10">Buy WH-1000XM6</span>
              <span className="absolute inset-0 bg-gray-100 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300 ease-out" />
            </motion.button>
            <a href="#" className="text-white/70 hover:text-sonyCyan transition-colors underline underline-offset-4 text-lg">
              Compare models
            </a>
          </div>
          <p className="mt-8 text-white/40 text-sm">$399.99 MSRP. Available now.</p>
        </motion.div>

      </div>
    </main>
  );
}
