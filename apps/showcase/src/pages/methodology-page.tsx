import {
  Activity,
  Anchor,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  Lock,
  Shield,
  Sparkles,
  Type,
} from 'lucide-react';
import { ColorOpticsLab } from '@/components/playgrounds/color-optics-lab';
import { ConcentricityLab } from '@/components/playgrounds/concentricity-lab';
import { KineticOpticsLab } from '@/components/playgrounds/kinetic-optics-lab';
import { MaterialInspector } from '@/components/playgrounds/material-inspector';
import { TypographyLab } from '@/components/playgrounds/typography-lab';
import { Badge } from '@/components/ui/badge';
import { type MessageKey, useI18n } from '@/lib/i18n';

const AXIOM_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const HIG_LAYERS: readonly {
  num: string;
  tag: string;
  titleKey: MessageKey;
  descKey: MessageKey;
}[] = [
  {
    num: 'L1',
    tag: 'docs/hig/context/ (5)',
    titleKey: 'methodology.hig.layer1Title',
    descKey: 'methodology.hig.layer1Desc',
  },
  {
    num: 'L2',
    tag: 'visual/ (9) + behavior/ (11)',
    titleKey: 'methodology.hig.layer2Title',
    descKey: 'methodology.hig.layer2Desc',
  },
  {
    num: 'L3',
    tag: 'components/ (17) + DESIGN.md',
    titleKey: 'methodology.hig.layer3Title',
    descKey: 'methodology.hig.layer3Desc',
  },
  {
    num: 'L4',
    tag: 'compositions/ (4) + 9px Blur',
    titleKey: 'methodology.hig.layer4Title',
    descKey: 'methodology.hig.layer4Desc',
  },
];

const JUMP_LINKS: readonly { href: string; labelKey: MessageKey }[] = [
  { href: '#hig', labelKey: 'methodology.jump.hig' },
  { href: '#spatial', labelKey: 'methodology.jump.spatial' },
  { href: '#axioms', labelKey: 'methodology.jump.axioms' },
  { href: '#concentric', labelKey: 'methodology.jump.concentric' },
  { href: '#material', labelKey: 'methodology.jump.material' },
  { href: '#typography', labelKey: 'methodology.jump.typography' },
  { href: '#color', labelKey: 'methodology.jump.color' },
  { href: '#kinetics', labelKey: 'methodology.jump.kinetics' },
];

