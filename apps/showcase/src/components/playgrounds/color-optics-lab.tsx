import { useMemo, useState } from 'react';
import { useShowcaseControls } from '@/components/showcase/app-shell';
import { Badge } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { ThinkingOrbBead } from '@/components/ui/thinking-orb';
import { ACCENT_OPTIONS, OPTICAL_NEUTRAL_SCALE } from '@/data/showcase-data';
import { type CvdMode, contrastRatio, simulateCvdHex } from '@/lib/color-math';
import { useI18n } from '@/lib/i18n';
import { getEffectiveMode, readCssTokens, useThemeVersion } from '@/lib/theme-bridge';

const SERIES_VARS = [
  '--ol-color-series-1',
  '--ol-color-series-2',
  '--ol-color-series-3',
  '--ol-color-series-4',
  '--ol-color-series-5',
  '--ol-color-series-6',
  '--ol-color-series-7',
  '--ol-color-series-8',
] as const;

export function ColorOpticsLab() {
  const { t, formatNumber } = useI18n();
  const { accent, updateAccent } = useShowcaseControls();
  const themeVersion = useThemeVersion();
  const [cvdMode, setCvdMode] = useState<CvdMode>('normal');

  const effectiveMode = useMemo(() => {
    void themeVersion;
    return getEffectiveMode();
  }, [themeVersion]);

  const tokens = useMemo(() => {
    void themeVersion;
    return readCssTokens([
      '--ol-color-bg',
      '--ol-color-surface',
      '--ol-color-fg',
      '--ol-color-fg-muted',
      '--ol-color-accent-solid',
      '--ol-color-accent-on-solid',
      '--ol-color-accent-text',
      '--ol-color-accent-bg',
      ...SERIES_VARS,
    ]);
  }, [themeVersion]);

  const contrastRows = useMemo(() => {
    const pairs = [
      {
        label: 'fg / bg',
        fg: tokens['--ol-color-fg'] || '',
        bg: tokens['--ol-color-bg'] || '',
        min: 4.5,
      },
      {
        label: 'fg-muted / surface',
        fg: tokens['--ol-color-fg-muted'] || '',
        bg: tokens['--ol-color-surface'] || '',
        min: 4.5,
      },
      {
        label: 'accent-on-solid / accent-solid',
        fg: tokens['--ol-color-accent-on-solid'] || '',
        bg: tokens['--ol-color-accent-solid'] || '',
        min: 4.5,
      },
      {
        label: 'accent-text / accent-bg',
        fg: tokens['--ol-color-accent-text'] || '',
        bg: tokens['--ol-color-accent-bg'] || '',
        min: 4.5,
      },
    ];
    return pairs.map((p) => ({
      ...p,
      ratio: contrastRatio(p.fg, p.bg),
    }));
  }, [tokens]);

  return (
    <div className="ol-bezel-card ol-gallery-card flex flex-col overflow-hidden rounded-[24px]">
      {/* Row 1: Pure Ceramic & Pure Carbon 12-Step Zero-Chroma Scale */}
      <div className="ol-hairline-bottom flex flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-fg">{t('methodology.color.slateTitle')}</span>
          <Badge tone="neutral" mono>
            {effectiveMode === 'dark' ? 'Pure Carbon #121212' : 'Pure Ceramic #f6f6f6'} · #808080
          </Badge>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {OPTICAL_NEUTRAL_SCALE.map((item) => {
            const hex = effectiveMode === 'dark' ? item.darkHex : item.lightHex;
            return (
              <div key={item.step} className="flex flex-col gap-1">
                <div className="overflow-hidden rounded-[8px] shadow-[inset_0_0_0_1px_var(--ol-color-gray-alpha-3)]">
                  <svg viewBox="0 0 60 32" className="block h-8 w-full" aria-hidden="true">
                    <rect width="60" height="32" fill={hex} />
                  </svg>
                </div>
                <span className="ol-tabular font-mono text-[11px] font-medium text-fg">
                  {item.step}
                </span>
                <span className="font-mono text-[11px] text-fg-subtle">{hex}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: 6 OKLCH Liquid Jewels Selector & Live Contrast Matrix */}
      <div className="ol-hairline-bottom grid grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <span className="text-xs font-medium text-fg">{t('methodology.color.accentsTitle')}</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ACCENT_OPTIONS.map((opt) => {
              const active = accent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateAccent(opt.id)}
                  className="ol-jewel-chip flex items-center justify-between gap-2 rounded-full px-3.5 py-2 text-left text-xs font-medium cursor-pointer"
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <ThinkingOrbBead accent={opt.id} />
                    <span className="truncate">{t(opt.labelKey)}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-fg-muted">{opt.hex}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <span className="text-xs font-medium text-fg">
            {t('methodology.color.contrastTitle')}
          </span>
          <div className="ol-stage-matte flex flex-col overflow-hidden rounded-[16px]">
            {contrastRows.map((row, idx) => (
              <div
                key={row.label}
                className={
                  idx === 0
                    ? 'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs'
                    : 'ol-hairline-top flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs'
                }
              >
                <span className="font-mono text-fg">{row.label}</span>
                <div className="flex items-center gap-2">
                  <span className="ol-tabular font-mono font-medium text-fg">
                    {row.ratio ? `${formatNumber(row.ratio, { maximumFractionDigits: 2 })}:1` : '—'}
                  </span>
                  <Badge
                    tone={
                      row.ratio === null ? 'neutral' : row.ratio >= row.min ? 'success' : 'danger'
                    }
                    dot
                  >
                    {row.ratio === null || row.ratio >= row.min
                      ? t('overview.inspector.passAA')
                      : t('overview.inspector.failAA')}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Machado CVD 8-Series Verification */}
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-fg">{t('methodology.color.cvdTitle')}</span>
          <div className="max-w-full overflow-x-auto pb-0.5">
            <SegmentedControl
              ariaLabel={t('overview.cvd.modeLabel')}
              value={cvdMode}
              onValueChange={setCvdMode}
              size="sm"
              shape="pill"
              options={[
                { value: 'normal', label: t('overview.cvd.normal') },
                { value: 'protanopia', label: t('overview.cvd.protanopia') },
                { value: 'deuteranopia', label: t('overview.cvd.deuteranopia') },
                { value: 'tritanopia', label: t('overview.cvd.tritanopia') },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {SERIES_VARS.map((varName, idx) => {
            const rawHex = tokens[varName] || '#006bfc';
            const simHex = simulateCvdHex(rawHex, cvdMode);
            return (
              <div key={varName} className="flex flex-col gap-1.5">
                <div className="overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_var(--ol-color-gray-alpha-3)]">
                  <svg viewBox="0 0 100 44" className="block h-11 w-full" aria-hidden="true">
                    <rect width="100" height="44" fill={simHex} />
                  </svg>
                </div>
                <span className="font-mono text-xs font-medium text-fg">series-{idx + 1}</span>
                <span className="font-mono text-[11px] text-fg-muted">{simHex}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
