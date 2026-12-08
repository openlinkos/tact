import {
  Activity,
  ArrowUpRight,
  AudioWaveform,
  Circle,
  Columns2,
  Droplets,
  Image as ImageIcon,
  MessageSquare,
  Orbit,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShowcaseControls } from '@/components/showcase/app-shell';
import { Badge } from '@/components/ui/badge';
import {
  BorderBeam,
  type BorderBeamFamily,
  type BorderBeamLook,
} from '@/components/ui/border-beam';
import { Button } from '@/components/ui/button';
import { ImageReveal } from '@/components/ui/image-reveal';
import { LiquidGooey, type LiquidGooeyPreset } from '@/components/ui/liquid-gooey';
import { MetalRing, type MetalRingVariant } from '@/components/ui/metal-ring';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { ScrubSlider } from '@/components/ui/slider';
import { SpringCurve } from '@/components/ui/spring-curve';
import { StatusPill } from '@/components/ui/status-pill';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThinkingOrb, ThinkingOrbBead, type ThinkingOrbState } from '@/components/ui/thinking-orb';
import { VoiceWave, type VoiceWaveVariant } from '@/components/ui/voice-wave';
import { ACCENT_OPTIONS } from '@/data/showcase-data';
import { type CvdMode, contrastRatio, simulateCvdHex } from '@/lib/color-math';
import { type MessageKey, useI18n } from '@/lib/i18n';
import { useRouter } from '@/lib/router';
import { playTactileClick } from '@/lib/sound';
import { readCssTokens, useThemeVersion } from '@/lib/theme-bridge';

type GalleryFilter = 'all' | 'fx' | 'motion' | 'core';

const INSPECTED_TOKENS: readonly { name: string; groupKey: MessageKey; isColor?: boolean }[] = [
  { name: '--ol-surface-canvas', groupKey: 'layer.surface', isColor: true },
  { name: '--ol-surface-stage', groupKey: 'layer.surface', isColor: true },
  { name: '--ol-surface-card', groupKey: 'layer.surface', isColor: true },
  { name: '--ol-surface-well', groupKey: 'layer.surface', isColor: true },
  { name: '--ol-color-fg', groupKey: 'layer.ink', isColor: true },
  { name: '--ol-color-fg-muted', groupKey: 'layer.ink', isColor: true },
  { name: '--ol-color-accent-solid', groupKey: 'layer.accent', isColor: true },
  { name: '--ol-accent-tint-fg', groupKey: 'layer.accent', isColor: true },
  { name: '--ol-radius-bezel-outer', groupKey: 'layer.geometry' },
  { name: '--ol-radius-bezel-inner', groupKey: 'layer.geometry' },
];

const SERIES_TOKEN_NAMES = [
  '--ol-color-series-1',
  '--ol-color-series-2',
  '--ol-color-series-3',
  '--ol-color-series-4',
  '--ol-color-series-5',
  '--ol-color-series-6',
  '--ol-color-series-7',
  '--ol-color-series-8',
] as const;

const ORB_CYCLE_STATES: readonly ThinkingOrbState[] = [
  'thinking',
  'planning',
  'searching',
  'streaming',
  'listening',
] as const;

const METAL_FINISHES: readonly MetalRingVariant[] = [
  'titanium',
  'chrome',
  'obsidian',
  'gold',
] as const;

const GOOEY_PRESETS: readonly LiquidGooeyPreset[] = ['orbit', 'dock', 'split'] as const;

const BEAM_LOOKS: readonly { family: BorderBeamFamily; look: BorderBeamLook }[] = [
  { family: 'rotate', look: 'glow' },
  { family: 'rotate', look: 'dither' },
  { family: 'pulse', look: 'mono' },
];

