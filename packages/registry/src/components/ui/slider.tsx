import {
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type SliderVariant = 'scrub' | 'track';
export type SliderTone = 'monochrome' | 'accent';

export interface SliderProps {
  label?: ReactNode;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (value: number) => void;
  /** Convenience alias for `onValueChange`. */
  onChange?: (value: number) => void;
  /** High-frequency continuous scrub callback during pointer drag. */
  onScrub?: (value: number) => void;
  formatValue?: (value: number) => string;
  /**
   * Visual presentation:
   * - `'scrub'` (default): 32px hardware filled scrub bar with SVG ticks, 2px grab bar,
   *   left label, and right `tabular-nums` monospace readout.
   * - `'track'`: minimal hairline horizontal track with crisp pill thumb.
   * @default 'scrub'
   */
  variant?: SliderVariant;
  tone?: SliderTone;
  /** Number of interior tick marks along the scrub trough (0 hides ticks). @default 8 */
  ticks?: number;
  disabled?: boolean;
  ariaLabel?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  id?: string;
  className?: string;
}

export type ScrubSliderProps = Omit<SliderProps, 'variant'>;

const SCRUB_VIEW_W = 240;
const SCRUB_VIEW_H = 32;
const TRACK_VIEW_W = 240;
const TRACK_VIEW_H = 24;

function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  const stepStr = step.toString().toLowerCase();
  const expIdx = stepStr.indexOf('e');
  if (expIdx !== -1) {
    const mantissa = stepStr.slice(0, expIdx);
    const exp = Number.parseInt(stepStr.slice(expIdx + 1), 10);
    const dotIdx = mantissa.indexOf('.');
    const fracDigits = dotIdx === -1 ? 0 : mantissa.length - dotIdx - 1;
    return Math.min(20, Math.max(0, fracDigits - exp));
  }
  const dotIdx = stepStr.indexOf('.');
  if (dotIdx === -1) return 0;
  return Math.min(20, stepStr.length - dotIdx - 1);
}

function defaultFormatValue(value: number, step: number): string {
  const precision = getStepPrecision(step);
  if (precision > 0) {
    return value.toFixed(Math.min(4, precision));
  }
  return String(value);
}

function setTextFast(el: HTMLElement | null, next: string): void {
  if (!el) return;
  const first = el.firstChild;
  if (first && first.nodeType === 3) {
    if (first.nodeValue !== next) first.nodeValue = next;
  } else if (el.textContent !== next) {
    el.textContent = next;
  }
}

/**
 * 2026 Hardware Filled Scrub-Bar & Minimal Track Slider (DialKit × React Bits × Libraries.dev).
 * - Strict-CSP compliant: drives SVG `<rect>` geometry attributes (`width`, `x`) directly
 *   with zero inline JSX styles and zero runtime style elements.
 * - Supports pointer capture 1:1 scrubbing, full WAI-ARIA slider keyboard navigation,
 *   and `tabular-nums` monospace readouts.
 */
