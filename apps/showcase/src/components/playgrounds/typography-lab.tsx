import { Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TYPE_SCALE: readonly {
  step: string;
  sizePx: number;
  linePx: number;
  ratio: string;
  sampleClass: string;
}[] = [
  {
    step: '2xs',
    sizePx: 11,
    linePx: 14,
    ratio: '1.273',
    sampleClass: 'text-[11px] leading-[14px]',
  },
  { step: 'xs', sizePx: 12, linePx: 16, ratio: '1.333', sampleClass: 'text-xs leading-4' },
  { step: 'sm', sizePx: 13, linePx: 20, ratio: '1.538', sampleClass: 'text-[13px] leading-5' },
  { step: 'md', sizePx: 14, linePx: 22, ratio: '1.571', sampleClass: 'text-md leading-[22px]' },
  { step: 'lg', sizePx: 16, linePx: 24, ratio: '1.500', sampleClass: 'text-base leading-6' },
  { step: 'xl', sizePx: 20, linePx: 28, ratio: '1.400', sampleClass: 'text-xl leading-7' },
  { step: '2xl', sizePx: 24, linePx: 32, ratio: '1.333', sampleClass: 'text-2xl leading-8' },
  { step: '3xl', sizePx: 36, linePx: 44, ratio: '1.222', sampleClass: 'text-3xl leading-[44px]' },
  { step: '4xl', sizePx: 48, linePx: 56, ratio: '1.167', sampleClass: 'text-4xl leading-[56px]' },
];

export function TypographyLab() {
  const { t } = useI18n();
  const [specimenLang, setSpecimenLang] = useState<'en' | 'zh-CN'>('en');
  const [trimEnabled, setTrimEnabled] = useState(true);

  return (
    <div className="ol-bezel-card ol-gallery-card flex flex-col overflow-hidden rounded-[24px]">
      {/* Top: :lang(zh) Tracking Specimen + Optical Control Proportions */}
      <div className="ol-hairline-bottom grid grid-cols-1 lg:grid-cols-2">
        {/* Left: Bilingual :lang(zh) Tracking Specimen */}
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              ariaLabel={t('methodology.type.langLabel')}
              value={specimenLang}
              onValueChange={setSpecimenLang}
              size="sm"
              shape="pill"
              options={[
                { value: 'en', label: t('methodology.type.langToggleEn') },
                { value: 'zh-CN', label: t('methodology.type.langToggleZh') },
              ]}
            />
            <Badge tone="neutral" mono>
              {specimenLang === 'zh-CN' ? 'tracking: 0em' : 'tracking: −0.011em'}
            </Badge>
          </div>

          <div
            lang={specimenLang}
            className="ol-stage-matte flex flex-col gap-2.5 rounded-[16px] p-4"
          >
            <h3 className="text-xl font-medium tracking-tight text-fg">
              {specimenLang === 'zh-CN'
                ? t('methodology.type.sampleHeadingZh')
                : t('methodology.type.sampleHeadingEn')}
            </h3>
            <p className="ol-text-prose m-0 text-sm text-fg-muted">
              {specimenLang === 'zh-CN'
                ? t('methodology.type.sampleBodyZh')
                : t('methodology.type.sampleBodyEn')}
            </p>
          </div>
        </div>

        {/* Right: Asymmetric Padding, 2px Icon Trim & 0.08em Centroid Offset */}
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-fg">
                {t('methodology.type.paddingTitle')}
              </span>
              <Badge tone="neutral" mono>
                Px / Py = 1.75
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="ol-optical-btn-symmetric ol-pill-btn inline-flex items-center gap-1.5 rounded-full text-xs font-medium text-fg cursor-pointer"
              >
                <Sparkles className="size-3.5 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.type.symmetricBtn')}</span>
              </button>

              <button
                type="button"
                className={cn(
                  'ol-optical-btn-asymmetric ol-btn-luminous inline-flex items-center gap-1.5 rounded-full text-xs font-medium text-accent-on-solid cursor-pointer',
                  trimEnabled && 'ol-optical-icon-lead',
                )}
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>{t('methodology.type.asymmetricBtn')}</span>
              </button>
            </div>

            <MicroSwitchChip
              checked={trimEnabled}
              onChange={setTrimEnabled}
              label={t('methodology.type.trimToggle')}
              className="w-fit"
            />
          </div>

          <div className="ol-hairline-top flex flex-wrap items-center justify-between gap-3 pt-4">
            <div className="flex items-center gap-3">
              <span className="ol-pill-btn inline-flex size-9 items-center justify-center rounded-full text-fg">
                <Play className="size-4" aria-hidden="true" />
              </span>
              <span className="text-xs text-fg-muted">{t('methodology.type.playRaw')}</span>
              <span className="ol-btn-luminous inline-flex size-9 items-center justify-center rounded-full text-accent-on-solid">
                <Play className="ol-optical-play size-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-fg">
                {t('methodology.type.playOptical')}
              </span>
            </div>
            <span className="font-mono text-[11px] text-fg-subtle">
              {t('methodology.type.targetFloor')}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom: 9-Step 4px-Locked Scale (Stacked mobile list + sm+ table) */}
      <div className="sm:hidden">
        {TYPE_SCALE.map((row, idx) => (
          <div
            key={row.step}
            className={cn('flex flex-col gap-2 px-4 py-3.5', idx > 0 && 'ol-hairline-top')}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex items-center gap-2.5">
                <span className="font-medium text-accent-text">{row.step}</span>
                <span className="ol-tabular text-fg-muted">
                  {row.sizePx}px / {row.linePx}px
                </span>
              </div>
              <span className="ol-tabular text-fg-subtle">{row.ratio}</span>
            </div>
            <div className="min-w-0">
              <span className={cn(row.sampleClass, 'block break-words font-medium text-fg')}>
                {t('methodology.type.specimenText')}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="ol-hairline-bottom text-[11px] font-medium uppercase tracking-[0.04em] text-fg-subtle">
            <tr>
              <th className="px-5 py-3 font-medium">{t('methodology.type.colStep')}</th>
              <th className="px-5 py-3 font-medium">{t('methodology.type.colSizeLeading')}</th>
              <th className="px-5 py-3 font-medium">{t('methodology.type.colRatio')}</th>
              <th className="px-5 py-3 font-medium">{t('methodology.type.colSpecimen')}</th>
            </tr>
          </thead>
          <tbody>
            {TYPE_SCALE.map((row) => (
              <tr key={row.step} className="ol-hairline-top">
                <td className="px-5 py-2.5 font-mono font-medium text-accent-text">{row.step}</td>
                <td className="ol-tabular px-5 py-2.5 font-mono text-fg-muted">
                  {row.sizePx}px / {row.linePx}px
                </td>
                <td className="ol-tabular px-5 py-2.5 font-mono text-fg-subtle">{row.ratio}</td>
                <td className="px-5 py-2.5">
                  <span className={cn(row.sampleClass, 'font-medium text-fg')}>
                    {t('methodology.type.specimenText')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
