'use client';

import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Popover, useFormReset } from '@/components/popover';
import { ChevronDown, inputStyles } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * Free-text field with a suggestion list (module names). Same look and chevron position as <Select>,
 * but you can also type something new. Replaces <input list> + <datalist>, whose popup the browser draws.
 * Enter picks the highlighted suggestion; with nothing highlighted it submits the form as usual.
 */
export function Combobox({
  id,
  name,
  defaultValue = '',
  suggestions,
  placeholder,
  maxLength,
  className,
  'aria-label': ariaLabel,
}: {
  id?: string;
  name?: string;
  defaultValue?: string;
  suggestions: ReadonlyArray<string>;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  'aria-label'?: string;
}) {
  const [text, setText] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();
  const listId = `${uid}-list`;

  useFormReset(inputRef, () => {
    setText(defaultValue);
    setOpen(false);
  });

  // Typing narrows the list; once the text is exactly a suggestion, show them all again so it is easy to switch.
  const list = useMemo(() => {
    const query = text.trim().toLowerCase();
    if (!query || suggestions.some((item) => item.toLowerCase() === query)) return [...suggestions];
    return suggestions.filter((item) => item.toLowerCase().includes(query));
  }, [text, suggestions]);

  const showList = open && list.length > 0;

  function pick(next: string) {
    setText(next);
    setOpen(false);
    setActive(-1);
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!showList) {
          setOpen(true);
          setActive(0);
        } else setActive((i) => Math.min(i + 1, list.length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!showList) {
          setOpen(true);
          setActive(list.length - 1);
        } else setActive((i) => Math.max(i - 1, 0));
        break;
      case 'Enter': {
        const choice = list[active];
        if (showList && choice !== undefined) {
          event.preventDefault();
          pick(choice);
        }
        break;
      }
      case 'Escape':
        if (open) {
          event.preventDefault();
          event.nativeEvent.stopImmediatePropagation();
          setOpen(false);
        }
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={anchorRef} className="relative w-full">
      <input
        ref={inputRef}
        id={id}
        name={name}
        value={text}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${uid}-option-${active}` : undefined}
        autoComplete="off"
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={cn(inputStyles, suggestions.length > 0 && 'pr-11', className)}
      />
      {suggestions.length > 0 && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Show suggestions"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setOpen((value) => !value);
            setActive(-1);
            inputRef.current?.focus();
          }}
          className="absolute right-[9px] top-1/2 inline-flex size-8 -translate-y-1/2 sm:size-7 items-center justify-center rounded-full text-zinc-400 transition-colors duration-150 hover:bg-white/10 hover:text-white"
        >
          <ChevronDown className={cn('size-3.5 transition-transform duration-200', showList && 'rotate-180')} />
        </button>
      )}

      <Popover open={showList} anchorRef={anchorRef} onClose={() => setOpen(false)}>
        <ul role="listbox" id={listId} className="py-1.5">
          {list.map((item, index) => (
            <li
              key={item}
              id={`${uid}-option-${index}`}
              role="option"
              aria-selected={item === text}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(item)}
              className={cn(
                'mx-1.5 flex min-h-11 cursor-pointer items-center rounded-2xl px-3.5 py-2 text-sm text-white sm:min-h-0',
                index === active ? 'bg-white/[0.1]' : item === text && 'bg-primary/10',
              )}
            >
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ul>
      </Popover>
    </div>
  );
}
