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
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    const idx = options.findIndex((o) => o.value === value);
    if (idx >= 0) {
      setHighlightedIndex(idx);
    }
  }, [value, options]);

  useEffect(() => {
    if (!open) return;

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

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectAt = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || options.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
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
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={handleButtonKeyDown}
        className="wf-input-row w-full justify-between px-[18px] text-left disabled:opacity-55"
      >
        <span className="truncate pr-3 text-[15px] font-medium text-[#1B1814]">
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
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.18, ease: WF_EASE }}
            className="wf-surface-lifted absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-[280px] overflow-y-auto rounded-[22px] border border-[rgba(27,24,20,0.12)] bg-[#FFF4E6] p-[10px]"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectAt(idx);
                  }}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[12px] px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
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
