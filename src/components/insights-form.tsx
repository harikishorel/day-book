'use client';

import { useActionState, useState } from 'react';
import { runSummary, type SummaryState } from '@/app/(protected)/insights/actions';
import { Markdown } from '@/components/markdown';
import { SubmitButton } from '@/components/submit-button';
import { Button, FieldError, FormNotice, inputStyles, labelStyles, textareaStyles } from '@/components/ui';
import { NO_ENTRIES_MESSAGE } from '@/lib/messages';
import { addDays, firstOfMonth, formatNumber, formatShortDate } from '@/lib/utils';

type Props = {
  today: string;
  workspaceLabel: string;
  isOfficial: boolean;
  moduleSuggestions: string[];
};

/** Splits "## Heading" sections so each becomes its own card. */
function toSections(text: string): Array<{ title: string; body: string }> {
  const parts = text.split(/^##\s+/m);
  const sections: Array<{ title: string; body: string }> = [];
  const intro = (parts.shift() ?? '').trim();
  if (intro) sections.push({ title: 'Summary', body: intro });
  for (const part of parts) {
    const [heading = '', ...rest] = part.split('\n');
    sections.push({ title: heading.trim() || 'Summary', body: rest.join('\n').trim() });
  }
  return sections;
}

export function InsightsForm({ today, workspaceLabel, isOfficial, moduleSuggestions }: Props) {
  const [state, formAction] = useActionState<SummaryState, FormData>(runSummary, {});
  const [startDate, setStartDate] = useState(addDays(today, -6));
  const [endDate, setEndDate] = useState(today);
  const [query, setQuery] = useState('');

  const presets = [
    { label: 'Last 7 days', start: addDays(today, -6) },
    { label: 'Last 30 days', start: addDays(today, -29) },
    { label: 'This month', start: firstOfMonth(today) },
  ];

  const result = state.result;
  const isEmpty = result?.text === NO_ENTRIES_MESSAGE;

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <form action={formAction} className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => {
                setStartDate(preset.start);
                setEndDate(today);
              }}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="start-date" className={labelStyles}>
              From
            </label>
            <input
              id="start-date"
              name="startDate"
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={inputStyles}
            />
            <FieldError>{state.fieldErrors?.startDate}</FieldError>
          </div>
          <div>
            <label htmlFor="end-date" className={labelStyles}>
              To
            </label>
            <input
              id="end-date"
              name="endDate"
              type="date"
              required
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className={inputStyles}
            />
            <FieldError>{state.fieldErrors?.endDate}</FieldError>
          </div>
        </div>

        {isOfficial && (
          <div>
            <label htmlFor="insight-module" className={labelStyles}>
              Module <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="insight-module"
              name="moduleName"
              list="insight-module-options"
              maxLength={100}
              placeholder="All modules"
              className={inputStyles}
            />
            <datalist id="insight-module-options">
              {moduleSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        )}

        <div>
          <label htmlFor="insight-query" className={labelStyles}>
            Question <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <textarea
            id="insight-query"
            name="query"
            rows={4}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What did I ship for the billing project, and what is still open?"
            className={textareaStyles}
          />
          <FieldError>{state.fieldErrors?.query}</FieldError>
        </div>

        <FormNotice tone="error">{state.error}</FormNotice>

        <div className="space-y-2">
          <SubmitButton pendingLabel="Summarizing…" className="w-full">
            Summarize
          </SubmitButton>
          <p className="text-sm text-muted-foreground">Uses entries from {workspaceLabel}.</p>
        </div>
      </form>

      <section aria-live="polite" className="min-w-0 space-y-4">
        {!result && (
          <div className="rounded-3xl border border-dashed border-white/[0.12] bg-white/[0.02] p-8">
            <h2 className="text-lg font-semibold">Pick a range to summarize</h2>
            <p className="mt-1 max-w-md text-muted-foreground">
              You will get accomplishments, ongoing tasks and blockers. Add a question to focus the answer.
            </p>
          </div>
        )}

        {result && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">
                {formatShortDate(result.startDate)} to {formatShortDate(result.endDate)}
              </span>
              <span className="text-muted-foreground">
                {result.workspaceLabel}, {result.entryCount} {result.entryCount === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {isEmpty ? (
              <div className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-6">
                <p>{result.text}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a wider range, or switch workspace in the header.
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {toSections(result.text).map((section, index) => (
                    <article
                      key={`${section.title}-${index}`}
                      className="rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.36)] p-5 first:md:col-span-2"
                    >
                      <h2 className="mb-2 font-semibold">{section.title}</h2>
                      <Markdown size="sm">{section.body || 'None noted.'}</Markdown>
                    </article>
                  ))}
                </div>

                {result.usage && (
                  <ul aria-label="Token usage" className="flex flex-wrap gap-2 text-xs tabular-nums">
                    <Badge label="Prompt" value={formatNumber(result.usage.promptTokens)} />
                    <Badge label="Completion" value={formatNumber(result.usage.completionTokens)} />
                    <Badge label="Total tokens" value={formatNumber(result.usage.totalTokens)} strong />
                    {result.executionTimeMs !== null && (
                      <Badge label="Time" value={`${(result.executionTimeMs / 1000).toFixed(1)} s`} />
                    )}
                    {result.model && <Badge label="Model" value={result.model} />}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Badge({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <li
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
        strong ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-muted-foreground'
      }`}
    >
      <span>{label}</span>
      <span className="font-semibold text-foreground">{value}</span>
    </li>
  );
}
