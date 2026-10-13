'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The ReflectHQ mark: a journal whose front page is folded into an "R", the spine showing a stack of
 * pages in isometric view, with an AI spark. Same geometry as public/favicon.svg, but the colours come
 * from the active theme (`text-primary` / `currentColor`), so it follows the accent the user picked.
 */
export function BrandMark({ className, title }: { className?: string; title?: string }) {
  // Gradient ids must be unique per instance: the header and the install banner can both render a mark.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const face = `${uid}-face`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn('shrink-0 text-primary', className)}
      style={{ filter: 'drop-shadow(0 0 5px hsl(var(--primary) / 0.5))' }}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={face} x1="18" y1="14" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <g transform="translate(-4 0.5)">
        {/* page edges: the stack of pages seen isometrically on the spine */}
        <path d="M18 20L13 25V57L18 52Z" fill="currentColor" fillOpacity="0.7" />
        <path d="M18 28L13 33M18 36L13 41M18 44L13 49" stroke="hsl(var(--background))" strokeWidth="1.1" strokeOpacity="0.7" />
        {/* the R: front page of the journal */}
        <path
          fillRule="evenodd"
          fill={`url(#${face})`}
          d="M24 14H35C44.5 14 50 19 50 26.5C50 32.2 46.8 36 42 37.6L50.5 52H39.5L32 39H28V52H18V20ZM28 22V31H34.5C37.7 31 39.8 29.4 39.8 26.5C39.8 23.7 37.7 22 34.5 22Z"
        />
        {/* folded page corner */}
        <path d="M18 20L24 14V20Z" className="fill-foreground" fillOpacity="0.55" />
        {/* AI spark */}
        <path
          className="fill-foreground"
          d="M53 6.5C53.7 10.3 55.2 11.8 59 12.5C55.2 13.2 53.7 14.7 53 18.5C52.3 14.7 50.8 13.2 47 12.5C50.8 11.8 52.3 10.3 53 6.5Z"
        />
      </g>
    </svg>
  );
}

/** Mark plus the "ReflectHQ" wordmark: "Reflect" in the foreground colour, "HQ" in the accent. */
export function BrandLogo({
  className,
  markClassName = 'size-8',
  showWordmark = true,
  wordmarkClassName = 'text-lg',
}: {
  className?: string;
  markClassName?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark className={markClassName} title={showWordmark ? undefined : 'ReflectHQ'} />
      {showWordmark && (
        <span className={cn('font-semibold tracking-tight', wordmarkClassName)}>
          <span className="text-foreground">Reflect</span>
          <span className="text-primary">HQ</span>
        </span>
      )}
    </span>
  );
}
