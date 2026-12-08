import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type BeatStatus = 'up' | 'down' | 'pending' | 'maintenance' | 'unknown';

export interface Beat {
  status: BeatStatus;
  time: string;
  tip?: string;
}

export interface HeartbeatBarProps {
  beats: readonly Beat[];
  maxBars?: number;
  label?: string;
  statusLabels?: Partial<Record<BeatStatus, string>>;
  className?: string;
}

const BAR_WIDTH = 5;
const BAR_GAP = 3;

const STATUS_COLOR: Record<BeatStatus | 'none', string> = {
  up: 'bg-success-solid/90 hover:bg-success-solid',
  down: 'bg-danger-solid',
  pending: 'bg-warning-solid',
  maintenance: 'bg-info-solid',
  unknown: 'bg-fill-active',
  none: 'bg-border',
};

const DEFAULT_STATUS_LABELS: Record<BeatStatus, string> = {
  up: 'Up',
  down: 'Down',
  pending: 'Pending',
  maintenance: 'Maintenance',
  unknown: 'Unknown',
};

export function HeartbeatBar({
  beats,
  maxBars = 48,
  label = 'Service heartbeat history',
  statusLabels,
  className,
}: HeartbeatBarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const beatRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const [fit, setFit] = useState(Math.min(maxBars, 32));
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateFit = (width: number) => {
      if (width <= 0) return;
      const computed = Math.max(
        1,
        Math.min(maxBars, Math.floor((width + BAR_GAP) / (BAR_WIDTH + BAR_GAP))),
      );
      setFit(computed);
    };

    updateFit(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateFit(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [maxBars]);

  const shown = beats.slice(-fit);
  const padCount = Math.max(0, fit - shown.length);
  const slots: Array<{ beat: Beat | null; slotKey: string }> = [];
  for (let i = 0; i < padCount; i += 1) {
    slots.push({ beat: null, slotKey: `pad-${i}` });
  }
  for (let i = 0; i < shown.length; i += 1) {
    const b = shown[i];
    if (b) {
      slots.push({ beat: b, slotKey: `${b.time}-${i}` });
    }
  }

  const lastSlotIdx = slots.length - 1;
  const rovingIndex =
    activeIndex !== null && activeIndex >= padCount && activeIndex <= lastSlotIdx
      ? activeIndex
      : shown.length > 0
        ? lastSlotIdx
        : -1;

  const focusSlot = (nextIdx: number) => {
    setActiveIndex(nextIdx);
    beatRefs.current.get(nextIdx)?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (shown.length === 0) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const base = activeIndex === null ? lastSlotIdx : activeIndex;
      focusSlot(Math.max(padCount, base - 1));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      const base = activeIndex === null ? padCount : activeIndex;
      focusSlot(Math.min(lastSlotIdx, base + 1));
    } else if (event.key === 'Escape') {
      setActiveIndex(null);
    }
  };

  return (
    <div
      ref={containerRef}
      role="toolbar"
      aria-label={label}
      onMouseLeave={() => setActiveIndex(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setActiveIndex(null);
        }
      }}
      className={cn('relative flex h-7 w-full items-center gap-[3px] outline-none', className)}
    >
      {slots.map(({ beat, slotKey }, idx) => {
        const status = beat ? beat.status : 'none';
        const isActive = activeIndex === idx && beat !== null;
        const edge = idx >= slots.length / 2 ? 'end' : 'start';
        const statusText = beat
          ? (statusLabels?.[beat.status] ?? DEFAULT_STATUS_LABELS[beat.status])
          : '';

        return (
          <div key={slotKey} className="relative flex h-6 w-[5px] shrink-0 items-center">
            {beat ? (
              <button
                ref={(el) => {
                  if (el) beatRefs.current.set(idx, el);
                  else beatRefs.current.delete(idx);
                }}
                type="button"
                tabIndex={rovingIndex === idx ? 0 : -1}
                aria-label={`${statusText} ${beat.time}`}
                data-status={status}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onKeyDown={handleKeyDown}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'block h-6 w-[5px] scale-y-75 rounded-full border-0 p-0 transition-[transform,background-color,box-shadow] duration-[var(--ol-duration-fast)] ease-spring cursor-pointer',
                  STATUS_COLOR[status],
                  isActive && 'scale-y-100 ring-2 ring-focus-ring',
                )}
              />
            ) : (
              <span
                data-status="none"
                className={cn('block h-4.5 w-[5px] rounded-full', STATUS_COLOR.none)}
              />
            )}
            {isActive && beat && (
              <span
                role="tooltip"
                data-edge={edge}
                className={cn(
                  'ol-glass-regular pointer-events-none absolute bottom-full z-[var(--ol-z-dropdown)] mb-2 whitespace-nowrap rounded-control px-2.5 py-1 text-[11px] text-fg',
                  edge === 'end' ? 'right-0' : 'left-0',
                )}
              >
                <span className="font-semibold">{statusText}</span>
                <span className="mx-1.5 text-fg-subtle">·</span>
                <span className="font-mono text-fg-muted tabular-nums">{beat.time}</span>
                {beat.tip && <span className="ml-1.5 text-fg-muted">({beat.tip})</span>}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
