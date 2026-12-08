import { SegmentedControl, type SegmentedControlOption } from '@/components/ui/segmented-control';

export interface SlidingTabOption<T extends string> {
  value: T;
  label: string;
  tone?: 'accent' | 'danger';
  disabled?: boolean;
}

export interface SlidingGlassTabsProps<T extends string> {
  options: readonly SlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  equalWidth?: boolean;
  className?: string;
}

/**
 * Backward-compatible adapter over `SegmentedControl`.
 * Preserves existing imports while adhering strictly to the OpenLinkOS v3 HIG:
 * - Semantic radiogroup + radio controls (no orphaned tablist without tabpanels)
 * - Neutral elevated sliding thumb in both Light and Dark modes (zero glowing blue active pill)
 * - GPU compositor `transform: translate3d(...)` sliding thumb (compositor-only transitions)
 * - Zero bold layout shift, native pointer focus behavior, full RTL arrow-key mirroring
 */
export function SlidingGlassTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  equalWidth = false,
  className,
}: SlidingGlassTabsProps<T>) {
  const mappedOptions: readonly SegmentedControlOption<T>[] = options.map((opt) => ({
    value: opt.value,
    label: opt.label,
    tone: opt.tone === 'danger' ? 'danger' : 'neutral',
    disabled: opt.disabled,
  }));

  return (
    <SegmentedControl
      options={mappedOptions}
      value={value}
      onValueChange={onChange}
      ariaLabel={ariaLabel}
      size="md"
      shape="pill"
      equalWidth={equalWidth}
      className={className}
      thumbClassName="ol-sliding-tabs-pill"
    />
  );
}
