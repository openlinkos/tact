import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type SegmentedControlSize = 'xs' | 'sm' | 'md';
export type SegmentedControlShape = 'control' | 'pill';
export type SegmentedControlTone = 'neutral' | 'accent' | 'danger';

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  count?: number | string;
  ariaLabel?: string;
  disabled?: boolean;
  tone?: SegmentedControlTone;
}

export interface SegmentedControlProps<T extends string = string> {
  options: readonly SegmentedControlOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** Convenience alias for `onValueChange`. */
  onChange?: (value: T) => void;
  ariaLabel?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  size?: SegmentedControlSize;
  shape?: SegmentedControlShape;
  equalWidth?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  thumbClassName?: string;
}

const ITEM_SIZE_CLASSES: Record<SegmentedControlSize, string> = {
  xs: 'h-[calc(var(--ol-size-control-xs)-2px)] px-2.5 text-xs gap-1',
  sm: 'h-[var(--ol-size-control-sm)] px-3 text-xs gap-1.5',
  md: 'h-[var(--ol-size-control-md)] px-3.5 text-sm gap-1.5',
};

/**
 * Accessible 2–5 option mutually exclusive mode toggle (`role="radiogroup"` + `role="radio"`).
 * - Neutral elevated sliding thumb in both Light and Dark modes (zero glowing blue active pill).
 * - Strict concentric corner subtraction (`R_inner = max(0, R_outer - pad)`).
 * - Pure GPU compositor `transform: translate3d(...)` sliding thumb (compositor-only transitions).
 * - CSS-only adaptive inner dividers, `document.fonts.ready` + per-item `ResizeObserver`, RTL arrow reversal.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  onChange,
  ariaLabel,
  'aria-label': ariaLabelProp,
  'aria-labelledby': ariaLabelledBy,
  size = 'sm',
  shape = 'pill',
  equalWidth = false,
  disabled = false,
  id,
  className,
  thumbClassName,
}: SegmentedControlProps<T>) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(
    () => defaultValue ?? options.find((opt) => !opt.disabled)?.value ?? options[0]?.value,
  );
  const currentValue = isControlled ? value : uncontrolledValue;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const readyRafRef = useRef<number>(0);

  useEffect(() => {
    const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
      ?.NODE_ENV;
    if (nodeEnv === 'development' && (options.length < 2 || options.length > 5)) {
      console.warn(
        `SegmentedControl expects 2–5 mutually exclusive options (received ${options.length}). Use Select, Combobox, or Tabs for larger option sets.`,
      );
    }
  }, [options.length]);

  const activeOption = options.find((opt) => opt.value === currentValue);
  const activeTone: SegmentedControlTone = activeOption?.tone === 'danger' ? 'danger' : 'neutral';
  const optionsSig = options
    .map(
      (opt) =>
        `${opt.value}:${typeof opt.label === 'string' || typeof opt.label === 'number' ? opt.label : ''}:${opt.count ?? ''}`,
    )
    .join('|');

  const syncThumb = useCallback(
    (instant: boolean) => {
      void optionsSig;
      const containerEl = containerRef.current;
      const thumbEl = thumbRef.current;
      const btn = currentValue !== undefined ? btnRefs.current.get(currentValue) : undefined;

      if (!containerEl || !thumbEl || !btn) {
        if (thumbEl) {
          delete thumbEl.dataset.ready;
        }
        return;
      }

      const containerRect = containerEl.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const scaleX =
        containerEl.offsetWidth > 0 ? containerRect.width / containerEl.offsetWidth : 1;
      const scaleY =
        containerEl.offsetHeight > 0 ? containerRect.height / containerEl.offsetHeight : 1;
      const safeScaleX = Number.isFinite(scaleX) && scaleX > 0.01 ? scaleX : 1;
      const safeScaleY = Number.isFinite(scaleY) && scaleY > 0.01 ? scaleY : 1;

      const x = (btnRect.left - containerRect.left) / safeScaleX - containerEl.clientLeft;
      const y = (btnRect.top - containerRect.top) / safeScaleY - containerEl.clientTop;
      const w = btnRect.width / safeScaleX;
      const h = btnRect.height / safeScaleY;

      if (w <= 0 || h <= 0) return;

      if (instant) {
        thumbEl.dataset.animate = 'false';
      }

      thumbEl.style.setProperty('--ol-thumb-x', `${x}px`);
      thumbEl.style.setProperty('--ol-thumb-y', `${y}px`);
      thumbEl.style.setProperty('--ol-thumb-w', `${w}px`);
      thumbEl.style.setProperty('--ol-thumb-h', `${h}px`);

      if (thumbEl.dataset.ready !== 'true' || instant) {
        thumbEl.dataset.ready = 'true';
        if (readyRafRef.current) {
          window.cancelAnimationFrame(readyRafRef.current);
        }
        readyRafRef.current = window.requestAnimationFrame(() => {
          readyRafRef.current = 0;
          if (thumbRef.current) {
            thumbRef.current.dataset.animate = 'true';
          }
        });
      }
    },
    [currentValue, optionsSig],
  );

  useLayoutEffect(() => {
    syncThumb(false);
  }, [syncThumb]);

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;
    let disposed = false;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncThumb(true);
          })
        : null;

    if (ro) {
      ro.observe(containerEl);
      for (const btn of btnRefs.current.values()) {
        ro.observe(btn);
      }
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          syncThumb(true);
        }
      });
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      if (readyRafRef.current) {
        window.cancelAnimationFrame(readyRafRef.current);
        readyRafRef.current = 0;
      }
    };
  }, [syncThumb]);

  const selectValue = useCallback(
    (next: T) => {
      if (disabled) return;
      const target = options.find((opt) => opt.value === next);
      if (!target || target.disabled) return;
      if (next === currentValue) return;
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
      onChange?.(next);
    },
    [disabled, options, currentValue, isControlled, onValueChange, onChange],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (disabled || options.length === 0) return;

    const enabledIndices: number[] = [];
    for (let i = 0; i < options.length; i += 1) {
      if (!options[i]?.disabled) enabledIndices.push(i);
    }
    if (enabledIndices.length === 0) return;

    const containerEl = containerRef.current;
    const isRtl =
      typeof window !== 'undefined' &&
      containerEl !== null &&
      window.getComputedStyle(containerEl).direction === 'rtl';

    const currentEnabledPos = enabledIndices.indexOf(currentIndex);
    const basePos = currentEnabledPos === -1 ? 0 : currentEnabledPos;
    let nextEnabledPos = -1;

    if (event.key === 'ArrowRight') {
      nextEnabledPos = isRtl
        ? (basePos - 1 + enabledIndices.length) % enabledIndices.length
        : (basePos + 1) % enabledIndices.length;
    } else if (event.key === 'ArrowLeft') {
      nextEnabledPos = isRtl
        ? (basePos + 1) % enabledIndices.length
        : (basePos - 1 + enabledIndices.length) % enabledIndices.length;
    } else if (event.key === 'ArrowDown') {
      nextEnabledPos = (basePos + 1) % enabledIndices.length;
    } else if (event.key === 'ArrowUp') {
      nextEnabledPos = (basePos - 1 + enabledIndices.length) % enabledIndices.length;
    } else if (event.key === 'Home') {
      nextEnabledPos = 0;
    } else if (event.key === 'End') {
      nextEnabledPos = enabledIndices.length - 1;
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      const opt = options[currentIndex];
      if (opt && !opt.disabled) {
        selectValue(opt.value);
      }
      return;
    } else {
      return;
    }

    event.preventDefault();
    const targetIdx = enabledIndices[nextEnabledPos];
    if (targetIdx === undefined) return;
    const targetOpt = options[targetIdx];
    if (!targetOpt) return;
    btnRefs.current.get(targetOpt.value)?.focus();
    selectValue(targetOpt.value);
  };

  const firstEnabledValue = options.find((opt) => !opt.disabled)?.value;
  const hasActiveEnabled = options.some((opt) => opt.value === currentValue && !opt.disabled);
  const resolvedAriaLabel = ariaLabel ?? ariaLabelProp;

  return (
    <div
      ref={containerRef}
      id={id}
      role="radiogroup"
      aria-label={resolvedAriaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-disabled={disabled || undefined}
      data-shape={shape}
      data-equal-width={equalWidth ? 'true' : undefined}
      data-ol-radius={shape === 'control' ? 'control' : undefined}
      data-ol-inset={shape === 'control' ? '0-5' : undefined}
      className={cn(
        'ol-well-segmented ol-segmented-root relative flex-nowrap items-center select-none',
        equalWidth ? 'inline-grid auto-cols-fr grid-flow-col' : 'inline-flex',
        shape === 'pill' ? 'rounded-full p-0.5' : 'ol-concentric-parent',
        disabled && 'opacity-60',
        className,
      )}
    >
      <span
        ref={thumbRef}
        aria-hidden="true"
        data-tone={activeTone}
        data-animate="false"
        className={cn(
          'ol-segmented-thumb pointer-events-none absolute top-0 left-0 z-0',
          shape === 'pill' ? 'rounded-full' : 'ol-concentric-child',
          thumbClassName,
        )}
      />

      {options.map((opt, idx) => {
        const active = opt.value === currentValue;
        const itemDisabled = disabled || Boolean(opt.disabled);
        const isTabStop =
          !itemDisabled && (active || (!hasActiveEnabled && opt.value === firstEnabledValue));

        return (
          /* biome-ignore lint/a11y/useSemanticElements: WAI-ARIA radiogroup segmented control uses native button[role="radio"] per HIG */
          <button
            key={opt.value}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.value, el);
              else btnRefs.current.delete(opt.value);
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.ariaLabel}
            disabled={itemDisabled}
            data-active={active ? '' : undefined}
            data-tone={opt.tone ?? 'neutral'}
            tabIndex={isTabStop ? 0 : -1}
            onClick={() => selectValue(opt.value)}
            onKeyDown={(event) => handleKeyDown(event, idx)}
            className={cn(
              'ol-segmented-item relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center leading-none font-medium tracking-[-0.005em] whitespace-nowrap text-fg-muted outline-none',
              'transition-colors duration-[var(--ol-duration-fast)] ease-standard',
              'hover:text-fg focus-visible:-outline-offset-2',
              active && (opt.tone === 'danger' ? 'text-danger-text' : 'text-fg'),
              'disabled:pointer-events-none disabled:opacity-45',
              shape === 'pill' ? 'rounded-full' : 'ol-concentric-child',
              ITEM_SIZE_CLASSES[size],
            )}
          >
            {idx > 0 && <span aria-hidden="true" className="ol-segmented-divider" />}
            {opt.icon !== undefined && opt.icon !== null && (
              <span
                aria-hidden="true"
                className="inline-flex shrink-0 items-center [&_svg]:size-3.5"
              >
                {opt.icon}
              </span>
            )}
            <span className="inline-flex items-center">{opt.label}</span>
            {opt.count !== undefined && (
              <span className="text-[11px] leading-none text-fg-subtle tabular-nums">
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
