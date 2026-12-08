import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  small?: boolean;
  inverse?: boolean;
  className?: string;
}

export function BrandMark({ small = false, inverse = false, className }: BrandMarkProps) {
  const strokeWidth = small ? 4.8 : 4;
  const bezelStroke = inverse ? 'stroke-on-brand-panel/30' : 'stroke-fg/20';
  const inkStroke = inverse ? 'stroke-on-brand-panel' : 'stroke-fg';
  const accentFill = inverse ? 'fill-accent-text' : 'fill-accent-solid';

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={cn('shrink-0', className)}>
      <rect
        x="4.5"
        y="4.5"
        width="39"
        height="39"
        rx="11"
        className={bezelStroke}
        strokeWidth="2.4"
      />
      <path
        d="M15 17H33M24 17V33"
        className={inkStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="31" r="3.2" className={accentFill} />
    </svg>
  );
}
