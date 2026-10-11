'use client';

import { useRef } from 'react';
import { Chip } from '@/components/ui';
import { gsap, useGSAP } from '@/lib/gsap';

/** A sample day and its summary. Plays one staggered reveal on load. */
export function DayPreview() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power2.out' } })
          .from('[data-step]', { opacity: 0, y: 18, duration: 0.5, stagger: 0.14, clearProps: 'opacity,transform' }, 0.15);
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="w-full max-w-xl space-y-3" aria-label="Sample diary day and summary">
      <p data-step className="text-sm text-muted-foreground">
        Sample day: Friday, October 9
      </p>

      <article data-step className="rounded-2xl border border-border border-l-4 border-l-amber-400 bg-card p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Chip tone="amber">Official</Chip>
          <Chip tone="outline">Backend</Chip>
        </div>
        <p className="font-serif leading-relaxed">
          Moved the invoice export onto a queue. The slowest requests dropped from 9 seconds to under 2.
          Still needed: a retry policy for failed exports.
        </p>
      </article>

      <article data-step className="rounded-2xl border border-border border-l-4 border-l-cyan-400 bg-card p-4">
        <div className="mb-2">
          <Chip tone="cyan">Personal</Chip>
        </div>
        <p className="font-serif leading-relaxed">
          Walked before standup and it helped. Want to write for ten minutes each evening instead of scrolling.
        </p>
      </article>

      <section data-step className="rounded-3xl bg-white/[0.05] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Summary of Oct 2 to Oct 9, Backend</h2>
          <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs tabular-nums text-muted-foreground">
            1,516 tokens
          </span>
        </div>
        <dl className="space-y-2 text-sm leading-relaxed">
          <div>
            <dt className="font-semibold">Accomplishments</dt>
            <dd className="text-muted-foreground">Invoice export now runs in a queue and no longer times out.</dd>
          </div>
          <div>
            <dt className="font-semibold">Ongoing tasks</dt>
            <dd className="text-muted-foreground">Retry policy for failed exports.</dd>
          </div>
          <div>
            <dt className="font-semibold">Blockers</dt>
            <dd className="text-muted-foreground">Waiting on a larger staging database quota.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
