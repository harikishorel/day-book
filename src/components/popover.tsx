'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

type Position = { left: number; width: number; top?: number; bottom?: number; maxHeight: number };

/**
 * The floating panel behind every dropdown. It is portaled to <body> and positioned with `fixed`, so
 * a modal's overflow, a scrolling table or a sticky header can never clip it. It flips upward when
 * there is no room below, follows the anchor while the page scrolls, and closes on outside press.
 */
export function Popover({
  open,
  anchorRef,
  onClose,
  align = 'start',
  minWidth = 0,
  matchWidth = true,
  maxHeight = 320,
  preferredHeight = 240,
  gap = 8,
  panelRef,
  role,
  label,
  className,
  children,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: 'start' | 'end';
  minWidth?: number;
  /** Panel is at least as wide as the anchor. */
  matchWidth?: boolean;
  maxHeight?: number;
  /** Flip upward when less than this much room is left below (and more is available above). */
  preferredHeight?: number;
  gap?: number;
  panelRef?: RefObject<HTMLDivElement | null>;
  role?: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = panelRef ?? ownRef;
  const [position, setPosition] = useState<Position | null>(null);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const width = Math.min(Math.max(matchWidth ? rect.width : 0, minWidth), viewportWidth - 16);
      const below = viewportHeight - rect.bottom - gap - 8;
      const above = rect.top - gap - 8;
      const down = below >= Math.min(preferredHeight, maxHeight) || below >= above;
      const wanted = align === 'end' ? rect.right - width : rect.left;
      const left = Math.min(Math.max(wanted, 8), viewportWidth - width - 8);
      setPosition(
        down
          ? { left, width, top: rect.bottom + gap, maxHeight: Math.max(120, Math.min(maxHeight, below)) }
          : { left, width, bottom: viewportHeight - rect.top + gap, maxHeight: Math.max(120, Math.min(maxHeight, above)) },
      );
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, anchorRef, align, minWidth, matchWidth, maxHeight, preferredHeight, gap]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target) || anchorRef.current?.contains(target)) return;
      closeRef.current();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, anchorRef, ref]);

  if (!open || !position || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={ref}
      role={role}
      aria-label={label}
      style={{ position: 'fixed', left: position.left, width: position.width, top: position.top, bottom: position.bottom, maxHeight: position.maxHeight }}
      className={cn(
        'animate-fade z-[80] overflow-y-auto overscroll-contain rounded-3xl border border-white/10 bg-popover/90 shadow-[0_16px_48px_rgba(0,0,0,0.5)] backdrop-blur-2xl',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
}

/**
 * Runs `onReset` when the form that contains `ref` is reset. React 19 resets a <form action> after it
 * succeeds, and custom controls keep their value in state, so they need to listen for it themselves.
 */
export function useFormReset(ref: RefObject<HTMLElement | null>, onReset: () => void) {
  const callback = useRef(onReset);
  useEffect(() => {
    callback.current = onReset;
  });
  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    const handler = () => callback.current();
    form.addEventListener('reset', handler);
    return () => form.removeEventListener('reset', handler);
  }, [ref]);
}
