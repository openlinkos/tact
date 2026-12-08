import type { ReactNode } from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}

export interface SlidingSegmentedTrackProps<T extends string> {
  ariaLabel: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  buttonClassName?: string;
  className?: string;
  equalWidth?: boolean;
  size?: 'xs' | 'sm' | 'md';
}

/**
 * Thin adapter over `@/components/ui/segmented-control` (v3 neutral elevated thumb).
 * Keeps legacy prop shape working with zero duplicate measurement or glowing dark pills.
 */
export function SlidingSegmentedTrack<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  className,
  equalWidth = false,
  size = 'xs',
}: SlidingSegmentedTrackProps<T>) {
  return (
    <SegmentedControl
      ariaLabel={ariaLabel}
      value={value}
      onValueChange={onChange}
      size={size}
      equalWidth={equalWidth}
      className={className}
      options={options.map((opt) => ({
        value: opt.value,
        label: opt.label,
        ariaLabel: opt.ariaLabel,
      }))}
    />
  );
}
