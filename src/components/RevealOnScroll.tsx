'use client';

import { useRef, useEffect, type ReactNode, type ElementType } from 'react';

interface RevealOnScrollProps {
  children: ReactNode;
  className?: string;
  direction?: 'up' | 'left' | 'right' | 'scale';
  delay?: number;
  threshold?: number;
  as?: ElementType;
}

export default function RevealOnScroll({
  children,
  className = '',
  direction = 'up',
  delay,
  threshold = 0.01,
  as: Tag = 'div',
}: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Immediately reveal on mount to prevent hidden content in headless/SSR or static views
    el.classList.add('revealed');

    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold }
    );

    observer.observe(el);

    return () => {
      observer.unobserve(el);
    };
  }, [threshold]);

  const directionClass = direction ? `reveal-${direction}` : '';

  return (
    <Tag
      ref={ref}
      className={`reveal ${directionClass} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
