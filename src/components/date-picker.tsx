'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Popover, useFormReset } from '@/components/popover';
import { ChevronDown, dayChipStyles, pressable } from '@/components/ui';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  WEEKDAY_NARROW,
  addMonths,
  addYears,
  dayOf,
  isoFrom,
  monthGrid,
  monthKey,
  monthOf,
  startOfWeek,
  yearOf,
} from '@/lib/calendar';
import { addDays, cn, firstOfMonth, formatLongDate, isValidISODate } from '@/lib/utils';

type Mode = 'days' | 'months' | 'years';

const SIZE = { sm: 'h-11 px-4 sm:h-9', md: 'h-11 px-4 sm:h-10' } as const;

const formatMedium = (iso: string) => `${MONTH_SHORT[monthOf(iso) - 1]} ${dayOf(iso)}, ${yearOf(iso)}`;

function localToday(): string {
  const now = new Date();
  return isoFrom(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

const navButton =
  'inline-flex size-11 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-30 sm:size-8';
const footerButton =
  'min-h-11 rounded-full px-4 py-1.5 text-sm font-medium text-zinc-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-30 sm:min-h-0 sm:px-3 sm:text-xs';

function pickStyles(selected: boolean, current: boolean) {
  return cn(
    'h-11 rounded-full text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-10',
    pressable,
    selected
      ? 'bg-primary text-primary-foreground hover:brightness-110'
      : cn('hover:bg-white/[0.1]', current ? 'text-primary ring-1 ring-primary/50' : 'text-zinc-200'),
  );
}

/**
 * Date field with the app's own calendar popover (days, months and years panes). Submits an ISO
 * "YYYY-MM-DD" through a hidden input when given a `name`. Controlled (`value` + `onChange`) or uncontrolled.
 * Keyboard: Arrow keys move by day or week, PageUp/PageDown by month (Shift for year), Home/End within the week.
 */
export function DatePicker({
  id,
  name,
  value,
  defaultValue = '',
  onChange,
  min,
  max,
  today,
  placeholder = 'Select date',
  size = 'md',
  block = true,
  align = 'start',
  disabled = false,
  className,
  'aria-label': ariaLabel,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  /** Overrides what "Today" means (defaults to the browser's local date). */
  today?: string;
  placeholder?: string;
  size?: keyof typeof SIZE;
  block?: boolean;
  align?: 'start' | 'end';
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? value : inner;
  const selected = isValidISODate(current) ? current : '';

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('days');
  const [cursor, setCursor] = useState(''); // first day of the month being shown
  const [focusIso, setFocusIso] = useState(''); // the one day that is reachable with Tab
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);

  useFormReset(triggerRef, () => {
    if (!controlled) setInner(defaultValue);
    setOpen(false);
  });

  const todayIso = open ? (today ?? localToday()) : '';
  const isOff = (iso: string) => Boolean((min && iso < min) || (max && iso > max));

  function openPicker() {
    if (disabled) return;
    const base = selected || today || localToday();
    setCursor(firstOfMonth(base));
    setFocusIso(base);
    setMode('days');
    focusPending.current = true;
    setOpen(true);
  }

  function close(refocus = false) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function pick(iso: string) {
    if (isOff(iso)) return;
    if (!controlled) setInner(iso);
    onChange?.(iso);
    close(true);
  }

  function moveFocus(iso: string) {
    focusPending.current = true;
    setFocusIso(iso);
    setCursor(firstOfMonth(iso));
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: string | null = null;
    if (event.key in steps) next = addDays(focusIso, steps[event.key] as number);
    else if (event.key === 'PageUp') next = addMonths(focusIso, event.shiftKey ? -12 : -1);
    else if (event.key === 'PageDown') next = addMonths(focusIso, event.shiftKey ? 12 : 1);
    else if (event.key === 'Home') next = startOfWeek(focusIso);
    else if (event.key === 'End') next = addDays(startOfWeek(focusIso), 6);
    if (next) {
      event.preventDefault();
      moveFocus(next);
    }
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    // Keep a surrounding modal from also closing on this Escape.
    event.nativeEvent.stopImmediatePropagation();
    close(true);
  }

  const cells = useMemo(() => (open && cursor ? monthGrid(cursor) : []), [open, cursor]);
  const tabIso = cursor && monthKey(focusIso) === monthKey(cursor) ? focusIso : cursor;
  const yearStart = cursor ? yearOf(cursor) - 5 : 0;

  return (
    <>
      {name && <input type="hidden" name={name} value={selected} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close() : openPicker())}
        onKeyDown={(event) => {
          if (!open && event.key === 'ArrowDown') {
            event.preventDefault();
            openPicker();
          }
        }}
        className={cn(
          'inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] text-sm font-medium text-white',
          'hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:pointer-events-none disabled:opacity-60',
          pressable,
          SIZE[size],
          block ? 'w-full' : '',
          open && 'border-primary/50 bg-white/[0.09] ring-4 ring-primary/15',
          className,
        )}
      >
        <svg viewBox="0 0 20 20" className="size-4 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="12" rx="3" />
          <path d="M3 8.5h14M7 3v3M13 3v3" strokeLinecap="round" />
        </svg>
        <span className={cn('flex-1 truncate text-left', !selected && 'font-normal text-zinc-500')}>
          {selected ? formatMedium(selected) : placeholder}
        </span>
        <ChevronDown className={cn('size-3.5 shrink-0 text-zinc-400 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      <Popover
        open={open}
        anchorRef={triggerRef}
        onClose={() => close()}
        align={align}
        matchWidth={false}
        minWidth={304}
        maxHeight={440}
        preferredHeight={400}
        panelRef={panelRef}
        role="dialog"
        label="Choose a date"
      >
        <div onKeyDown={onPanelKeyDown} className="p-3">
          {mode === 'days' && cursor && (
            <>
              <div className="flex items-center justify-between pb-2">
                <button type="button" aria-label="Previous month" onClick={() => setCursor(addMonths(cursor, -1))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode('months')}
                  className={cn('inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:h-8 text-white hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40', pressable)}
                >
                  {MONTH_NAMES[monthOf(cursor) - 1]} {yearOf(cursor)}
                  <ChevronDown className="size-3 text-zinc-400" />
                </button>
                <button type="button" aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 -rotate-90" />
                </button>
              </div>

              <div role="group" aria-label={`${MONTH_NAMES[monthOf(cursor) - 1]} ${yearOf(cursor)}`} onKeyDown={onGridKeyDown}>
                <div className="grid grid-cols-7 text-center text-xs font-medium text-zinc-500">
                  {WEEKDAY_NARROW.map((label, index) => (
                    <span key={index} className="py-1.5">
                      {label}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-y-0.5">
                  {cells.map((iso) => (
                    <div key={iso} className="flex justify-center">
                      <button
                        type="button"
                        tabIndex={iso === tabIso ? 0 : -1}
                        disabled={isOff(iso)}
                        aria-label={formatLongDate(iso)}
                        aria-pressed={iso === selected}
                        aria-current={iso === todayIso ? 'date' : undefined}
                        ref={(element) => {
                          if (element && focusPending.current && iso === focusIso) {
                            focusPending.current = false;
                            element.focus();
                          }
                        }}
                        onClick={() => pick(iso)}
                        className={cn(
                          dayChipStyles({
                            size: 'lg',
                            isSelected: iso === selected,
                            isToday: iso === todayIso,
                            muted: monthKey(iso) !== monthKey(cursor),
                            interactive: true,
                          }),
                          'disabled:pointer-events-none disabled:opacity-30',
                        )}
                      >
                        {dayOf(iso)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'months' && cursor && (
            <>
              <div className="flex items-center justify-between pb-2">
                <button type="button" aria-label="Previous year" onClick={() => setCursor(addYears(cursor, -1))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode('years')}
                  className={cn('inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:h-8 text-white hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40', pressable)}
                >
                  {yearOf(cursor)}
                  <ChevronDown className="size-3 text-zinc-400" />
                </button>
                <button type="button" aria-label="Next year" onClick={() => setCursor(addYears(cursor, 1))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 -rotate-90" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_SHORT.map((label, index) => {
                  const month = index + 1;
                  const isSelected = Boolean(selected) && yearOf(selected) === yearOf(cursor) && monthOf(selected) === month;
                  const isCurrent = yearOf(todayIso) === yearOf(cursor) && monthOf(todayIso) === month;
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-label={`${MONTH_NAMES[index]} ${yearOf(cursor)}`}
                      onClick={() => {
                        setCursor(isoFrom(yearOf(cursor), month, 1));
                        setMode('days');
                      }}
                      className={pickStyles(isSelected, isCurrent)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {mode === 'years' && cursor && (
            <>
              <div className="flex items-center justify-between pb-2">
                <button type="button" aria-label="Earlier years" onClick={() => setCursor(addYears(cursor, -12))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 rotate-90" />
                </button>
                <span className="text-sm font-semibold text-white tabular-nums">
                  {yearStart} – {yearStart + 11}
                </span>
                <button type="button" aria-label="Later years" onClick={() => setCursor(addYears(cursor, 12))} className={cn(navButton, pressable)}>
                  <ChevronDown className="size-4 -rotate-90" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 12 }, (_, index) => yearStart + index).map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setCursor(isoFrom(year, monthOf(cursor), 1));
                      setMode('months');
                    }}
                    className={cn(pickStyles(Boolean(selected) && yearOf(selected) === year, yearOf(todayIso) === year), 'tabular-nums')}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="mt-2 flex items-center justify-between border-t border-white/[0.08] pt-2">
            <button type="button" disabled={!todayIso || isOff(todayIso)} onClick={() => pick(todayIso)} className={cn(footerButton, pressable)}>
              Today
            </button>
            <button type="button" onClick={() => close(true)} className={cn(footerButton, pressable)}>
              Close
            </button>
          </div>
        </div>
      </Popover>
    </>
  );
}
