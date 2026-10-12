'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { gsap, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';

type ModalProps = {
  title: string;
  onClose: () => void;
  size?: 'md' | 'lg';
  /** Receives an animated `close`; call it instead of `onClose` so the exit plays. */
  children: (close: () => void) => ReactNode;
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mount to open, unmount (via onClose) to close. Scales and fades in and out with GSAP. */
export function Modal({ title, onClose, size = 'md', children }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const { contextSafe } = useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' });
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, scale: 0.96, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'power3.out' },
      );
    },
    { scope: overlayRef },
  );

  const close = contextSafe(() => {
    if (reducedMotion()) {
      onClose();
      return;
    }
    gsap.to(panelRef.current, { opacity: 0, scale: 0.97, y: 6, duration: 0.18, ease: 'power2.in' });
    gsap.to(overlayRef.current, { opacity: 0, duration: 0.18, ease: 'none', onComplete: onClose });
  });

  // Escape closes, background scroll is locked, focus moves in and is restored on exit.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-popover/90 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl outline-none',
          size === 'lg' ? 'max-w-3xl' : 'max-w-lg',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="-mr-2 -mt-1 inline-flex size-8 items-center justify-center rounded-full text-zinc-400 transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children(close)}</div>
      </div>
    </div>,
    document.body,
  );
}
