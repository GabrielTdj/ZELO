'use client';

import React from 'react';

interface ZeloLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export default function ZeloLogo({
  size = 'md',
  showText = true,
  className = '',
}: ZeloLogoProps) {
  const dimensionMap = {
    sm: { icon: 26, text: 'text-base' },
    md: { icon: 32, text: 'text-lg' },
    lg: { icon: 40, text: 'text-xl' },
    xl: { icon: 48, text: 'text-2xl' },
  };

  const currentSize = dimensionMap[size];

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap group ${className}`}>
      {/* Impeccable Vector Logo Emblem 32x32px */}
      <div className="relative flex items-center justify-center shrink-0">
        <svg
          width={currentSize.icon}
          height={currentSize.icon}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-200 group-hover:scale-105"
        >
          {/* 32x32px Precision Frame */}
          <rect
            x="2"
            y="2"
            width="28"
            height="28"
            rx="8"
            fill="#18181b"
            stroke="#27272a"
            strokeWidth="1"
          />
          {/* Continuous Vector Z with 2.5px stroke */}
          <path
            d="M 10 10 L 22 10 L 10 22 L 22 22"
            stroke="#f4f4f5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Emerald Signal Indicator */}
          <circle cx="22" cy="10" r="1.5" fill="#10b981" />
        </svg>
      </div>

      {/* Impeccable Brand Typography */}
      {showText && (
        <span className={`font-display font-bold tracking-tight ${currentSize.text} whitespace-nowrap`}>
          <span className="text-zinc-900 dark:text-zinc-100">ZELO</span>
          <span className="text-emerald-500 font-extrabold">.AI</span>
        </span>
      )}
    </div>
  );
}
