'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Popover, useFormReset } from '@/components/popover';
import { ChevronDown, pressable } from '@/components/ui';
import { cn } from '@/lib/utils';

export type SelectOption = { value: string; label: string; hint?: string; disabled?: boolean };

// Every size keeps 16px of side padding so the chevron sits the same distance from the edge everywhere.
const SIZE = { xs: 'h-11 px-4 sm:h-8', sm: 'h-11 px-4 sm:h-9', md: 'h-11 px-4 sm:h-10' } as const;

/**
 * The single dropdown used everywhere (header workspace switcher, calendar jump, forms, admin).
 * Works controlled (`value` + `onChange`) or uncontrolled (`defaultValue`), and submits through a
 * hidden input when given a `name`, so it drops straight into server-action forms.
 * Keyboard: Arrow keys, Home/End, Enter or Space to choose, Escape to close, type to jump.
 * Hover and keyboard share one highlight, so two rows are never lit at once.
 */
export function Select({
  options,
  value,
  defaultValue = '',
  onChange,
  name,
  id,
  placeholder = 'Select…',
  size = 'md',
  block = false,
  align = 'start',
  menuMinWidth,
  disabled = false,
  footer,
  className,
  'aria-label': ariaLabel,
}: {
  options: ReadonlyArray<SelectOption>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  id?: string;
  placeholder?: string;
  size?: keyof typeof SIZE;
  /** Fill the width of the container. */
  block?: boolean;
  align?: 'start' | 'end';
  menuMinWidth?: number;
  disabled?: boolean;
  footer?: ReactNode;
  className?: string;
  'aria-label'?: string;
}) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? value : inner;
  const selectedIndex = options.findIndex((option) => option.value === current);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const skipNextClick = useRef(false);
  const typeahead = useRef({ text: '', at: 0 });
  const uid = useId();
  const listId = `${uid}-list`;
  const optionId = (index: number) => `${uid}-option-${index}`;

  useFormReset(triggerRef, () => {
    if (!controlled) setInner(defaultValue);
    setOpen(false);
  });

  const close = useCallback(() => setOpen(false), []);

  const findEnabled = (start: number, direction: 1 | -1) => {
    for (let i = start; i >= 0 && i < options.length; i += direction) if (!options[i]?.disabled) return i;
    return -1;
  };

  function openMenu() {
    if (disabled) return;
    setActive(selectedIndex >= 0 ? selectedIndex : findEnabled(0, 1));
    setOpen(true);
  }

  function commit(next: string) {
    if (!controlled) setInner(next);
    onChange?.(next);
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${uid}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, uid]);

  function move(direction: 1 | -1) {
    const next = findEnabled(active + direction, direction);
    if (next >= 0) setActive(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Home':
        event.preventDefault();
        setActive(findEnabled(0, 1));
        break;
      case 'End':
        event.preventDefault();
        setActive(findEnabled(options.length - 1, -1));
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        // Space also fires a click on key-up in some browsers; make sure that click does not reopen the menu.
        skipNextClick.current = event.key === ' ';
        const option = options[active];
        if (option && !option.disabled) commit(option.value);
        else close();
        break;
      }
      case 'Escape':
        event.preventDefault();
        // Keep a surrounding modal from also closing on this Escape.
        event.nativeEvent.stopImmediatePropagation();
        close();
        break;
      case 'Tab':
        close();
        break;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) break;
        const now = Date.now();
        const state = typeahead.current;
        state.text = now - state.at > 600 ? event.key.toLowerCase() : state.text + event.key.toLowerCase();
        state.at = now;
        const from = state.text.length === 1 ? active + 1 : active;
        const order = [...options.keys()];
        const ordered = [...order.slice(Math.max(from, 0)), ...order.slice(0, Math.max(from, 0))];
        const hit = ordered.find((i) => !options[i]?.disabled && options[i]?.label.toLowerCase().startsWith(state.text));
        if (hit !== undefined) setActive(hit);
      }
    }
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          if (skipNextClick.current) {
            skipNextClick.current = false;
            return;
          }
          if (open) close();
          else openMenu();
        }}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => {
          if (event.key === ' ') setTimeout(() => (skipNextClick.current = false), 0);
        }}
        className={cn(
          'inline-flex items-center justify-between gap-2.5 rounded-full border border-white/10 bg-white/[0.05] text-sm font-medium text-white',
          'hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:pointer-events-none disabled:opacity-60',
          pressable,
          SIZE[size],
          block && 'w-full',
          open && 'border-primary/50 bg-white/[0.09] ring-4 ring-primary/15',
          className,
        )}
      >
        <span className={cn('truncate', !selected && 'font-normal text-zinc-500')}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn('size-3.5 shrink-0 text-zinc-400 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      <Popover open={open} anchorRef={triggerRef} onClose={close} align={align} minWidth={menuMinWidth}>
        <ul role="listbox" id={listId} aria-label={ariaLabel} className="py-1.5">
          {options.map((option, index) => {
            const isSelected = option.value === current;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => !option.disabled && setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => !option.disabled && commit(option.value)}
                className={cn(
                  'mx-1.5 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-sm text-white sm:min-h-0',
                  index === active ? 'bg-white/[0.1]' : isSelected && 'bg-primary/10',
                  option.disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                <span className="truncate">{option.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {option.hint && <span className="text-xs text-zinc-400">{option.hint}</span>}
                  {isSelected && (
                    <svg viewBox="0 0 20 20" className="size-4 text-primary" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {footer && <div className="border-t border-white/[0.08] px-4 py-2 text-xs text-zinc-400">{footer}</div>}
      </Popover>
    </>
  );
}
