'use client';

import React from 'react';

export default function ZeloThemeBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none bg-[var(--bg-primary)] transition-colors duration-300">
      {/* Spatial Canvas Grid Background (Crisp Vector) */}
      <div className="absolute inset-0 opacity-60 dark:opacity-35">
        <svg
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="impeccableZincGrid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path
                d="M 64 0 L 0 0 0 64"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="text-[#D8D2C4] dark:text-[#33333C]"
              />
              <circle cx="64" cy="64" r="2" className="fill-[#BEB6A5] dark:fill-[#4A4A56]" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#impeccableZincGrid)" />
        </svg>
      </div>
    </div>
  );
}
