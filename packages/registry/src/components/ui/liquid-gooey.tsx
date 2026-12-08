import { type HTMLAttributes, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type LiquidGooeyPreset = 'orbit' | 'dock' | 'split';
export type LiquidGooeySpeed = 'slow' | 'normal' | 'fast';
export type LiquidGooeyTone = 'monochrome' | 'accent';
export type LiquidGooeyAccent = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';
export type LiquidGooeyIntensity = 'subtle' | 'normal' | 'viscous';

export interface LiquidGooeyFilterProps {
  id: string;
  intensity?: LiquidGooeyIntensity;
}

const FILTER_PARAMS: Record<LiquidGooeyIntensity, { blur: number; matrix: string }> = {
  subtle: {
    blur: 7,
    matrix: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8',
  },
  normal: {
    blur: 10,
    matrix: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10',
  },
  viscous: {
    blur: 13,
    matrix: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12',
  },
};

const SPEED_MULTIPLIER: Record<LiquidGooeySpeed, number> = {
  slow: 0.55,
  normal: 1,
  fast: 1.65,
};

/**
 * Reusable Strict-CSP SVG `feGaussianBlur` + `feColorMatrix` metaball fusion filter definition.
 * Mount inside any `<svg><defs>` and reference on `<g filter="url(#id)">`.
 */
export function LiquidGooeyFilter({ id, intensity = 'normal' }: LiquidGooeyFilterProps) {
  const { blur, matrix } = FILTER_PARAMS[intensity];
  return (
    <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="ol-goo-blur" />
      <feColorMatrix in="ol-goo-blur" mode="matrix" values={matrix} result="ol-goo-alpha" />
      <feComposite in="SourceGraphic" in2="ol-goo-alpha" operator="atop" />
    </filter>
  );
}

export interface LiquidGooeyClusterProps extends HTMLAttributes<HTMLDivElement> {
  intensity?: LiquidGooeyIntensity;
  tone?: LiquidGooeyTone;
  accent?: LiquidGooeyAccent;
  viewBox?: string;
  children: ReactNode;
}

/**
 * Composable SVG metaball stage for custom liquid-blob SVG geometry.
 * Automatically mounts a unique Strict-CSP `<LiquidGooeyFilter>` and wraps children in the
 * metaball fusion `<g filter="url(#...)">` group (zero inline CSS styles).
 */
export function LiquidGooeyCluster({
  intensity = 'normal',
  tone = 'monochrome',
  accent,
  viewBox = '0 0 280 180',
  className,
  children,
  ...props
}: LiquidGooeyClusterProps) {
  const uid = useId().replace(/:/g, '');
  const filterId = `ol-goo-cluster-${uid}`;

  return (
    <div
      data-ol-gooey-tone={accent ? 'accent' : tone}
      data-ol-jewel={accent}
      className={cn(
        'ol-liquid-gooey relative inline-flex items-center justify-center overflow-clip select-none',
        className,
      )}
      {...props}
    >
      <svg viewBox={viewBox} aria-hidden="true" className="ol-liquid-gooey-svg block size-full">
        <defs>
          <LiquidGooeyFilter id={filterId} intensity={intensity} />
        </defs>
        <g filter={`url(#${filterId})`}>{children}</g>
      </svg>
    </div>
  );
}

export interface LiquidGooeyProps extends HTMLAttributes<HTMLDivElement> {
  preset?: LiquidGooeyPreset;
  speed?: LiquidGooeySpeed;
  /** Default `'monochrome'` renders sculptural matte obsidian-silver metaballs. @default 'monochrome' */
  tone?: LiquidGooeyTone;
  accent?: LiquidGooeyAccent;
  intensity?: LiquidGooeyIntensity;
  interactive?: boolean;
  paused?: boolean;
  autoPauseOffscreen?: boolean;
  label?: string;
}

interface DropletPose {
  cx: number;
  cy: number;
  r: number;
}

function computePresetPoses(
  preset: LiquidGooeyPreset,
  t: number,
  px: number,
  py: number,
  pointerInfluence: number,
): readonly DropletPose[] {
  const cx = 140;
  const cy = 90;

  if (preset === 'dock') {
    const breathe = Math.sin(t * 1.35);
    const spread = 36 + 22 * (0.5 + 0.5 * Math.sin(t * 1.1));
    const spread2 = 66 + 22 * (0.5 + 0.5 * Math.sin(t * 1.1 - 0.7));
    const lift1 = Math.sin(t * 1.9) * 3.5;
    const lift2 = Math.cos(t * 1.6) * 4.5;
    return [
      { cx, cy, r: 24 + breathe * 1.8 },
      { cx: cx - spread, cy: cy + lift1, r: 17 - breathe * 1.0 },
      { cx: cx + spread, cy: cy - lift1, r: 17 - breathe * 1.0 },
      { cx: cx - spread2, cy: cy + lift2, r: 12.5 },
      { cx: cx + spread2, cy: cy - lift2, r: 12.5 },
      {
        cx: cx + (px - cx) * pointerInfluence,
        cy: cy + (py - cy) * pointerInfluence,
        r: 9 + pointerInfluence * 7,
      },
    ];
  }

  if (preset === 'split') {
    // Sculptural twin obsidian-silver spheres breathing apart & fusing cleanly (libraries.dev inspired)
    const cycle = 0.5 - 0.5 * Math.cos(t * 1.25);
    const sep = cycle * 48;
    const tilt = Math.sin(t * 0.55) * 0.14;
    const dx = Math.cos(tilt) * sep;
    const dy = Math.sin(tilt) * sep;
    const bridgeR = Math.max(6, 22 - cycle * 16.5);
    const lobeR = 29 - cycle * 3.2;
    const satA = t * 1.35;
    return [
      { cx: cx - dx, cy: cy - dy, r: lobeR },
      { cx: cx + dx, cy: cy + dy, r: lobeR },
      { cx, cy, r: bridgeR },
      {
        cx: cx - dx + Math.cos(satA) * (10 + cycle * 12),
        cy: cy - dy + Math.sin(satA) * (8 + cycle * 10),
        r: 10.5 * (1 - cycle * 0.25),
      },
      {
        cx: cx + dx - Math.cos(satA * 1.08) * (10 + cycle * 12),
        cy: cy + dy - Math.sin(satA * 1.08) * (8 + cycle * 10),
        r: 10.5 * (1 - cycle * 0.25),
      },
      {
        cx: cx + (px - cx) * pointerInfluence,
        cy: cy + (py - cy) * pointerInfluence,
        r: 8.5 + pointerInfluence * 7.5,
      },
    ];
  }

  // Default: 'orbit' — restrained sculptural mercury/carbon droplets orbiting & docking smoothly
  const a1 = t * 1.05;
  const a2 = -t * 0.85 + 2.0;
  const a3 = t * 1.35 + 3.8;
  const a4 = -t * 1.12 + 5.1;
  const r1 = 28 + 18 * Math.sin(t * 1.25);
  const r2 = 34 + 18 * Math.cos(t * 1.0 + 0.6);
  const r3 = 24 + 16 * Math.sin(t * 1.5 + 1.4);
  const r4 = 36 + 15 * Math.cos(t * 0.8 + 2.2);

  return [
    { cx, cy, r: 25 + 2.0 * Math.sin(t * 1.6) },
    { cx: cx + Math.cos(a1) * r1 * 1.24, cy: cy + Math.sin(a1) * r1 * 0.8, r: 16.5 },
    { cx: cx + Math.cos(a2) * r2 * 1.18, cy: cy + Math.sin(a2) * r2 * 0.84, r: 15 },
    { cx: cx + Math.cos(a3) * r3 * 1.26, cy: cy + Math.sin(a3) * r3 * 0.76, r: 12.5 },
    { cx: cx + Math.cos(a4) * r4 * 1.12, cy: cy + Math.sin(a4) * r4 * 0.82, r: 11.5 },
    {
      cx: cx + (px - cx) * pointerInfluence,
      cy: cy + (py - cy) * pointerInfluence,
      r: 9 + pointerInfluence * 8,
    },
  ];
}

const INITIAL_POSES = computePresetPoses('orbit', 1.25, 140, 90, 0);
const DROPLET_KEYS = ['core', 'sat-1', 'sat-2', 'sat-3', 'sat-4', 'pointer'] as const;

/**
 * Sculptural Strict-CSP SVG `feGaussianBlur` + `feColorMatrix` metaball engine (100% MIT).
 * - Defaults to `tone="monochrome"` (matte obsidian-silver / mercury metaballs with subtle
 *   surface-tension sculpting — zero glossy cartoon electric-blue jelly).
 * - Uses unique `useId()` SVG filter references via `<g filter="url(#...)">` and pure SVG geometry
 *   attributes (`cx`, `cy`, `r`) with zero inline CSS styles.
 * - Supports `orbit`, `dock`, and `split` presets, optional interactive pointer-attracted droplet,
 *   offscreen `IntersectionObserver` pause, and `prefers-reduced-motion` static equilibrium render.
 */
export function LiquidGooey({
  preset = 'orbit',
  speed = 'normal',
  tone = 'monochrome',
  accent,
  intensity = 'normal',
  interactive = true,
  paused = false,
  autoPauseOffscreen = true,
  label = 'Liquid metaball fusion animation',
  className,
  ...props
}: LiquidGooeyProps) {
  const uid = useId().replace(/:/g, '');
  const filterId = `ol-goo-${uid}`;
  const gradId = `ol-goo-grad-${uid}`;
  const sheenId = `ol-goo-sheen-${uid}`;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const blobRefs = useRef<Array<SVGCircleElement | null>>([]);
  const glintRefs = useRef<Array<SVGCircleElement | null>>([]);

  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  const isPaused = paused || !inViewport || tabHidden;
  const resolvedTone: LiquidGooeyTone = accent ? 'accent' : tone;

  const configRef = useRef({
    preset,
    speed,
    interactive,
    isPaused,
  });

  const syncLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!autoPauseOffscreen) {
      setInViewport(true);
      setTabHidden(false);
      return;
    }

    const node = stageRef.current;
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
  }, [autoPauseOffscreen]);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg || typeof window === 'undefined') return;

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = mq?.matches ?? false;

    const pointer = {
      tx: 140,
      ty: 90,
      x: 140,
      y: 90,
      targetActive: 0,
      active: 0,
    };

    const applyPoses = (poses: readonly DropletPose[]) => {
      for (let i = 0; i < poses.length; i += 1) {
        const pose = poses[i];
        const blob = blobRefs.current[i];
        if (!pose || !blob) continue;
        blob.setAttribute('cx', pose.cx.toFixed(2));
        blob.setAttribute('cy', pose.cy.toFixed(2));
        blob.setAttribute('r', pose.r.toFixed(2));

        const glint = glintRefs.current[i];
        if (glint) {
          glint.setAttribute('cx', (pose.cx - pose.r * 0.24).toFixed(2));
          glint.setAttribute('cy', (pose.cy - pose.r * 0.26).toFixed(2));
          glint.setAttribute('r', Math.max(1.5, pose.r * 0.28).toFixed(2));
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!configRef.current.interactive || configRef.current.isPaused || reducedMotion) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const vx = ((e.clientX - rect.left) / rect.width) * 280;
      const vy = ((e.clientY - rect.top) / rect.height) * 180;
      pointer.tx = Math.max(24, Math.min(256, vx));
      pointer.ty = Math.max(24, Math.min(156, vy));
      pointer.targetActive = 1;
    };

    const onPointerLeave = () => {
      pointer.tx = 140;
      pointer.ty = 90;
      pointer.targetActive = 0;
    };

    let rafId = 0;
    let elapsed = 1.25;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const {
        preset: activePreset,
        speed: activeSpeed,
        interactive: isInteractive,
        isPaused: stop,
      } = configRef.current;

      elapsed += dt * SPEED_MULTIPLIER[activeSpeed];

      const k = 1 - Math.exp(-9 * dt);
      const targetAct = isInteractive ? pointer.targetActive : 0;
      pointer.active += (targetAct - pointer.active) * k;
      pointer.x += (pointer.tx - pointer.x) * k;
      pointer.y += (pointer.ty - pointer.y) * k;

      const poses = computePresetPoses(activePreset, elapsed, pointer.x, pointer.y, pointer.active);
      applyPoses(poses);

      if (!stop && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const syncLoop = () => {
      const { preset: activePreset, isPaused: stop } = configRef.current;
      if (reducedMotion || stop) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        applyPoses(computePresetPoses(activePreset, 1.25, 140, 90, 0));
        return;
      }
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncLoopRef.current = syncLoop;

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      syncLoop();
    };
    mq?.addEventListener?.('change', onMotionChange);
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    syncLoop();

    return () => {
      syncLoopRef.current = null;
      mq?.removeEventListener?.('change', onMotionChange);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    configRef.current = { preset, speed, interactive, isPaused };
    syncLoopRef.current?.();
  }, [preset, speed, interactive, isPaused]);

  return (
    <div
      ref={stageRef}
      role="img"
      aria-label={label}
      data-ol-gooey-preset={preset}
      data-ol-gooey-tone={resolvedTone}
      data-ol-gooey-paused={isPaused ? 'true' : 'false'}
      data-ol-jewel={accent}
      className={cn(
        'ol-liquid-gooey relative inline-flex h-44 w-72 max-w-full items-center justify-center overflow-clip select-none',
        interactive && 'cursor-crosshair',
        className,
      )}
      {...props}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 280 180"
        aria-hidden="true"
        className="ol-liquid-gooey-svg block size-full"
      >
        <defs>
          <LiquidGooeyFilter id={filterId} intensity={intensity} />
          <linearGradient id={gradId} x1="20%" y1="12%" x2="82%" y2="88%">
            <stop offset="0%" stopColor="var(--ol-gooey-bright)" />
            <stop offset="55%" stopColor="var(--ol-gooey-primary)" />
            <stop offset="100%" stopColor="var(--ol-gooey-deep)" />
          </linearGradient>
          <radialGradient id={sheenId} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="var(--ol-rim-white)" stopOpacity="0.45" />
            <stop offset="55%" stopColor="var(--ol-gooey-bright)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--ol-gooey-bright)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g filter={`url(#${filterId})`}>
          {INITIAL_POSES.map((pose, idx) => (
            <circle
              key={DROPLET_KEYS[idx]}
              ref={(node) => {
                blobRefs.current[idx] = node;
              }}
              cx={pose.cx}
              cy={pose.cy}
              r={pose.r}
              fill={`url(#${gradId})`}
            />
          ))}
        </g>

        <g className="ol-liquid-gooey-sheen pointer-events-none">
          {INITIAL_POSES.map((pose, idx) => (
            <circle
              key={`sheen-${DROPLET_KEYS[idx]}`}
              ref={(node) => {
                glintRefs.current[idx] = node;
              }}
              cx={pose.cx - pose.r * 0.24}
              cy={pose.cy - pose.r * 0.26}
              r={Math.max(1.5, pose.r * 0.28)}
              fill={`url(#${sheenId})`}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
