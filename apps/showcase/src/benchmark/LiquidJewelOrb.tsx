import type { OpticalAccentId } from './OpticalDustCanvas';

interface JewelRecipe {
  cavityDark: string;
  cavityMid: string;
  ribbonA: string;
  ribbonB: string;
  ribbonC: string;
  causticBottom: string;
  pedestalGlow: string;
  rimTint: string;
}

const JEWEL_RECIPES: Record<OpticalAccentId, JewelRecipe> = {
  cobalt: {
    cavityDark: '#031338',
    cavityMid: '#0c3da8',
    ribbonA: '#38bdf8',
    ribbonB: '#3b82f6',
    ribbonC: '#93c5fd',
    causticBottom: '#7dd3fc',
    pedestalGlow: 'rgba(37, 132, 255, 0.72)',
    rimTint: 'rgba(147, 197, 253, 0.75)',
  },
  iris: {
    cavityDark: '#12124a',
    cavityMid: '#3730a3',
    ribbonA: '#818cf8',
    ribbonB: '#a855f7',
    ribbonC: '#c7d2fe',
    causticBottom: '#c4b5fd',
    pedestalGlow: 'rgba(99, 102, 241, 0.72)',
    rimTint: 'rgba(199, 210, 254, 0.75)',
  },
  amethyst: {
    cavityDark: '#230a4d',
    cavityMid: '#6d28d9',
    ribbonA: '#c084fc',
    ribbonB: '#f472b6',
    ribbonC: '#e9d5ff',
    causticBottom: '#f0abfc',
    pedestalGlow: 'rgba(155, 92, 246, 0.72)',
    rimTint: 'rgba(233, 213, 255, 0.78)',
  },
  cerulean: {
    cavityDark: '#042a38',
    cavityMid: '#0e7490',
    ribbonA: '#22d3ee',
    ribbonB: '#2dd4bf',
    ribbonC: '#a5f3fc',
    causticBottom: '#99f6e4',
    pedestalGlow: 'rgba(14, 185, 212, 0.72)',
    rimTint: 'rgba(165, 243, 252, 0.78)',
  },
  solar: {
    cavityDark: '#381203',
    cavityMid: '#b43e09',
    ribbonA: '#fb923c',
    ribbonB: '#fbbf24',
    ribbonC: '#fed7aa',
    causticBottom: '#fde68a',
    pedestalGlow: 'rgba(240, 106, 28, 0.72)',
    rimTint: 'rgba(254, 215, 170, 0.78)',
  },
  crimson: {
    cavityDark: '#3b061d',
    cavityMid: '#be123c',
    ribbonA: '#fb7185',
    ribbonB: '#f97316',
    ribbonC: '#fecdd3',
    causticBottom: '#fda4af',
    pedestalGlow: 'rgba(235, 38, 108, 0.72)',
    rimTint: 'rgba(254, 205, 211, 0.78)',
  },
};

interface LiquidJewelOrbProps {
  accent: OpticalAccentId;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  showPedestal?: boolean;
}

/**
 * Multi-Layer Translucent Liquid Crystal Jewel (Apple WatchOS / HarmonyOS Crystal Physics).
 * Replaces flat 1-gradient plastic spheres with:
 *  1. Focused caustic light pool + delicate concentric reticle cast onto the glass pedestal below
 *  2. Translucent deep optical cavity
 *  3. Counter-rotating blurred internal spectral fluid ribbons
 *  4. Subsurface bottom-right transmitted caustic crescent (the hallmark of transparent crystal)
 *  5. Precision SVG curved glass meniscus highlight + pinpoint specular glint + 360° Fresnel shell
 */
