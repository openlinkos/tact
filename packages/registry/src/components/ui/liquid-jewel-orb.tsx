import { useId } from 'react';
import { cn } from '@/lib/utils';

export type OpticalAccentId = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';

export interface LiquidJewelOrbProps {
  accent: OpticalAccentId;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  showPedestal?: boolean;
  className?: string;
}

/**
 * Multi-Layer Translucent Liquid Crystal Jewel (6 Flagship OKLCH Accents).
 * - Uses `data-ol-jewel={accent}` CSS custom properties in `openlinkos.css` (zero inline styles).
 * - Concentric rigid-body assembly shares exact O(50,50) center across reticle, halo, and sphere.
 * - `useId()`-scoped SVG gradient IDs prevent multi-instance collisions.
 */
export function LiquidJewelOrb({
  accent,
  size = 'lg',
  active = false,
  showPedestal = true,
  className,
}: LiquidJewelOrbProps) {
  const uid = useId().replace(/:/g, '');
  const arcHiId = `ol-orb-arc-hi-${uid}`;
  const arcLoId = `ol-orb-arc-lo-${uid}`;
  const glintId = `ol-orb-glint-${uid}`;

  if (size === 'sm') {
    return (
      <span
        aria-hidden="true"
        data-ol-jewel={accent}
        className={cn(
          'ol-jewel-orb-sm relative inline-block size-3.5 shrink-0 overflow-hidden rounded-full',
          className,
        )}
      />
    );
  }

  if (size === 'md') {
    return (
      <span
        aria-hidden="true"
        data-ol-jewel={accent}
        className={cn(
          'ol-jewel-orb-md relative inline-block size-4.5 shrink-0 overflow-hidden rounded-full',
          className,
        )}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      data-ol-jewel={accent}
      data-active={active ? 'true' : undefined}
      className={cn('relative flex h-24 w-24 items-center justify-center', className)}
    >
      {showPedestal && (
        <>
          <span className="ol-jewel-pedestal-outer pointer-events-none absolute bottom-0 left-1/2 h-7 w-20 -translate-x-1/2 rounded-full blur-md" />
          <span className="ol-jewel-pedestal-inner pointer-events-none absolute bottom-1 left-1/2 h-2.5 w-10 -translate-x-1/2 rounded-full blur-[3px]" />
        </>
      )}

      <div
        className={cn(
          'ol-jewel-assembly relative flex size-24 items-center justify-center transition-transform duration-500',
          active
            ? '-translate-y-1.5 scale-[1.05]'
            : 'group-hover:-translate-y-1 group-hover:scale-[1.03]',
        )}
      >
        {showPedestal && (
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="ol-jewel-reticle pointer-events-none absolute inset-0 h-full w-full transition-transform duration-700 group-hover:rotate-12"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="var(--ol-jewel-rim)"
              strokeWidth="0.75"
              strokeDasharray="2.5 4.5"
            />
            {active && (
              <circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke="var(--ol-jewel-caustic)"
                strokeWidth="0.95"
                strokeOpacity="0.72"
              />
            )}
          </svg>
        )}

        <div className="ol-jewel-sphere relative size-[62px] overflow-hidden rounded-full">
          <span className="ol-jewel-swirl-a pointer-events-none absolute -inset-2 rounded-full will-change-transform" />
          <span className="ol-jewel-swirl-b pointer-events-none absolute -inset-2 rounded-full will-change-transform" />
          <span className="ol-jewel-caustic pointer-events-none absolute inset-[3px] rounded-full" />

          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient id={arcHiId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={arcLoId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--ol-jewel-caustic)" stopOpacity="0" />
                <stop offset="55%" stopColor="var(--ol-jewel-caustic)" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
              </linearGradient>
              <radialGradient id={glintId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="40%" stopColor="#ffffff" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle
              cx="50"
              cy="50"
              r="48.5"
              fill="none"
              stroke={`url(#${arcHiId})`}
              strokeWidth="1.6"
            />

            <path
              d="M 16 42 A 37 37 0 0 1 56 12"
              fill="none"
              stroke={`url(#${arcHiId})`}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.86"
            />

            <path
              d="M 23 36 A 30 30 0 0 1 48 18"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.52"
            />

            <path
              d="M 46 88 A 39 39 0 0 0 86 52"
              fill="none"
              stroke={`url(#${arcLoId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />

            <circle cx="31" cy="24" r="5.5" fill={`url(#${glintId})`} />
          </svg>
        </div>
      </div>
    </div>
  );
}
