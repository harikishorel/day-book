'use client';

import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

/**
 * Reveals every descendant marked `data-reveal` one after another.
 * Change `revealKey` (for example the selected date) to replay it.
 */
export function StaggerList({
  children,
  className,
  revealKey,
}: {
  children: ReactNode;
  className?: string;
  revealKey: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current?.querySelector('[data-reveal]')) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-reveal]', {
          opacity: 0,
          y: 16,
          duration: 0.4,
          stagger: 0.07,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        });
      });
    },
    { scope: ref, dependencies: [revealKey] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