export function OverviewPage() {
  const { locale, t, formatNumber } = useI18n();
  const { navigate } = useRouter();
  const { accent, density, updateAccent } = useShowcaseControls();
  const themeVersion = useThemeVersion();
  const isZh = locale === 'zh-CN';

  // Playable gallery state
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('all');
  const [orbIndex, setOrbIndex] = useState(0);
  const [beamIndex, setBeamIndex] = useState(0);
  const [metalIndex, setMetalIndex] = useState(0);
  const [gooeyIndex, setGooeyIndex] = useState(0);
  const [voiceVariant, setVoiceVariant] = useState<VoiceWaveVariant>('ring');
  const [revealKey, setRevealKey] = useState(0);
  const [springBounce, setSpringBounce] = useState(0.35);
  const [cvdMode, setCvdMode] = useState<CvdMode>('normal');

  const orbState = ORB_CYCLE_STATES[orbIndex] ?? 'thinking';
  const beamConfig = BEAM_LOOKS[beamIndex] ?? BEAM_LOOKS[0];
  const metalVariant = METAL_FINISHES[metalIndex] ?? 'titanium';
  const gooeyPreset = GOOEY_PRESETS[gooeyIndex] ?? 'orbit';

  const openInStudio = (itemName: string) => {
    playTactileClick('snap');
    navigate('/registry', { search: `?item=${encodeURIComponent(itemName)}` });
  };

  const tokenSnapshot = useMemo(() => {
    void themeVersion;
    return readCssTokens([
      ...INSPECTED_TOKENS.map((item) => item.name),
      ...SERIES_TOKEN_NAMES,
      '--ol-color-bg',
      '--ol-color-accent-on-solid',
      '--ol-size-control-md',
    ]);
  }, [themeVersion]);

  const fgBgRatio = useMemo(() => {
    return contrastRatio(
      tokenSnapshot['--ol-color-fg'] || '',
      tokenSnapshot['--ol-color-bg'] || '',
    );
  }, [tokenSnapshot]);

  const accentBtnRatio = useMemo(() => {
    return contrastRatio(
      tokenSnapshot['--ol-color-accent-on-solid'] || '',
      tokenSnapshot['--ol-color-accent-solid'] || '',
    );
  }, [tokenSnapshot]);

  const cvdReserveBanner = useMemo(() => {
    if (accent === 'cerulean') {
      return { active: true, text: t('overview.cvd.reserveCerulean') };
    }
    if (accent === 'solar') {
      return { active: true, text: t('overview.cvd.reserveSolar') };
    }
    if (accent === 'crimson') {
      return { active: true, text: t('overview.cvd.reserveCrimson') };
    }
    return { active: false, text: t('overview.cvd.reserveIdle') };
  }, [accent, t]);

  const showFx = galleryFilter === 'all' || galleryFilter === 'fx';
  const showMotion = galleryFilter === 'all' || galleryFilter === 'motion';
  const showCore = galleryFilter === 'all' || galleryFilter === 'core';

  return (
    <div className="flex flex-col gap-20 sm:gap-24">
      {/* Editorial Pure-Carbon Hero Framed by 5 130x130 Concentric Pure-Object Floating Tiles (libraries.dev) */}
      <section className="relative mx-auto flex w-full max-w-[1060px] flex-col items-center pt-6 pb-8 lg:min-h-[612px] lg:justify-center lg:py-0">
        {/* Centered Editorial Copy + 2 Tactile 32px Pill CTAs */}
        <div className="relative z-10 flex flex-col items-center gap-5 text-center lg:py-36">
          <span className="ol-eyebrow-pill">{t('overview.eyebrow')}</span>

          <h1 className="max-w-[660px] text-balance text-center text-[36px] font-medium leading-[1.07] tracking-[-0.025em] text-fg sm:text-[44px] md:text-[46px]">
            <span>{t('overview.h1Line1')}</span>
            <br />
            <span>{t('overview.h1Line2')}</span>
          </h1>

          <p className="m-0 max-w-[600px] text-pretty text-center text-[15px] leading-relaxed text-fg-muted sm:text-base">
            {t('overview.lead')}
          </p>

          {/* 2 Crisp 32px Pill CTAs: Matte Carbon Hardware Pill + 2% Surgical Cobalt Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              onClick={() => {
                playTactileClick('tick');
                navigate('/registry');
              }}
            >
              {t('overview.cta.browse')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              shape="pill"
              onClick={() => openInStudio('thinking-orb')}
            >
              {t('overview.cta.studio')}
            </Button>
          </div>
        </div>

        {/* 5 Pure-Object 130x130px Concentric Double-Bezel Tiles (ZERO text visible at rest; hover/focus reveals 28px pill) */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block">
          {/* Tile 1: Top-Center — ThinkingOrb (Pure Monochrome White Dot Sphere) */}
          <button
            type="button"
            data-ol-hero-tile="thinking-orb"
            aria-label={t('overview.hero.tile.orb')}
            onClick={() => openInStudio('thinking-orb')}
            className="ol-hero-tile lg:pointer-events-auto lg:absolute lg:top-2 lg:left-[52%] lg:-translate-x-1/2"
          >
            <span className="ol-hero-tile-well">
              <ThinkingOrb
                tone="monochrome"
                state="thinking"
                size="md"
                cursorGravity={true}
                showLabel={false}
                showChamber={false}
              />
            </span>
            <span aria-hidden="true" className="ol-hero-tile-pill">
              {t('overview.hero.tile.orb')}
            </span>
          </button>

          {/* Tile 2: Mid-Left — BorderBeam (1px Pearl Optical Square) */}
          <button
            type="button"
            data-ol-hero-tile="border-beam"
            aria-label={t('overview.hero.tile.beam')}
            onClick={() => openInStudio('border-beam')}
            className="ol-hero-tile lg:pointer-events-auto lg:absolute lg:top-[152px] lg:left-[3%] xl:left-[6%]"
          >
            <span className="ol-hero-tile-well">
              <BorderBeam
                active={true}
                tone="pearl"
                thickness="1"
                family="rotate"
                look="glow"
                speed="normal"
                radius="container"
                className="size-[54px]"
              >
                <span className="ol-bezel-card block size-[54px] rounded-container" />
              </BorderBeam>
            </span>
            <span aria-hidden="true" className="ol-hero-tile-pill">
              {t('overview.hero.tile.beam')}
            </span>
          </button>

          {/* Tile 3: Mid-Right — MetalRing (Hair-Thin Brushed Titanium Ring) */}
          <button
            type="button"
            data-ol-hero-tile="metal-ring"
            aria-label={t('overview.hero.tile.metal')}
            onClick={() => openInStudio('metal-ring')}
            className="ol-hero-tile lg:pointer-events-auto lg:absolute lg:top-[168px] lg:right-[3%] xl:right-[6%]"
          >
            <span className="ol-hero-tile-well">
              <MetalRing variant="titanium" shape="circle" thickness="thin" interactive={true}>
                <span className="block size-11 rounded-full bg-bg-subtle" />
              </MetalRing>
            </span>
            <span aria-hidden="true" className="ol-hero-tile-pill">
              {t('overview.hero.tile.metal')}
            </span>
          </button>

          {/* Tile 4: Bottom-Left — LiquidGooey (Sculptural Monochrome Metaballs) */}
          <button
            type="button"
            data-ol-hero-tile="liquid-gooey"
            aria-label={t('overview.hero.tile.gooey')}
            onClick={() => openInStudio('liquid-gooey')}
            className="ol-hero-tile lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-[14%] xl:left-[17%]"
          >
            <span className="ol-hero-tile-well">
              <LiquidGooey
                tone="monochrome"
                preset="split"
                intensity="normal"
                interactive={true}
                className="size-full"
              />
            </span>
            <span aria-hidden="true" className="ol-hero-tile-pill">
              {t('overview.hero.tile.gooey')}
            </span>
          </button>

          {/* Tile 5: Bottom-Right — ImageReveal (Monochrome Pixel-Matrix Shimmer) */}
          <button
            type="button"
            data-ol-hero-tile="image-reveal"
            aria-label={t('overview.hero.tile.reveal')}
            onClick={() => openInStudio('image-reveal')}
            className="ol-hero-tile lg:pointer-events-auto lg:absolute lg:bottom-1 lg:right-[15%] xl:right-[18%]"
          >
            <span className="ol-hero-tile-well">
              <ImageReveal
                tone="monochrome"
                state="revealing"
                showReplayButton={false}
                className="size-[76px] max-w-none rounded-[10px] border-0"
              />
            </span>
            <span aria-hidden="true" className="ol-hero-tile-pill">
              {t('overview.hero.tile.reveal')}
            </span>
          </button>
        </div>
      </section>

      {/* Section 1: Transitions.dev × Skiper UI Playable Double-Bezel Specimen Gallery */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-5">
          <h2 className="max-w-xl text-[22px] font-medium leading-[1.28] tracking-[-0.02em] sm:text-[26px]">
            <span className="text-fg">{t('overview.gallery.leadStrong')}</span>{' '}
            <span className="text-fg-muted">{t('overview.gallery.leadMuted')}</span>
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-full overflow-x-auto pb-0.5">
              <SegmentedControl
                ariaLabel={t('overview.bento.filterLabel')}
                value={galleryFilter}
                onValueChange={(next) => {
                  playTactileClick('tick');
                  setGalleryFilter(next);
                }}
                size="sm"
                shape="pill"
                options={[
                  { value: 'all', label: t('overview.bento.filterAll') },
                  { value: 'fx', label: t('overview.bento.filterFx') },
                  { value: 'motion', label: t('overview.bento.filterMotion') },
                  { value: 'core', label: t('overview.bento.filterCore') },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                playTactileClick('tick');
                navigate('/registry');
              }}
              className="ol-pill-chip inline-flex h-8 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
            >
              <span>{t('overview.bento.browseAll')}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3-Column 24px-Radius Concentric Double-Bezel Specimen Grid */}
        <div
          data-ol-bento-grid="true"
          className="ol-bento-stage grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {/* Specimen 1: ThinkingOrb */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-5">
                <ThinkingOrb
                  tone="monochrome"
                  state={orbState}
                  size="lg"
                  cursorGravity={true}
                  showChamber={false}
                  showLabel={false}
                />
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setOrbIndex((idx) => (idx + 1) % ORB_CYCLE_STATES.length);
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
                >
                  <span>{t(`pg.orb.${orbState}` as MessageKey)}</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Orbit className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.hero.tile.orb')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.orbDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.hero.tile.orb')}`}
                  onClick={() => openInStudio('thinking-orb')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 2: BorderBeam */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-5">
                <BorderBeam
                  active={true}
                  tone="pearl"
                  thickness="1"
                  family={beamConfig.family}
                  look={beamConfig.look}
                  speed="normal"
                  radius="container"
                  className="w-full max-w-[236px]"
                >
                  <div className="ol-bezel-card flex flex-col gap-1.5 rounded-container p-4 text-left">
                    <span className="text-xs font-medium text-fg">Agent Composer</span>
                    <span className="font-mono text-[11px] text-fg-muted">
                      {beamConfig.family} · {beamConfig.look} · 1px pearl
                    </span>
                  </div>
                </BorderBeam>
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setBeamIndex((idx) => (idx + 1) % BEAM_LOOKS.length);
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center px-3.5 text-xs font-medium cursor-pointer"
                >
                  {t('overview.bento.triggerAnimate')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Sparkles className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.hero.tile.beam')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.beamDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.hero.tile.beam')}`}
                  onClick={() => openInStudio('border-beam')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 3: MetalRing */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-5">
                <MetalRing
                  variant={metalVariant}
                  shape="circle"
                  thickness="normal"
                  interactive={true}
                >
                  <div className="flex size-[84px] items-center justify-center rounded-full bg-bg-subtle">
                    <span className="font-mono text-[11px] text-fg-muted">{metalVariant}</span>
                  </div>
                </MetalRing>
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setMetalIndex((idx) => (idx + 1) % METAL_FINISHES.length);
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center px-3.5 text-xs font-medium cursor-pointer"
                >
                  {t('overview.bento.triggerFinish')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Circle className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.hero.tile.metal')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.metalDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.hero.tile.metal')}`}
                  onClick={() => openInStudio('metal-ring')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 4: LiquidGooey */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-4">
                <LiquidGooey
                  tone="monochrome"
                  preset={gooeyPreset}
                  intensity="normal"
                  interactive={true}
                  className="h-36 w-56"
                />
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setGooeyIndex((idx) => (idx + 1) % GOOEY_PRESETS.length);
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
                >
                  <span>{t('overview.bento.triggerAnimate')}</span>
                  <span className="font-mono text-[11px] text-fg-muted">{gooeyPreset}</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Droplets className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.hero.tile.gooey')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.gooeyDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.hero.tile.gooey')}`}
                  onClick={() => openInStudio('liquid-gooey')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 5: VoiceWave */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-5">
                <VoiceWave
                  tone="monochrome"
                  variant={voiceVariant}
                  intensity="speaking"
                  active={true}
                  className={voiceVariant === 'ring' ? 'size-32' : 'h-24 w-full'}
                />
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('tick');
                    setVoiceVariant((v) => (v === 'ring' ? 'edge' : 'ring'));
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
                >
                  <span>{t('overview.bento.triggerAnimate')}</span>
                  <span className="font-mono text-[11px] text-fg-muted">{voiceVariant}</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <AudioWaveform className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">Voice Wave</h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.voiceDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: Voice Wave`}
                  onClick={() => openInStudio('voice-wave')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 6: ImageReveal */}
          {showFx && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-center overflow-clip p-5">
                <ImageReveal
                  tone="monochrome"
                  state="revealing"
                  replayKey={revealKey}
                  showReplayButton={false}
                  className="h-36 w-52 max-w-full rounded-[12px] border-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick('snap');
                    setRevealKey((k) => k + 1);
                  }}
                  className="ol-pill-btn absolute bottom-4 inline-flex h-8 items-center px-3.5 text-xs font-medium cursor-pointer"
                >
                  {t('overview.bento.triggerReplay')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <ImageIcon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.hero.tile.reveal')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.revealDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.hero.tile.reveal')}`}
                  onClick={() => openInStudio('image-reveal')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 7: SpringCurve & ScrubSlider (DialKit × React Bits) */}
          {showMotion && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col justify-between gap-3 overflow-clip p-4">
                <SpringCurve
                  mode="time"
                  duration={0.55}
                  bounce={springBounce}
                  tone="monochrome"
                  showGrid={true}
                  showMetrics={true}
                />
                <ScrubSlider
                  label={t('pg.bounce')}
                  value={springBounce}
                  min={-0.3}
                  max={0.75}
                  step={0.05}
                  ticks={8}
                  formatValue={(v) => v.toFixed(2)}
                  onValueChange={setSpringBounce}
                />
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Sliders className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.bento.springTitle')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.springDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.bento.springTitle')}`}
                  onClick={() => openInStudio('spring-curve')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 8: Tabs Zero-Jump Grid 1/1 (preserves [role="tablist"] [role="tab"] on / for T5-09) */}
          {showCore && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] items-center justify-center overflow-clip p-4">
                <div className="ol-bezel-card w-full rounded-[16px] p-4">
                  <Tabs defaultValue="a" stabilizeHeight={true}>
                    <TabsList>
                      <TabsTrigger value="a">{t('registry.preview.tabA')}</TabsTrigger>
                      <TabsTrigger value="b" badge={12}>
                        {t('registry.preview.tabB')}
                      </TabsTrigger>
                      <TabsTrigger value="c">{t('registry.preview.tabC')}</TabsTrigger>
                    </TabsList>
                    <TabsContent value="a" className="pt-3 text-xs leading-relaxed text-fg-muted">
                      {t('overview.chamber.tabsNote')}
                    </TabsContent>
                    <TabsContent
                      value="b"
                      className="flex flex-col gap-1 pt-3 font-mono text-xs text-fg-muted"
                    >
                      <span>|ΔH| === 0px · Grid 1/1</span>
                      <span>inert inactive panels</span>
                    </TabsContent>
                    <TabsContent value="c" className="pt-3 font-mono text-xs text-fg-muted">
                      --ol-shadow-bezel-outer · CLS 0.000
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <Columns2 className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.bento.tabsTitle')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.tabsDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.bento.tabsTitle')}`}
                  onClick={() => openInStudio('tabs')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}

          {/* Specimen 9: Popover Smart Top-Start Placement */}
          {showCore && (
            <article className="ol-chamber ol-bezel-card ol-gallery-card ol-surface-card flex min-h-[344px] flex-col gap-3 p-2.5">
              <div className="ol-bezel-well relative flex h-[244px] flex-col items-center justify-end overflow-clip p-5">
                <div className="ol-bezel-card flex w-full flex-col items-start gap-2.5 rounded-[16px] p-4">
                  <span className="font-mono text-[11px] text-fg-subtle">
                    side=&quot;top&quot; · align=&quot;start&quot; · showArrow
                  </span>
                  <Popover>
                    <PopoverTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
                      {t('patterns.csp.popoverBtn')}
                    </PopoverTrigger>
                    <PopoverContent side="top" align="start" sideOffset={8} showArrow={true}>
                      <PopoverHeader>
                        <PopoverTitle>{t('patterns.csp.popoverTitle')}</PopoverTitle>
                        <PopoverDescription>{t('patterns.csp.popoverDesc')}</PopoverDescription>
                      </PopoverHeader>
                      <PopoverFooter>
                        <PopoverClose
                          render={<Button size="sm" variant="secondary" shape="pill" />}
                        >
                          {t('patterns.csp.popoverClose')}
                        </PopoverClose>
                      </PopoverFooter>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ol-specimen-icon" aria-hidden="true">
                    <MessageSquare className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-fg">
                      {t('overview.bento.popoverTitle')}
                    </h3>
                    <p className="m-0 truncate text-[13px] text-fg-muted">
                      {t('overview.bento.popoverDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`${t('overview.bento.openStudio')}: ${t('overview.bento.popoverTitle')}`}
                  onClick={() => openInStudio('popover')}
                  className="ol-pill-chip inline-flex size-8 shrink-0 items-center justify-center p-0 cursor-pointer"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* Section 2: Compact Dual-Card Pure-Carbon Engineering Strip (Live Tokens + Machado CVD Safety) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card A: Live Computed Token & Contrast Bridge */}
        <div className="ol-bezel-card ol-gallery-card ol-surface-card flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-fg-subtle">
                <Activity className="size-3.5" aria-hidden="true" />
                <span>{t('overview.section.tokensEyebrow')}</span>
              </span>
              <h2 className="text-lg font-medium tracking-[-0.015em] text-fg">
                {t('overview.inspector.title')}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={accent === opt.id}
                  onClick={() => updateAccent(opt.id)}
                  className="ol-jewel-chip inline-flex h-7 items-center gap-1.5 px-2.5 text-[11px] font-medium cursor-pointer"
                >
                  <ThinkingOrbBead accent={opt.id} />
                  <span>{t(opt.shortLabelKey)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="ol-stage-matte flex flex-col gap-1 p-3.5">
              <span className="text-[11px] text-fg-muted">{t('overview.inspector.fgOnBg')}</span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="ol-tabular font-mono text-xl font-medium text-fg">
                  {fgBgRatio ? `${formatNumber(fgBgRatio, { maximumFractionDigits: 1 })}:1` : '—'}
                </span>
                <Badge
                  tone={fgBgRatio === null ? 'neutral' : fgBgRatio >= 4.5 ? 'success' : 'danger'}
                  dot
                >
                  AA
                </Badge>
              </div>
            </div>
            <div className="ol-stage-matte flex flex-col gap-1 p-3.5">
              <span className="text-[11px] text-fg-muted">
                {t('overview.inspector.accentOnSolid')}
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="ol-tabular font-mono text-xl font-medium text-fg">
                  {accentBtnRatio
                    ? `${formatNumber(accentBtnRatio, { maximumFractionDigits: 2 })}:1`
                    : '—'}
                </span>
                <Badge
                  tone={
                    accentBtnRatio === null
                      ? 'neutral'
                      : accentBtnRatio >= 4.5
                        ? 'success'
                        : 'danger'
                  }
                  dot
                >
                  AA
                </Badge>
              </div>
            </div>
            <div className="ol-stage-matte flex flex-col gap-1 p-3.5">
              <span className="text-[11px] text-fg-muted">{t('controls.density')}</span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="ol-tabular font-mono text-xl font-medium text-fg">
                  {tokenSnapshot['--ol-size-control-md'] || '2rem'}
                </span>
                <Badge tone="neutral" mono>
                  {t(`density.${density}`)}
                </Badge>
              </div>
            </div>
          </div>

          <div className="ol-stage-matte flex flex-col divide-y divide-border/35 overflow-hidden px-4 py-1">
            {INSPECTED_TOKENS.map((item) => {
              const resolved = tokenSnapshot[item.name] || '';
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <span className="truncate font-mono text-fg">{item.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-2 font-mono text-[11px] text-fg-muted">
                    {item.isColor && (
                      <svg
                        viewBox="0 0 14 14"
                        className="size-3.5 shrink-0 rounded-[4px]"
                        aria-hidden="true"
                      >
                        <rect width="14" height="14" fill={resolved || 'transparent'} />
                      </svg>
                    )}
                    <span className="max-w-[140px] truncate">{resolved || '—'}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card B: Machado CVD 8-Series Vision Safety (preserves Tritanopia SegmentedControl for T5-NEW-06) */}
        <div className="ol-bezel-card ol-gallery-card ol-surface-card flex flex-col justify-between gap-5 p-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[11px] text-fg-subtle">
                {t('overview.section.cvdEyebrow')}
              </span>
              <h2 className="text-lg font-medium tracking-[-0.015em] text-fg">
                {t('overview.cvd.title')}
              </h2>
              <p className="m-0 text-[13px] leading-relaxed text-fg-muted">
                {t('overview.cvd.subtitle')}
              </p>
            </div>

            <div className="max-w-full overflow-x-auto pb-0.5">
              <SegmentedControl
                ariaLabel={t('overview.cvd.modeLabel')}
                value={cvdMode}
                onValueChange={(next) => {
                  playTactileClick('tick');
                  setCvdMode(next);
                }}
                size="xs"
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

          <div className="grid grid-cols-4 gap-2.5">
            {SERIES_TOKEN_NAMES.map((varName, idx) => {
              const rawHex = tokenSnapshot[varName] || '#006bfc';
              const displayHex = simulateCvdHex(rawHex, cvdMode);
              return (
                <div key={varName} className="flex flex-col gap-1.5">
                  <div className="overflow-hidden rounded-[10px]">
                    <svg viewBox="0 0 120 56" className="block h-14 w-full" aria-hidden="true">
                      <rect width="120" height="56" fill={displayHex} />
                    </svg>
                  </div>
                  <span className="font-mono text-[11px] font-medium text-fg">s{idx + 1}</span>
                  <span className="truncate font-mono text-[11px] text-fg-subtle">
                    {displayHex}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="ol-stage-matte flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                tone={cvdReserveBanner.active ? 'warning' : 'success'}
                dot
                className="max-w-full whitespace-normal leading-snug"
              >
                {cvdReserveBanner.text}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-fg-subtle">
                {isZh ? '独立状态语义色' : 'Invariant Status'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <StatusPill status="up" label={t('status.up')} />
                <StatusPill status="degraded" label={t('status.degraded')} />
                <StatusPill status="down" label={t('status.down')} />
                <StatusPill status="maintenance" label={t('status.maintenance')} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