export function LiquidJewelOrb({
  accent,
  size = 'lg',
  active = false,
  showPedestal = true,
}: LiquidJewelOrbProps) {
  const r = JEWEL_RECIPES[accent];

  if (size === 'sm') {
    return (
      <span
        aria-hidden="true"
        className="relative inline-block size-3.5 shrink-0 overflow-hidden rounded-full"
        style={{
          background: `radial-gradient(circle at 30% 25%, #ffffff 0%, ${r.ribbonC} 20%, ${r.ribbonA} 54%, ${r.cavityDark} 100%)`,
          boxShadow: `0 0 10px ${r.pedestalGlow}, inset 0 -2px 3px ${r.causticBottom}, inset 0 0 0 0.75px rgba(255,255,255,0.58)`,
        }}
      />
    );
  }

  if (size === 'md') {
    return (
      <span
        aria-hidden="true"
        className="relative inline-block size-4.5 shrink-0 overflow-hidden rounded-full"
        style={{
          background: `radial-gradient(circle at 28% 24%, rgba(255,255,255,0.92) 0%, ${r.ribbonC} 22%, ${r.ribbonA} 56%, ${r.cavityDark} 100%)`,
          boxShadow: `0 2px 10px ${r.pedestalGlow}, inset 0 -2.5px 4px ${r.causticBottom}, inset 0 0 0 0.85px rgba(255,255,255,0.55)`,
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="relative flex h-24 w-24 items-center justify-center">
      {/* Layer 0: Anchored Pedestal Floor Caustic Pool (stays on card surface while crystal levitates) */}
      {showPedestal && (
        <>
          <span
            className="pointer-events-none absolute bottom-0 left-1/2 h-7 w-20 -translate-x-1/2 rounded-full blur-md transition-all duration-500"
            style={{
              background: `radial-gradient(ellipse at center, ${r.pedestalGlow} 0%, transparent 74%)`,
              opacity: active ? 0.94 : 0.56,
              transform: active ? 'translateX(-50%) scaleX(1.16)' : 'translateX(-50%) scaleX(1)',
            }}
          />
          <span
            className="pointer-events-none absolute bottom-1 left-1/2 h-2.5 w-10 -translate-x-1/2 rounded-full blur-[3px] transition-all duration-500"
            style={{
              background: `radial-gradient(ellipse at center, #ffffff 0%, ${r.causticBottom} 45%, transparent 80%)`,
              opacity: active ? 0.86 : 0.42,
              transform: active ? 'translateX(-50%) scaleX(1.14)' : 'translateX(-50%) scaleX(1)',
            }}
          />
        </>
      )}

      {/* Concentric Rigid-Body Assembly: Reticle + Active Halo + Crystal share EXACT center O(50,50) */}
      <div
        className={`relative flex size-24 items-center justify-center transition-transform duration-500 ${
          active
            ? '-translate-y-1.5 scale-[1.05]'
            : 'group-hover:-translate-y-1 group-hover:scale-[1.03]'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1.25, 0.36, 1)' }}
      >
        {showPedestal && (
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full transition-transform duration-700 group-hover:rotate-12"
            style={{ opacity: active ? 0.68 : 0.26 }}
          >
            {/* Exact O(50, 50) concentric orbital reticle — zero drift from sphere center */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={r.rimTint}
              strokeWidth="0.75"
              strokeDasharray="2.5 4.5"
            />
            {active && (
              <circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke={r.causticBottom}
                strokeWidth="0.95"
                strokeOpacity="0.72"
              />
            )}
          </svg>
        )}

        {/* Main Translucent Liquid Crystal Sphere (strictly centered inside O(50, 50) assembly) */}
        <div
          className="bm-crystal-sphere relative size-[62px] overflow-hidden rounded-full"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${r.cavityMid} 0%, ${r.cavityDark} 78%, #02050f 100%)`,
            boxShadow: active
              ? `0 14px 30px -6px ${r.pedestalGlow}, 0 0 0 1px ${r.rimTint}, inset 0 0 14px ${r.cavityDark}`
              : `0 10px 22px -8px ${r.pedestalGlow}, 0 0 0 1px rgba(255,255,255,0.22), inset 0 0 12px ${r.cavityDark}`,
          }}
        >
          {/* Layer 2A: Primary Counter-Rotating Internal Liquid Plasma Core (soft multi-stop gradient, 0 live GPU blur) */}
          <span
            className={`bm-jewel-swirl-a pointer-events-none absolute -inset-2 rounded-full will-change-transform ${
              active ? 'bm-jewel-swirl-active' : ''
            }`}
            style={{
              background: `radial-gradient(circle at 30% 34%, ${r.ribbonA} 0%, color-mix(in srgb, ${r.ribbonA} 45%, transparent) 32%, transparent 62%), radial-gradient(circle at 74% 68%, ${r.ribbonB} 0%, color-mix(in srgb, ${r.ribbonB} 45%, transparent) 30%, transparent 60%)`,
              mixBlendMode: 'screen',
              opacity: 0.92,
            }}
          />

          {/* Layer 2B: Secondary Luminous Silk Spectral Ribbon (naturally feathered radial plasma, 0 live GPU blur) */}
          <span
            className={`bm-jewel-swirl-b pointer-events-none absolute -inset-2 rounded-full will-change-transform ${
              active ? 'bm-jewel-swirl-active' : ''
            }`}
            style={{
              background: `radial-gradient(ellipse 68% 42% at 62% 32%, ${r.ribbonC} 0%, color-mix(in srgb, ${r.ribbonC} 36%, transparent) 38%, transparent 72%), radial-gradient(ellipse 58% 44% at 34% 72%, ${r.ribbonA} 0%, transparent 68%)`,
              mixBlendMode: 'plus-lighter',
              opacity: 0.66,
            }}
          />

          {/* Layer 3: Subsurface Bottom-Right Transmitted Caustic Crescent (Translucent Crystal Signature!) */}
          <span
            className="pointer-events-none absolute inset-[3px] rounded-full"
            style={{
              background: `radial-gradient(circle at 66% 80%, ${r.causticBottom} 0%, color-mix(in srgb, ${r.ribbonA} 55%, transparent) 30%, transparent 56%)`,
              mixBlendMode: 'screen',
              opacity: 0.86,
            }}
          />

          {/* Layer 4: Precision Optical Glass Meniscus Specular Arcs + Fresnel Shell (SVG) */}
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient id={`bm-arc-hi-${accent}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`bm-arc-lo-${accent}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={r.causticBottom} stopOpacity="0" />
                <stop offset="55%" stopColor={r.causticBottom} stopOpacity="0.88" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
              </linearGradient>
              <radialGradient id={`bm-glint-${accent}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="40%" stopColor="#ffffff" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Outer razor-sharp 360° Fresnel glass rim */}
            <circle
              cx="50"
              cy="50"
              r="48.5"
              fill="none"
              stroke={`url(#bm-arc-hi-${accent})`}
              strokeWidth="1.6"
            />

            {/* Top-left curved meniscus glass dome highlight (precision optical reflection) */}
            <path
              d="M 16 42 A 37 37 0 0 1 56 12"
              fill="none"
              stroke={`url(#bm-arc-hi-${accent})`}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.86"
            />

            {/* Secondary subtle upper inner dome reflection */}
            <path
              d="M 23 36 A 30 30 0 0 1 48 18"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.52"
            />

            {/* Bottom-right crisp transmitted refractive edge arc */}
            <path
              d="M 46 88 A 39 39 0 0 0 86 52"
              fill="none"
              stroke={`url(#bm-arc-lo-${accent})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* Pinpoint specular star glint */}
            <circle cx="31" cy="24" r="5.5" fill={`url(#bm-glint-${accent})`} />
          </svg>
        </div>
      </div>
    </div>
  );
}
