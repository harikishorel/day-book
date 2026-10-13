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
/** Below 640px the modal is a bottom sheet (see the panel classes), so it slides rather than scales. */
const isSheet = () => window.matchMedia('(max-width: 639.98px)').matches;

/**
 * Mount to open, unmount (via onClose) to close. A centred dialog from 640px up (scales and fades with GSAP),
 * a bottom sheet that slides up from the screen edge on phones.
 */
export function Modal({ title, onClose, size = 'md', children }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const { contextSafe } = useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' });
      if (isSheet()) {
        gsap.fromTo(panelRef.current, { yPercent: 100 }, { yPercent: 0, duration: 0.34, ease: 'power3.out', clearProps: 'transform' });
        return;
      }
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
    if (isSheet()) {
      gsap.to(panelRef.current, { yPercent: 100, duration: 0.24, ease: 'power2.in' });
      gsap.to(overlayRef.current, { opacity: 0, duration: 0.24, ease: 'none', onComplete: onClose });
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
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
          // Phones: pinned to the bottom edge, full width, rounded top only. 640px+: a centred card.
          'flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-white/10 bg-popover/90 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl outline-none',
          'sm:max-h-[90dvh] sm:rounded-3xl sm:border',
          size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/20 sm:hidden" />
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-3 sm:py-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="-mr-2 -mt-1 inline-flex size-11 items-center justify-center rounded-full text-zinc-400 sm:size-8 transition-[color,background-color,border-color,box-shadow,scale,filter] duration-150 ease-out hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">{children(close)}</div>
      </div>
    </div>,
    document.body,
  );
}
