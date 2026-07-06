"use client";

import { useEffect } from "react";

export default function PerformanceLogger() {
  useEffect(() => {
    // Only run in development or if specifically testing performance
    if (process.env.NODE_ENV !== "development") return;

    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.log(`[Performance] ${entry.name}: ${entry.startTime.toFixed(2)}ms`);
        }
      });

      observer.observe({ type: "paint", buffered: true });
      
      // Attempt to observe LCP
      const lcpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.log(`[Performance] LCP: ${entry.startTime.toFixed(2)}ms`, entry);
        }
      });
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });

      return () => {
        observer.disconnect();
        lcpObserver.disconnect();
      };
    } catch (e) {
      console.warn("Performance API not supported", e);
    }
  }, []);

  return null;
}
