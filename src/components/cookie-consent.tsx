'use client';

import { useEffect, useState } from 'react';
import { buttonStyles } from '@/components/ui';
import { readConsent, writeConsent, type ConsentChoice } from '@/lib/consent';

/** Frosted-glass consent card. Shown once, until a choice is stored in localStorage. */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  // Read storage after mount so the server and the first client render both show nothing.
  useEffect(() => {
    setVisible(readConsent() === null);
  }, []);

  if (!visible) return null;

  function decide(choice: ConsentChoice) {
    writeConsent(choice);
    setVisible(false);
  }

  return (
    <section
      aria-label="Cookie preferences"
      className="animate-rise fixed inset-x-3 bottom-[calc(var(--dock-offset)+0.75rem)] z-[60] rounded-3xl border border-white/10 bg-[#0a0f0d]/70 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-[calc(var(--dock-offset)+1.5rem)] sm:right-6 sm:w-[26rem]"
    >
      <h2 className="text-base font-semibold tracking-tight text-white">Your cookie choices</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
        ReflectHQ always uses essential storage to keep you signed in and remember your workspace. You decide whether it
        also remembers preferences like your theme.
      </p>
      <dl className="mt-3 space-y-1.5 text-xs leading-relaxed text-zinc-400">
        <div>
          <dt className="inline font-medium text-zinc-200">Essential only: </dt>
          <dd className="inline">sign-in, workspace and your saved theme.</dd>
        </div>
        <div>
          <dt className="inline font-medium text-zinc-200">Reject all: </dt>
          <dd className="inline">sign-in and workspace only. Your theme is not remembered.</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => decide('rejected')} className={buttonStyles('ghost', 'sm')}>
          Reject All
        </button>
        <button type="button" onClick={() => decide('essential')} className={buttonStyles('outline', 'sm')}>
          Essential Only
        </button>
        <button type="button" onClick={() => decide('all')} className={buttonStyles('primary', 'sm')}>
          Accept All
        </button>
      </div>
    </section>
  );
}