export function Slider({
  label,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  onChange,
  onScrub,
  formatValue,
  variant = 'scrub',
  tone = 'monochrome',
  ticks = 8,
  disabled = false,
  ariaLabel,
  'aria-label': ariaLabelProp,
  'aria-labelledby': ariaLabelledBy,
  id,
  className,
}: SliderProps) {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin;
  const span = safeMax - safeMin;

  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = useState<number>(() => {
    const init = defaultValue ?? safeMin;
    return Math.max(safeMin, Math.min(safeMax, Number.isFinite(init) ? init : safeMin));
  });

  const rawValue = isControlled ? value : uncontrolled;
  const safeValue = Math.max(
    safeMin,
    Math.min(safeMax, Number.isFinite(rawValue) ? rawValue : safeMin),
  );
  const ratio = span > 0 ? Math.max(0, Math.min(1, (safeValue - safeMin) / span)) : 0;

  const format = useCallback(
    (v: number) => (formatValue ? formatValue(v) : defaultFormatValue(v, step)),
    [formatValue, step],
  );

  const barRef = useRef<HTMLDivElement | null>(null);
  const fillRectRef = useRef<SVGRectElement | null>(null);
  const gripRectRef = useRef<SVGRectElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const isDraggingRef = useRef(false);
  const metricsRef = useRef<{ left: number; width: number }>({ left: 0, width: 240 });

  const quantize = useCallback(
    (clampedRatio: number): number => {
      if (span <= 0) return safeMin;
      const raw = safeMin + clampedRatio * span;
      if (!Number.isFinite(step) || step <= 0) {
        const precision = Math.min(20, Math.max(getStepPrecision(span), 2));
        return Number(Math.max(safeMin, Math.min(safeMax, raw)).toFixed(precision));
      }
      const stepped = Math.round((raw - safeMin) / step) * step + safeMin;
      const precision = Math.min(20, Math.max(getStepPrecision(step), step < 1 ? 2 : 0));
      return Number(Math.max(safeMin, Math.min(safeMax, stepped)).toFixed(precision));
    },
    [safeMax, safeMin, span, step],
  );

  const paintSvgRatio = useCallback(
    (nextRatio: number, displayVal: number) => {
      const r = Math.max(0, Math.min(1, nextRatio));
      if (variant === 'scrub') {
        const fillW = r * SCRUB_VIEW_W;
        const gripX = fillW > 10 ? Math.min(SCRUB_VIEW_W - 6, fillW - 6) : Math.max(3, fillW + 2);
        fillRectRef.current?.setAttribute('width', fillW.toFixed(2));
        gripRectRef.current?.setAttribute('x', gripX.toFixed(2));
      } else {
        const usable = TRACK_VIEW_W - 8;
        const fillW = r * usable + 4;
        const thumbX = r * (TRACK_VIEW_W - 8) + 1;
        fillRectRef.current?.setAttribute('width', fillW.toFixed(2));
        gripRectRef.current?.setAttribute('x', thumbX.toFixed(2));
      }
      setTextFast(readoutRef.current, format(displayVal));
    },
    [format, variant],
  );

  useEffect(() => {
    if (!isDraggingRef.current) {
      paintSvgRatio(ratio, safeValue);
    }
  }, [paintSvgRatio, ratio, safeValue]);

  const commitValue = useCallback(
    (next: number) => {
      if (!isControlled) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
      onChange?.(next);
    },
    [isControlled, onValueChange, onChange],
  );

  const updateFromClientX = useCallback(
    (clientX: number, commit: boolean) => {
      const { left, width } = metricsRef.current;
      if (width <= 0) return;
      const rawRatio = Math.max(0, Math.min(1, (clientX - left) / width));
      const quantized = quantize(rawRatio);
      const displayRatio = span > 0 ? (quantized - safeMin) / span : 0;

      paintSvgRatio(displayRatio, quantized);
      onScrub?.(quantized);

      if (commit) {
        commitValue(quantized);
      }
    },
    [commitValue, onScrub, paintSvgRatio, quantize, safeMin, span],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'mouse') {
      e.preventDefault();
    }
    const el = barRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        metricsRef.current = { left: rect.left, width: rect.width };
      }
      el.dataset.dragging = 'true';
    }
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    isDraggingRef.current = true;
    updateFromClientX(e.clientX, true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || disabled) return;
    updateFromClientX(e.clientX, true);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    isDraggingRef.current = false;
    if (barRef.current) {
      delete barRef.current.dataset.dragging;
    }
    updateFromClientX(e.clientX, true);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const effectiveStep =
      Number.isFinite(step) && step > 0 ? step : span > 0 ? Math.max(span / 20, 1e-6) : 0;
    const precision = Math.min(
      20,
      Math.max(getStepPrecision(effectiveStep), effectiveStep < 1 ? 2 : 0),
    );
    let next = safeValue;

    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(safeMax, Number((safeValue + effectiveStep).toFixed(precision)));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(safeMin, Number((safeValue - effectiveStep).toFixed(precision)));
    } else if (e.key === 'PageUp') {
      next = Math.min(safeMax, Number((safeValue + effectiveStep * 10).toFixed(precision)));
    } else if (e.key === 'PageDown') {
      next = Math.max(safeMin, Number((safeValue - effectiveStep * 10).toFixed(precision)));
    } else if (e.key === 'Home') {
      next = safeMin;
    } else if (e.key === 'End') {
      next = safeMax;
    } else {
      return;
    }

    e.preventDefault();
    commitValue(next);
  };

  const resolvedAriaLabel =
    ariaLabel ?? ariaLabelProp ?? (typeof label === 'string' ? label : undefined);
  const formattedValue = format(safeValue);

  const tickPositions = useMemo(() => {
    const count = Math.max(0, Math.min(24, Math.floor(ticks)));
    if (count === 0) return [];
    const out: number[] = [];
    for (let i = 1; i <= count; i += 1) {
      out.push(Number(((i / (count + 1)) * SCRUB_VIEW_W).toFixed(2)));
    }
    return out;
  }, [ticks]);

  if (variant === 'track') {
    const fillW = Number((ratio * (TRACK_VIEW_W - 8) + 4).toFixed(2));
    const thumbX = Number((ratio * (TRACK_VIEW_W - 8) + 1).toFixed(2));

    return (
      <div
        data-ol-slider-variant="track"
        data-ol-slider-tone={tone}
        className={cn('ol-scrub-slider flex flex-col gap-1.5 select-none', className)}
      >
        {(label !== undefined || formattedValue) && (
          <div className="flex items-center justify-between gap-2 text-xs">
            {label !== undefined && <span className="font-medium text-fg-muted">{label}</span>}
            <span
              ref={readoutRef}
              className="ms-auto font-mono text-xs font-medium text-fg tabular-nums"
            >
              {formattedValue}
            </span>
          </div>
        )}
        <div
          id={id}
          ref={barRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={resolvedAriaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-valuemin={safeMin}
          aria-valuemax={safeMax}
          aria-valuenow={safeValue}
          aria-valuetext={formattedValue}
          aria-disabled={disabled || undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className={cn(
            'relative flex h-6 w-full touch-none items-center rounded-full outline-none',
            disabled ? 'cursor-not-allowed opacity-45' : 'cursor-ew-resize',
          )}
        >
          <svg
            viewBox={`0 0 ${TRACK_VIEW_W} ${TRACK_VIEW_H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="ol-scrub-slider-svg size-full"
          >
            <rect
              x={2}
              y={10}
              width={TRACK_VIEW_W - 4}
              height={4}
              rx={2}
              className="ol-scrub-slider-track-bg"
            />
            <rect
              ref={fillRectRef}
              x={2}
              y={10}
              width={fillW}
              height={4}
              rx={2}
              className="ol-scrub-slider-track-fill"
            />
            <rect
              ref={gripRectRef}
              x={thumbX}
              y={5}
              width={6}
              height={14}
              rx={3}
              className="ol-scrub-slider-track-thumb"
            />
          </svg>
        </div>
      </div>
    );
  }

  const scrubFillW = Number((ratio * SCRUB_VIEW_W).toFixed(2));
  const scrubGripX = Number(
    (scrubFillW > 10
      ? Math.min(SCRUB_VIEW_W - 6, scrubFillW - 6)
      : Math.max(3, scrubFillW + 2)
    ).toFixed(2),
  );

  return (
    <div
      data-ol-slider-variant="scrub"
      data-ol-slider-tone={tone}
      className={cn('ol-scrub-slider flex flex-col select-none', className)}
    >
      <div
        id={id}
        ref={barRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={resolvedAriaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        aria-valuetext={formattedValue}
        aria-disabled={disabled || undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={cn(
          'ol-scrub-slider-bar relative flex h-8 w-full touch-none items-center justify-between px-2.5 outline-none',
          disabled ? 'cursor-not-allowed opacity-45' : 'cursor-ew-resize',
        )}
      >
        <svg
          viewBox={`0 0 ${SCRUB_VIEW_W} ${SCRUB_VIEW_H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="ol-scrub-slider-svg pointer-events-none absolute inset-0 size-full"
        >
          {tickPositions.map((tx) => (
            <rect
              key={`tick-${tx}`}
              x={tx}
              y={13}
              width={1.25}
              height={6}
              rx={0.625}
              className={tx <= scrubFillW ? 'ol-scrub-slider-tick-lit' : 'ol-scrub-slider-tick'}
            />
          ))}
          <rect
            ref={fillRectRef}
            x={0}
            y={0}
            width={scrubFillW}
            height={SCRUB_VIEW_H}
            className="ol-scrub-slider-fill"
          />
          <rect
            ref={gripRectRef}
            x={scrubGripX}
            y={7}
            width={2}
            height={18}
            rx={1}
            className="ol-scrub-slider-grip"
          />
        </svg>

        <span className="pointer-events-none relative z-[1] truncate text-xs font-medium text-fg-muted">
          {label}
        </span>
        <span
          ref={readoutRef}
          className="pointer-events-none relative z-[1] ms-2 shrink-0 font-mono text-xs font-medium text-fg tabular-nums"
        >
          {formattedValue}
        </span>
      </div>
    </div>
  );
}

/**
 * Dedicated alias for the 32px DialKit × React Bits hardware filled scrub-bar slider.
 */
export function ScrubSlider(props: ScrubSliderProps) {
  return <Slider variant="scrub" {...props} />;
}
