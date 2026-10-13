'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BrandMark } from '@/components/BrandLogo';
import { buttonStyles } from '@/components/ui';
import { CONSENT_EVENT, canStorePreferences, readConsent } from '@/lib/consent';

const DISMISS_KEY = 'reflecthq-install-dismissed';
const DISMISS_FOR_MS = 14 * 24 * 60 * 60 * 1000;
const SHOW_AFTER_MS = 2500;

/** Chromium's install event is not in lib.dom yet. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type Platform = 'chromium' | 'ios' | null;

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Safari on iPhone or iPad. Other iOS browsers and in-app browsers have different (or no) install menus. */
function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as a Mac, with touch.
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
}

function wasDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY) ?? sessionStorage.getItem(DISMISS_KEY);
    const at = raw ? Number(raw) : 0;
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_FOR_MS;
  } catch {
    return false;
  }
}

function rememberDismissal() {
  const value = String(Date.now());
  try {
    // "Reject All" means preferences are not written to localStorage, so the choice only lasts this session.
    (canStorePreferences() ? localStorage : sessionStorage).setItem(DISMISS_KEY, value);
  } catch {
    // Storage blocked: the banner may come back next visit. That is acceptable.
  }
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 20 20" className="inline size-4 -translate-y-px text-primary" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M10 12.5V3.5M6.8 6.4 10 3.2l3.2 3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 9H5.5A1.5 1.5 0 0 0 4 10.5v5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 14.5 9H14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" className="inline size-4 -translate-y-px text-primary" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3.5" y="3.5" width="13" height="13" rx="3.5" />
      <path d="M10 7v6M7 10h6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * A quiet bottom banner that offers to install the app.
 *  - Chromium / Android: keeps the browser's install event and opens the native dialog on "Install App".
 *  - iOS Safari: there is no install API, so it shows the Share > Add to Home Screen steps.
 * Hidden when already installed, for 14 days after a dismissal, and until the cookie card has been answered.
 * Also registers the (cache-free) service worker some browsers need before they offer installation.
 */
export function InstallPrompt() {
  const [platform, setPlatform] = useState<Platform>(null);
  const [consented, setConsented] = useState(false);
  const [dismissed, setDismissed] = useState(true); // assume hidden until storage has been read
  const [ready, setReady] = useState(false);
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);

  // Service worker.
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  // Wait for the cookie card to be answered so two cards are never stacked.
  useEffect(() => {
    const sync = () => setConsented(readConsent() !== null);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  // Work out whether, and how, this browser can install the app.
  useEffect(() => {
    setDismissed(wasDismissedRecently());
    if (isStandalone()) return;

    // iOS Safari reports `standalone === false` in the browser and `true` once launched from the Home Screen.
    if (isIosSafari() && (navigator as Navigator & { standalone?: boolean }).standalone === false) {
      setPlatform('ios');
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault(); // hold it back from the browser's own mini-infobar; we show our banner instead
      deferred.current = event as BeforeInstallPromptEvent;
      setPlatform('chromium');
    };
    const onInstalled = () => {
      deferred.current = null;
      setPlatform(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // A short pause, so it never greets someone the instant the page appears.
  useEffect(() => {
    if (!platform || !consented || dismissed) return;
    const timer = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [platform, consented, dismissed]);

  const dismiss = useCallback(() => {
    rememberDismissal();
    setDismissed(true);
    setReady(false);
  }, []);

  async function install() {
    const event = deferred.current;
    if (!event) return;
    deferred.current = null; // an install event can only be used once
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === 'accepted') setPlatform(null);
      else dismiss();
    } catch {
      dismiss();
    }
  }

  if (!platform || !ready || dismissed) return null;

  const step = (n: number, body: ReactNode) => (
    <li className="flex items-start gap-2.5">
      <span className="mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold text-white">{n}</span>
      <span>{body}</span>
    </li>
  );

  return (
    <section
      aria-label="Install ReflectHQ"
      className="animate-rise fixed inset-x-3 bottom-[calc(var(--dock-offset)+0.75rem)] z-[45] rounded-3xl border border-white/10 bg-[#0a0f0d]/80 p-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-[calc(var(--dock-offset)+1.5rem)] sm:right-6 sm:w-[26rem]"
    >
      <div className="flex items-start gap-3">
        <BrandMark className="mt-0.5 size-10" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold tracking-tight text-white">Install ReflectHQ</h2>
          {platform === 'chromium' ? (
            <p className="mt-0.5 text-sm leading-relaxed text-zinc-400">
              Add it to your home screen for a full-screen app with one-tap access.
            </p>
          ) : (
            <ol className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-zinc-300">
              {step(1, <>Tap <ShareIcon /> <strong className="font-medium text-white">Share</strong> in Safari&rsquo;s toolbar.</>)}
              {step(2, <>Choose <strong className="font-medium text-white">Add to Home Screen</strong> <PlusIcon />.</>)}
            </ol>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="-mr-1.5 -mt-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors duration-150 hover:bg-white/10 hover:text-white sm:size-8"
        >
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={dismiss} className={buttonStyles('ghost', 'sm')}>
          {platform === 'ios' ? 'Got it' : 'Not now'}
        </button>
        {platform === 'chromium' && (
          <button type="button" onClick={install} className={buttonStyles('primary', 'sm')}>
            Install App
          </button>
        )}
      </div>
    </section>
  );
}
