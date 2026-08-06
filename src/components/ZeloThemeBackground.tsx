'use client';

import React from 'react';

export default function ZeloThemeBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none bg-[var(--bg-primary)] transition-colors duration-300">
      {/* Background Grid with Direct Gaussian Blur Filter (Sem brilhos coloridos) */}
      <div className="absolute inset-0 opacity-70 dark:opacity-40 blur-[5px]">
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
                strokeWidth="1.5"
                className="text-[#E0DACD] dark:text-[#33333C]"
              />
              <circle cx="64" cy="64" r="2" className="fill-[#C8C1B3] dark:fill-[#4A4A56]" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#impeccableZincGrid)" />
        </svg>
      </div>
    </div>
  );
}
