'use client';

import { useEffect, useRef } from 'react';

export default function CustomEffects() {
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Scroll Progress Bar logic
  useEffect(() => {
    const handleScroll = () => {
      if (!progressBarRef.current) return;
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight <= 0) {
        progressBarRef.current.style.width = '0%';
        return;
      }
      const scrollPercentage = (window.scrollY / totalHeight) * 100;
      progressBarRef.current.style.width = `${scrollPercentage}%`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Run once to initialize
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <>
      {/* Scroll Progress Indicator */}
      <div ref={progressBarRef} className="scroll-progress-bar" />
    </>
  );
}
