import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { KineticSlider } from '@/components/ui/kinetic-slider';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const OUTER_PRESETS = [12, 16, 20, 24, 28] as const;
const INSET_PRESETS = [2, 4, 6, 8, 12, 16, 20, 24] as const;
const SCALE = 4;
const ORIGIN = 16;
const BOX_SPAN = 188;

function formatSignedPx(value: number): string {
  const absFormatted = Math.abs(value).toFixed(2);
  if (Math.abs(value) < 0.005) return '0.00 px';
  return value < 0 ? `\u2212${absFormatted} px` : `+${absFormatted} px`;
}

export function ConcentricityLab() {
  const { t } = useI18n();
  const [rOuter, setROuter] = useState<number>(20);
  const [inset, setInset] = useState<number>(8);
  const [mode, setMode] = useState<'strict' | 'floored'>('strict');

  const math = useMemo(() => {
    const rawDiff = rOuter - inset;
    const strictInner = Math.max(0, rawDiff);
    const rInner = mode === 'strict' ? strictInner : rOuter === 0 ? 0 : Math.max(4, rawDiff);
    const collapsed = mode === 'strict' && inset >= rOuter;
    const floored = mode === 'floored' && rawDiff < 4 && rOuter > 0;
    const diagDiff = (Math.SQRT2 - 1) * (rOuter - rInner - inset);
    const naiveDiagPinch = (Math.SQRT2 - 1) * -inset;
    return { rInner, collapsed, floored, diagDiff, naiveDiagPinch };
  }, [rOuter, inset, mode]);

  const outerCornerX = ORIGIN + rOuter * SCALE;
  const outerCornerY = ORIGIN + rOuter * SCALE;
  const innerOrigin = ORIGIN + inset * SCALE;
  const innerSpan = Math.max(20, BOX_SPAN - inset * SCALE);
  const innerRx = math.rInner * SCALE;
  const outerRx = rOuter * SCALE;

  return (
    <div className="ol-bezel-card ol-gallery-card flex flex-col overflow-hidden rounded-[24px]">
      {/* Controls Bar */}
      <div className="ol-hairline-bottom grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        {/* Slider 0: R_outer (1st slider inside #concentric for T2-F2-05) */}
        <div className="flex flex-col gap-2.5">
          <KineticSlider
            id="concentric-r-outer"
            variant="precision"
            label={t('methodology.concentric.rOuterLabel')}
            value={rOuter}
            min={12}
            max={28}
            step={4}
            detents={4}
            formatValue={(v) => `${v}px`}
            onScrub={setROuter}
            onChange={setROuter}
          />
          <div className="flex flex-wrap gap-1.5">
            {OUTER_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={rOuter === val}
                data-active={rOuter === val ? 'true' : 'false'}
                onClick={() => setROuter(val)}
                className="ol-pill-chip ol-tabular h-7 px-2.5 font-mono text-[11px] font-medium"
              >
                {val}px
              </button>
            ))}
          </div>
        </div>

        {/* Slider 1: Inset d (2nd slider inside #concentric; max=24 for T2-F2-05) */}
        <div className="flex flex-col gap-2.5">
          <KineticSlider
            id="concentric-inset-d"
            variant="precision"
            label={t('methodology.concentric.insetLabel')}
            value={inset}
            min={2}
            max={24}
            step={1}
            detents={6}
            formatValue={(v) => `${v}px`}
            onScrub={setInset}
            onChange={setInset}
          />
          <div className="flex flex-wrap gap-1.5">
            {INSET_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={inset === val}
                data-active={inset === val ? 'true' : 'false'}
                onClick={() => setInset(val)}
                className="ol-pill-chip ol-tabular h-7 px-2.5 font-mono text-[11px] font-medium"
              >
                {val}px
              </button>
            ))}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-col gap-2">
          <SegmentedControl
            ariaLabel={t('methodology.concentric.modeLabel')}
            value={mode}
            onValueChange={setMode}
            size="sm"
            shape="pill"
            options={[
              { value: 'strict', label: t('methodology.concentric.modeStrict') },
              { value: 'floored', label: t('methodology.concentric.modeFloored') },
            ]}
          />
        </div>
      </div>

      {/* Live Math Readouts */}
      <div className="ol-hairline-bottom ol-bezel-well grid grid-cols-2 rounded-none sm:grid-cols-4">
        <div className="flex flex-col gap-1 px-5 py-3.5">
          <span className="text-[11px] font-medium text-fg-muted">
            {t('methodology.concentric.rInnerLabel')}
          </span>
          <span className="ol-tabular font-mono text-xl font-medium text-fg">{math.rInner} px</span>
        </div>
        <div className="flex flex-col gap-1 px-5 py-3.5">
          <span className="text-[11px] font-medium text-fg-muted">
            {t('methodology.concentric.pinchLabel')}
          </span>
          <span className="ol-tabular font-mono text-xl font-medium text-fg">
            {formatSignedPx(math.diagDiff)}
          </span>
        </div>
        <div className="flex flex-col gap-1 px-5 py-3.5">
          <span className="text-[11px] font-medium text-fg-muted">
            {t('methodology.concentric.naivePinchLabel')}
          </span>
          <span className="ol-tabular font-mono text-xl font-medium text-danger-text">
            {formatSignedPx(math.naiveDiagPinch)}
          </span>
        </div>
        <div className="flex items-center px-5 py-3.5">
          <Badge
            tone={math.collapsed ? 'info' : math.floored ? 'warning' : 'success'}
            dot
            className="whitespace-normal leading-snug"
          >
            {math.collapsed
              ? t('methodology.concentric.collapsedBadge')
              : math.floored
                ? t('methodology.concentric.flooredBadge')
                : t('methodology.concentric.validBadge')}
          </Badge>
        </div>
      </div>

      {/* Dual Visual Proof: Live DOM CSS Hook + 4x SVG Geometry */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left: Live CSS .ol-concentric-parent / .ol-concentric-child */}
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-fg">
              {t('methodology.concentric.domProofTitle')}
            </span>
            <span className="font-mono text-[11px] text-fg-subtle">
              data-ol-radius-px=&quot;{rOuter}&quot; data-ol-inset-px=&quot;{inset}&quot;
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* True Concentric */}
            <div
              data-ol-radius-px={String(rOuter)}
              data-ol-inset-px={String(inset)}
              className="ol-concentric-parent ol-surface-well"
            >
              <div
                className={cn(
                  mode === 'strict' ? 'ol-concentric-child' : 'ol-concentric-child-control',
                  'ol-surface-card flex min-h-[132px] flex-col justify-between gap-2 p-4',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-fg">
                    {t('methodology.concentric.concentricCard')}
                  </span>
                  <Badge tone="success" mono>
                    {math.rInner}px
                  </Badge>
                </div>
                <p className="font-mono text-[11px] text-fg-muted">
                  R_outer {rOuter}px − d {inset}px
                </p>
              </div>
            </div>

            {/* Naive Fixed Radius */}
            <div
              data-ol-radius-px={String(rOuter)}
              data-ol-inset-px={String(inset)}
              className="ol-concentric-parent ol-surface-well"
            >
              <div className="ol-concentric-naive ol-surface-card flex min-h-[132px] flex-col justify-between gap-2 border-danger-border/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-fg">
                    {t('methodology.concentric.naiveCard')}
                  </span>
                  <Badge tone="danger" mono>
                    {rOuter}px
                  </Badge>
                </div>
                <p className="font-mono text-[11px] text-danger-text">
                  Δ_diag {formatSignedPx(math.naiveDiagPinch)}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-fg-muted">
            {t('methodology.concentric.squircleNote')}
          </p>
        </div>

        {/* Right: 4x SVG Corner-Arc Bisector Geometric Proof (zero inline style) */}
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <span className="text-xs font-medium text-fg">
            {t('methodology.concentric.svgProofTitle')}
          </span>
          <div className="ol-stage-matte flex items-center justify-center rounded-[16px] p-4">
            <svg
              viewBox="0 0 220 220"
              className="h-52 w-52 max-w-full"
              role="img"
              aria-label={t('methodology.concentric.svgProofTitle')}
            >
              {/* Outer Corner Box */}
              <rect
                x={ORIGIN}
                y={ORIGIN}
                width={BOX_SPAN}
                height={BOX_SPAN}
                rx={outerRx}
                ry={outerRx}
                fill="none"
                className="stroke-fg"
                strokeWidth={2}
              />

              {/* Naive Fixed-Radius Child (dashed crimson pinch) */}
              <rect
                x={innerOrigin}
                y={innerOrigin}
                width={innerSpan}
                height={innerSpan}
                rx={outerRx}
                ry={outerRx}
                fill="none"
                className="stroke-danger-solid"
                strokeWidth={1.75}
                strokeDasharray="4 4"
              />

              {/* True Concentric Child */}
              <rect
                x={innerOrigin}
                y={innerOrigin}
                width={innerSpan}
                height={innerSpan}
                rx={innerRx}
                ry={innerRx}
                className="fill-accent-bg stroke-accent-solid"
                fillOpacity={0.65}
                strokeWidth={2.25}
              />

              {/* 45-degree diagonal bisector from corner vertex through curvature center */}
              <line
                x1={ORIGIN}
                y1={ORIGIN}
                x2={outerCornerX + 20}
                y2={outerCornerY + 20}
                className="stroke-fg-subtle"
                strokeWidth={1.25}
                strokeDasharray="3 3"
              />

              {/* Shared curvature center crosshair */}
              <circle cx={outerCornerX} cy={outerCornerY} r={4} className="fill-accent-solid" />
              <circle
                cx={outerCornerX}
                cy={outerCornerY}
                r={9}
                fill="none"
                className="stroke-accent-solid"
                strokeWidth={1.25}
                strokeOpacity={0.5}
              />
              <text
                x={outerCornerX + 10}
                y={outerCornerY + 4}
                fontSize={11}
                className="fill-fg font-mono"
              >
                O({rOuter},{rOuter})
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