export function MethodologyPage() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {/* Calm Pure-Carbon Editorial Hero */}
      <section className="flex flex-col items-start gap-4 pt-1">
        <span className="ol-eyebrow-pill">
          <Compass className="size-3.5 text-fg-muted" aria-hidden="true" />
          <span>{t('methodology.eyebrow')}</span>
        </span>

        <h1 className="max-w-3xl text-balance text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-fg sm:text-[42px]">
          {t('methodology.h1')}
        </h1>

        <p className="ol-text-prose m-0 max-w-3xl text-sm text-fg-muted sm:text-[15px]">
          {t('methodology.lead')}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {JUMP_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="ol-pill-chip inline-flex h-8 items-center justify-center px-3.5 text-xs font-medium"
            >
              {t(link.labelKey)}
            </a>
          ))}
        </div>
      </section>

      {/* Section 00: 4-Layer Single-Responsibility Atomic HIG & 9px Blur Test */}
      <section id="hig" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <BookOpen className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.hig.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.hig.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">{t('methodology.hig.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {HIG_LAYERS.map((layer) => (
            <div
              key={layer.num}
              className="ol-bezel-card ol-surface-card flex flex-col gap-2.5 rounded-[20px] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="neutral" mono>
                  {layer.num}
                </Badge>
                <span className="font-mono text-[11px] text-fg-subtle">{layer.tag}</span>
              </div>
              <h3 className="text-sm font-medium tracking-tight text-fg">{t(layer.titleKey)}</h3>
              <p className="m-0 text-xs leading-relaxed text-fg-muted">{t(layer.descKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 01: Formal Overlay Placement Theory & Vertical Spatial Stability Law */}
      <section id="spatial" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Anchor className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.spatial.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.spatial.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">{t('methodology.spatial.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="ol-bezel-card ol-surface-card flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex flex-col items-start gap-2">
              <Badge tone="neutral" mono>
                {t('methodology.spatial.placementDoc')}
              </Badge>
              <div className="flex items-center gap-2">
                <Anchor className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <h3 className="text-base font-medium text-fg">
                  {t('methodology.spatial.placementTitle')}
                </h3>
              </div>
            </div>
            <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.placement1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.placement2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.placement3')}</span>
              </li>
            </ul>
          </div>

          <div className="ol-bezel-card ol-surface-card flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex flex-col items-start gap-2">
              <Badge tone="success" mono>
                {t('methodology.spatial.stabilityDoc')}
              </Badge>
              <div className="flex items-center gap-2">
                <Lock className="size-4 shrink-0 text-success-text" aria-hidden="true" />
                <h3 className="text-base font-medium text-fg">
                  {t('methodology.spatial.stabilityTitle')}
                </h3>
              </div>
            </div>
            <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-success-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.stability1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-success-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.stability2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-1 size-4 shrink-0 text-success-text"
                  aria-hidden="true"
                />
                <span>{t('methodology.spatial.stability3')}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Research Synthesis: Apple macOS + Huawei HarmonyOS */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            {t('methodology.synth.eyebrow')}
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.synth.title')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="ol-bezel-card ol-surface-card flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-medium text-fg">{t('methodology.synth.appleTitle')}</h3>
              <Badge tone="neutral" mono>
                macOS HIG
              </Badge>
            </div>
            <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.apple1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.apple2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.apple3')}</span>
              </li>
            </ul>
          </div>

          <div className="ol-bezel-card ol-surface-card flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-medium text-fg">
                {t('methodology.synth.huaweiTitle')}
              </h3>
              <Badge tone="neutral" mono>
                HarmonyOS
              </Badge>
            </div>
            <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-fg-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.huawei1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.huawei2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
                <span>{t('methodology.synth.huawei3')}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 10-Axiom Specification Matrix (Opaque Pure-Carbon Bezel Cards) */}
      <section id="axioms" className="ol-section-auto flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            {t('methodology.axioms.eyebrow')}
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.axioms.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">{t('methodology.axioms.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {AXIOM_NUMBERS.map((num) => (
            <div
              key={num}
              className="ol-bezel-card ol-surface-card flex flex-col gap-2.5 rounded-[20px] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="neutral" mono>
                  {String(num).padStart(2, '0')}
                </Badge>
                <span className="font-mono text-[11px] text-fg-subtle">
                  {num <= 4
                    ? 'Optical'
                    : num <= 6
                      ? 'Kinetic'
                      : num <= 9
                        ? '120Hz Metal'
                        : 'Dual-Polarity'}
                </span>
              </div>
              <h3 className="text-sm font-medium tracking-tight text-fg">
                {t(`methodology.axiom.${num}.title`)}
              </h3>
              <p className="m-0 text-xs leading-relaxed text-fg-muted">
                {t(`methodology.axiom.${num}.desc`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Playground 1: Concentricity Lab */}
      <section id="concentric" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Sparkles className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.concentric.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.concentric.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">
            {t('methodology.concentric.subtitle')}
          </p>
        </div>
        <ConcentricityLab />
      </section>

      {/* Playground 2: Material & Lighting Inspector */}
      <section id="material" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Layers className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.material.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.material.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">
            {t('methodology.material.subtitle')}
          </p>
        </div>
        <MaterialInspector />
      </section>

      {/* Playground 3: Typography & Proportion Lab */}
      <section id="typography" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Type className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.type.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.type.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">{t('methodology.type.subtitle')}</p>
        </div>
        <TypographyLab />
      </section>

      {/* Playground 4: Color Optics & WCAG Matrix */}
      <section id="color" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            {t('methodology.color.eyebrow')}
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.color.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">{t('methodology.color.subtitle')}</p>
        </div>
        <ColorOpticsLab />
      </section>

      {/* Playground 5: Kinetic Optics & Telemetry Lab (Axioms 5-9) */}
      <section id="kinetics" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Activity className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.kinetics.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.kinetics.title')}
          </h2>
          <p className="m-0 max-w-3xl text-sm text-fg-muted">
            {t('methodology.kinetics.subtitle')}
          </p>
        </div>
        <KineticOpticsLab />
      </section>

      {/* Tactile Motion & Accessibility Media Matrix (Opaque L2 Cards) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
            <Shield className="size-3.5 text-fg-muted" aria-hidden="true" />
            <span>{t('methodology.a11y.eyebrow')}</span>
          </span>
          <h2 className="text-xl font-medium tracking-[-0.02em] text-fg sm:text-2xl">
            {t('methodology.a11y.title')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="ol-bezel-card ol-surface-card rounded-[20px] p-5">
            <Badge tone="neutral" mono>
              prefers-reduced-transparency
            </Badge>
            <p className="mt-2.5 mb-0 text-sm leading-relaxed text-fg-muted">
              {t('methodology.a11y.reducedTransparency')}
            </p>
          </div>
          <div className="ol-bezel-card ol-surface-card rounded-[20px] p-5">
            <Badge tone="neutral" mono>
              prefers-reduced-motion
            </Badge>
            <p className="mt-2.5 mb-0 text-sm leading-relaxed text-fg-muted">
              {t('methodology.a11y.reducedMotion')}
            </p>
          </div>
          <div className="ol-bezel-card ol-surface-card rounded-[20px] p-5">
            <Badge tone="neutral" mono>
              prefers-contrast: more
            </Badge>
            <p className="mt-2.5 mb-0 text-sm leading-relaxed text-fg-muted">
              {t('methodology.a11y.contrastMore')}
            </p>
          </div>
          <div className="ol-bezel-card ol-surface-card rounded-[20px] p-5">
            <Badge tone="neutral" mono>
              forced-colors: active
            </Badge>
            <p className="mt-2.5 mb-0 text-sm leading-relaxed text-fg-muted">
              {t('methodology.a11y.forcedColors')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
