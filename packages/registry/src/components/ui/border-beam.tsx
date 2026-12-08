import { type HTMLAttributes, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type BorderBeamFamily = 'rotate' | 'pulse';
export type BorderBeamLook = 'glow' | 'dither' | 'mono';
export type BorderBeamSpeed = 'slow' | 'normal' | 'fast';
export type BorderBeamState = 'active' | 'paused' | 'idle';
export type BorderBeamTone = 'pearl' | 'monochrome' | 'accent' | 'warning' | 'success' | 'danger';
export type BorderBeamThickness = '1' | '1.5' | '2';
export type BorderBeamRadius = 'control' | 'container' | 'overlay' | 'frame' | 'full';

const RADIUS_CLASSES: Record<BorderBeamRadius, string> = {
  control: 'rounded-control',
  container: 'rounded-container',
  overlay: 'rounded-overlay',
  frame: 'rounded-frame',
  full: 'rounded-full',
};

export interface BorderBeamLayerProps {
  active?: boolean;
  state?: BorderBeamState;
  family?: BorderBeamFamily;
  look?: BorderBeamLook;
  speed?: BorderBeamSpeed;
  tone?: BorderBeamTone;
  thickness?: BorderBeamThickness;
  autoPauseOffscreen?: boolean;
  className?: string;
}

/**
 * Standalone GPU-composited ultra-delicate optical border beam overlay.
 * - Defaults to `thickness="1"` and `tone="pearl"` (whisper-thin silver-iridescent optical
 *   sheen around a matte pure-carbon card, never loud neon blue unless `tone="accent"`).
 * - Supports `family="rotate"` (gliding comet edge) and `family="pulse"` (symmetric perimeter
 *   breathing), plus `look="glow" | "dither" | "mono"`.
 * - Drop inside any `relative isolate` container whose `border-radius` it strictly inherits.
 */
export function BorderBeamLayer({
  active = true,
  state,
  family = 'rotate',
  look = 'glow',
  speed = 'normal',
  tone = 'pearl',
  thickness = '1',
  autoPauseOffscreen = true,
  className,
}: BorderBeamLayerProps) {
  const layerRef = useRef<HTMLSpanElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  const requestedState: BorderBeamState = state ?? (active ? 'active' : 'idle');

  useEffect(() => {
    if (!autoPauseOffscreen || requestedState === 'idle') {
      setInViewport(true);
      setTabHidden(false);
      return;
    }

    const node = layerRef.current;
    let observer: IntersectionObserver | null = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setInViewport(entry.isIntersecting);
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(node);
    }

    const handleVisibility = () => {
      if (typeof document !== 'undefined') {
        setTabHidden(document.visibilityState === 'hidden');
      }
    };
    handleVisibility();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      observer?.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [autoPauseOffscreen, requestedState]);

  const effectiveState: BorderBeamState =
    requestedState === 'active' && (!inViewport || tabHidden) ? 'paused' : requestedState;

  return (
    <span
      ref={layerRef}
      aria-hidden="true"
      data-ol-beam-state={effectiveState}
      data-ol-beam-family={family}
      data-ol-beam-look={look}
      data-ol-beam-speed={speed}
      data-ol-beam-tone={tone}
      data-ol-beam-thickness={thickness}
      className={cn(
        'ol-border-beam-host pointer-events-none absolute inset-0 rounded-[inherit]',
        className,
      )}
    >
      <span className="ol-border-beam-bloom pointer-events-none absolute -inset-px overflow-clip rounded-[inherit]">
        <span className="ol-border-beam-bloom-rotor pointer-events-none" />
      </span>
      <span
        aria-hidden="true"
        data-ol-beam-state={effectiveState}
        data-ol-beam-family={family}
        data-ol-beam-look={look}
        data-ol-beam-speed={speed}
        data-ol-beam-tone={tone}
        data-ol-beam-thickness={thickness}
        className="ol-border-beam-layer pointer-events-none absolute inset-0 overflow-clip rounded-[inherit]"
      >
        <span className="ol-border-beam-rotor pointer-events-none" />
      </span>
    </span>
  );
}

export interface BorderBeamProps extends HTMLAttributes<HTMLDivElement> {
  active?: boolean;
  state?: BorderBeamState;
  family?: BorderBeamFamily;
  look?: BorderBeamLook;
  speed?: BorderBeamSpeed;
  tone?: BorderBeamTone;
  thickness?: BorderBeamThickness;
  radius?: BorderBeamRadius;
  autoPauseOffscreen?: boolean;
  layerClassName?: string;
}

/**
 * Scoped matte pure-carbon card wrapped in an ultra-delicate 1px silver-iridescent comet edge.
 * - 100% MIT, Strict CSP (zero inline JSX styles), automatic offscreen/background pause,
 *   `prefers-reduced-motion` static rim fallback, and `forced-colors` `Highlight` outline.
 */
export function BorderBeam({
  active = true,
  state,
  family = 'rotate',
  look = 'glow',
  speed = 'normal',
  tone = 'pearl',
  thickness = '1',
  radius = 'overlay',
  autoPauseOffscreen = true,
  layerClassName,
  className,
  children,
  ...props
}: BorderBeamProps) {
  const requestedState: BorderBeamState = state ?? (active ? 'active' : 'idle');

  return (
    <div
      data-ol-beam-state={requestedState}
      data-ol-beam-family={family}
      data-ol-beam-look={look}
      data-ol-beam-speed={speed}
      data-ol-beam-tone={tone}
      data-ol-beam-thickness={thickness}
      className={cn('ol-border-beam relative isolate', RADIUS_CLASSES[radius], className)}
      {...props}
    >
      <BorderBeamLayer
        active={active}
        state={state}
        family={family}
        look={look}
        speed={speed}
        tone={tone}
        thickness={thickness}
        autoPauseOffscreen={autoPauseOffscreen}
        className={layerClassName}
      />
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}
