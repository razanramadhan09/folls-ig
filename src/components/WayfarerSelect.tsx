import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDownIcon, FourPointStar } from './WayfarerIcons';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

export interface WayfarerSelectOption {
  value: string;
  label: string;
}

interface WayfarerSelectProps {
  id: string;
  labelId: string;
  value: string;
  options: WayfarerSelectOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function WayfarerSelect({
  id,
  labelId,
  value,
  options,
  disabled = false,
  onChange,
}: WayfarerSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const listboxId = useId();

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  const updatePlacement = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estimatedMenuHeight = Math.min(296, Math.max(120, options.length * 48 + 24));
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow);
  };

  useEffect(() => {
    const idx = options.findIndex((o) => o.value === value);
    if (idx >= 0) {
      setHighlightedIndex(idx);
    }
  }, [value, options]);

  useEffect(() => {
    if (!open) return;

    updatePlacement();

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      updatePlacement();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, { passive: true });
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  const selectAt = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const openMenu = () => {
    updatePlacement();
    setOpen(true);
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || options.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setHighlightedIndex(options.length - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      selectAt(highlightedIndex);
    }
  };

  const activeDescendantId =
    open && options[highlightedIndex] ? `${listboxId}-opt-${highlightedIndex}` : undefined;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeDescendantId}
        onClick={() => {
          if (disabled) return;
          if (open) setOpen(false);
          else openMenu();
        }}
        onKeyDown={handleButtonKeyDown}
        className="wf-input-row w-full justify-between px-[1.125rem] text-left disabled:opacity-55"
      >
        <span className="truncate pr-3 text-[0.9375rem] font-medium text-[#1B1814]">
          {selectedOption?.label ?? ''}
        </span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-[#1B1814] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        >
          <ChevronDownIcon />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            data-lenis-prevent
            initial={{ opacity: 0, y: openUpward ? 6 : -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.985 }}
            transition={{ duration: 0.18, ease: WF_EASE }}
            className={`wf-surface-lifted wf-scroll absolute left-0 right-0 z-30 max-h-[min(280px,45dvh)] overflow-y-auto overscroll-contain rounded-[22px] border border-[var(--wf-control-border)] bg-[#FFF4E6] p-[10px] ${
              openUpward ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+8px)]'
            }`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={opt.value}
                  id={`${listboxId}-opt-${idx}`}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectAt(idx);
                  }}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[12px] px-3.5 py-2.5 text-[0.9375rem] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#1B1814] text-[#FFF4E6]'
                      : isHighlighted
                        ? 'bg-[#F4EBDD] text-[#1B1814]'
                        : 'text-[#1B1814] hover:bg-[#F4EBDD]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <FourPointStar size={8} className="bg-[#E9A779]" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
