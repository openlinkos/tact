import { useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { LiquidGlassLens } from '@/components/ui/liquid-glass-lens';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { useI18n } from '@/lib/i18n';
import { readCssTokens, useThemeVersion } from '@/lib/theme-bridge';
import { cn } from '@/lib/utils';

type MaterialTier = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'Clear';

const MATERIAL_TIERS: readonly { value: MaterialTier; label: string }[] = [
  { value: 'L0', label: 'L0' },
  { value: 'L1', label: 'L1' },
  { value: 'L2', label: 'L2' },
  { value: 'L3', label: 'L3 Regular' },
  { value: 'L4', label: 'L4 Thick' },
  { value: 'Clear', label: 'Clear' },
];

const TIER_META: Record<
  MaterialTier,
  {
    surfaceClass: string;
    glassAttr?: 'clear' | 'regular' | 'thick';
    tokenNames: readonly string[];
  }
> = {
  L0: {
    surfaceClass: 'bg-bg border border-border',
    tokenNames: ['--ol-color-bg', '--ol-color-shell', '--ol-color-aurora-a'],
  },
  L1: {
    surfaceClass: 'ol-surface-well',
    tokenNames: ['--ol-glass-well-bg', '--ol-rim-well', '--ol-shadow-recessed'],
  },
  L2: {
    surfaceClass: 'ol-surface-card',
    tokenNames: ['--ol-color-surface', '--ol-shadow-card', '--ol-color-border-subtle'],
  },
  L3: {
    surfaceClass: 'ol-glass-regular',
    glassAttr: 'regular',
    tokenNames: [
      '--ol-glass-regular-bg',
      '--ol-glass-regular-blur',
      '--ol-glass-saturate',
      '--ol-shadow-glass',
    ],
  },
  L4: {
    surfaceClass: 'ol-glass-thick',
    glassAttr: 'thick',
    tokenNames: [
      '--ol-glass-thick-bg',
      '--ol-glass-thick-blur',
      '--ol-glass-saturate-thick',
      '--ol-shadow-modal',
    ],
  },
  Clear: {
    surfaceClass: 'ol-glass-clear',
    glassAttr: 'clear',
    tokenNames: [
      '--ol-glass-clear-bg',
      '--ol-glass-clear-blur',
      '--ol-glass-border-clear',
      '--ol-rim-caustic',
    ],
  },
};

export function MaterialInspector() {
  const { locale, t } = useI18n();
  const themeVersion = useThemeVersion();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tier, setTier] = useState<MaterialTier>('L3');
  const [simulateReduced, setSimulateReduced] = useState(false);

  const meta = TIER_META[tier];

  const resolvedTokens = useMemo(() => {
    void themeVersion;
    return readCssTokens(meta.tokenNames);
  }, [themeVersion, meta.tokenNames]);

  return (
    <div className="ol-bezel-card ol-gallery-card flex flex-col overflow-hidden rounded-[24px]">
      {/* Tier Selector + Interactive Reduced Transparency Toggle */}
      <div className="ol-hairline-bottom flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <fieldset
          aria-label={t('methodology.material.alwaysVisibleTitle')}
          className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
        >
          {MATERIAL_TIERS.map((opt) => {
            const active = tier === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                data-active={active ? 'true' : 'false'}
                onClick={() => setTier(opt.value)}
                className="ol-pill-chip h-8 px-3 text-xs font-medium"
              >
                {opt.label}
              </button>
            );
          })}
        </fieldset>

        <MicroSwitchChip
          checked={simulateReduced}
          onChange={setSimulateReduced}
          label={t('methodology.material.reducedToggle')}
        />
      </div>

      {/* Stage & Lighting Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Volumetric Aurora Stage + Draggable Snell LiquidGlassLens + Always-Visible Glass Trio */}
        <div
          ref={stageRef}
          className={cn(
            'ol-optical-backdrop relative flex flex-col justify-between gap-6 p-5 sm:p-7',
            simulateReduced && 'ol-preview-reduced-transparency',
          )}
        >
          <LiquidGlassLens
            stageRef={stageRef}
            locale={locale}
            disabled={simulateReduced}
            idleLabel={t('methodology.material.lensIdle')}
            draggingLabel={t('methodology.material.lensDragging')}
            ariaLabel={t('methodology.material.lensIdle')}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="neutral" mono>
              {t('methodology.material.stageCaption')}
            </Badge>
            <Badge tone="accent" mono>
              {t(`methodology.material.tier.${tier}`)}
            </Badge>
          </div>

          {/* Primary Active Tier Card */}
          <div
            key={tier}
            data-ol-glass={meta.glassAttr}
            className={cn(meta.surfaceClass, 'ol-concentric-parent flex flex-col gap-3 p-5')}
            data-ol-radius="xl"
            data-ol-inset="4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-fg">
                {t(`methodology.material.tier.${tier}`)}
              </span>
              <span className="font-mono text-xs text-fg-muted">
                .{meta.surfaceClass.split(' ')[0]}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              {t(`methodology.material.desc.${tier}`)}
            </p>
            <span className="font-mono text-[11px] text-accent-text">
              {t('methodology.material.lensHint')}
            </span>
          </div>

          {/* Always-mounted Clear / Regular / Thick specimen trio for E2E & visual comparison */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium text-fg">
              {t('methodology.material.alwaysVisibleTitle')}
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div
                data-ol-glass="clear"
                className="ol-glass-clear flex flex-col gap-1 rounded-container px-3.5 py-2.5"
              >
                <span className="font-mono text-xs font-semibold text-fg">Clear</span>
                <span className="font-mono text-[11px] text-fg-muted">16px · 195%</span>
              </div>
              <div
                data-ol-glass="regular"
                className="ol-glass-regular flex flex-col gap-1 rounded-container px-3.5 py-2.5"
              >
                <span className="font-mono text-xs font-semibold text-fg">Regular</span>
                <span className="font-mono text-[11px] text-fg-muted">26px · 195%</span>
              </div>
              <div
                data-ol-glass="thick"
                className="ol-glass-thick flex flex-col gap-1 rounded-container px-3.5 py-2.5"
              >
                <span className="font-mono text-xs font-semibold text-fg">Thick</span>
                <span className="font-mono text-[11px] text-fg-muted">40px · 210%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Directional Fresnel Lighting Diagram + Live Token Readouts */}
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium text-fg">
              {t('methodology.material.lightingTitle')}
            </span>
            <div className="ol-stage-matte rounded-[16px] p-3">
              <svg
                viewBox="0 0 280 132"
                className="block h-32 w-full"
                role="img"
                aria-label={t('methodology.material.lightingTitle')}
              >
                {/* 135° Directional Key Light Origin */}
                <circle cx="82" cy="20" r="6" className="fill-accent-solid" />
                <line
                  x1="86"
                  y1="25"
                  x2="128"
                  y2="62"
                  className="stroke-accent-solid"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <line
                  x1="86"
                  y1="25"
                  x2="188"
                  y2="62"
                  className="stroke-accent-solid"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <text x="94" y="24" fontSize={11} className="fill-fg font-mono">
                  {t('methodology.material.svgKeyLight')}
                </text>

                {/* L0 base plane */}
                <rect
                  x="24"
                  y="98"
                  width="232"
                  height="18"
                  rx="6"
                  className="fill-fill stroke-border"
                  strokeWidth={1}
                />
                {/* L3/L4 floating plane with 1px Fresnel rim */}
                <rect
                  x="64"
                  y="62"
                  width="152"
                  height="26"
                  rx="8"
                  className="fill-surface stroke-border-strong"
                  strokeWidth={1.25}
                />
                <line
                  x1="72"
                  y1="63"
                  x2="208"
                  y2="63"
                  className="stroke-accent-solid"
                  strokeWidth={2}
                />
                <text
                  x="140"
                  y="79"
                  textAnchor="middle"
                  fontSize={11}
                  className="fill-fg font-mono"
                >
                  {t('methodology.material.svgSpecularRim')}
                </text>
              </svg>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">
              {t('methodology.material.antiDoubleBlur')}
            </p>
          </div>

          <div className="ol-stage-matte flex flex-col overflow-hidden rounded-[16px]">
            {meta.tokenNames.map((tokenName, idx) => {
              const rawVal = resolvedTokens[tokenName] || '—';
              const displayVal = rawVal.replace(/-(\d+(?:\.\d+)?px)/g, '\u2212$1');
              return (
                <div
                  key={tokenName}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs',
                    idx > 0 && 'ol-hairline-top',
                  )}
                >
                  <span className="font-mono text-fg">{tokenName}</span>
                  <span className="truncate font-mono text-[11px] text-fg-muted">{displayVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
