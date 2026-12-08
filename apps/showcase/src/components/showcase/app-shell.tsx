import {
  Activity,
  Blocks,
  Compass,
  Gauge,
  Layers,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  CommandPalette,
  type PaletteItem,
  useCommandPaletteShortcut,
} from '@/components/ui/command-palette';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { ThinkingOrbBead } from '@/components/ui/thinking-orb';
import { ACCENT_OPTIONS } from '@/data/showcase-data';
import { type MessageKey, useI18n } from '@/lib/i18n';
import { type AppRoute, Link, useRouter } from '@/lib/router';
import { playTactileClick, useSoundPreference } from '@/lib/sound';
import {
  type AccentId,
  DEFAULT_ACCENT,
  getAccent,
  getEffectiveMode,
  getThemeMode,
  setAccent,
  setThemeMode,
  type ThemeMode,
  useThemeVersion,
} from '@/lib/theme-bridge';
import { usePointerLightField } from '@/lib/use-pointer-light';
import { cn } from '@/lib/utils';
import { BrandMark } from './brand-mark';

export type DensityMode = 'compact' | 'comfortable';

const STORAGE_THEME = 'ol.showcase.theme';
const STORAGE_ACCENT = 'ol.showcase.accent';
const STORAGE_DENSITY = 'ol.showcase.density';

function getDomDensity(): DensityMode {
  if (typeof document === 'undefined') return 'compact';
  return document.documentElement.getAttribute('data-density') === 'comfortable'
    ? 'comfortable'
    : 'compact';
}

function setDomDensity(next: DensityMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-density', next);
  try {
    window.localStorage.setItem(STORAGE_DENSITY, next);
  } catch {
    // Ignore storage errors
  }
}

interface ShowcaseControlsContextValue {
  themeMode: ThemeMode;
  effectiveMode: 'light' | 'dark';
  accent: AccentId;
  density: DensityMode;
  soundEnabled: boolean;
  updateThemeMode: (mode: ThemeMode) => void;
  updateAccent: (next: AccentId) => void;
  updateDensity: (next: DensityMode) => void;
  setSoundEnabled: (next: boolean) => void;
  openCommandPalette: () => void;
}

const ShowcaseControlsContext = createContext<ShowcaseControlsContextValue | null>(null);

export function useShowcaseControls(): ShowcaseControlsContextValue {
  const ctx = useContext(ShowcaseControlsContext);
  if (!ctx) {
    throw new Error('useShowcaseControls must be used within AppShell');
  }
  return ctx;
}

const NAV_ITEMS: readonly { to: AppRoute; labelKey: MessageKey; icon: ReactNode }[] = [
  { to: '/', labelKey: 'nav.overview', icon: <Layers className="size-4" aria-hidden="true" /> },
  {
    to: '/registry',
    labelKey: 'nav.registry',
    icon: <Blocks className="size-4" aria-hidden="true" />,
  },
  {
    to: '/patterns',
    labelKey: 'nav.patterns',
    icon: <ShieldCheck className="size-4" aria-hidden="true" />,
  },
  {
    to: '/workbench',
    labelKey: 'nav.workbench',
    icon: <Activity className="size-4" aria-hidden="true" />,
  },
  {
    to: '/methodology',
    labelKey: 'nav.methodology',
    icon: <Compass className="size-4" aria-hidden="true" />,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { locale, setLocale, t } = useI18n();
  const { route, navigate } = useRouter();
  const themeVersion = useThemeVersion();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useSoundPreference();

  usePointerLightField(shellRef);

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getThemeMode());
  const [effectiveMode, setEffectiveModeState] = useState<'light' | 'dark'>(() =>
    getEffectiveMode(),
  );
  const [accent, setAccentState] = useState<AccentId>(() => getAccent() ?? DEFAULT_ACCENT);
  const [density, setDensityState] = useState<DensityMode>(() => getDomDensity());

  // Sync state if external MutationObserver changes attributes (e.g., E2E script)
  useEffect(() => {
    void themeVersion;
    setThemeModeState(getThemeMode());
    setEffectiveModeState(getEffectiveMode());
    setAccentState(getAccent() ?? DEFAULT_ACCENT);
    setDensityState(getDomDensity());
  }, [themeVersion]);

  const updateThemeMode = useCallback((mode: ThemeMode) => {
    setThemeMode(mode);
    setThemeModeState(mode);
    setEffectiveModeState(getEffectiveMode());
    playTactileClick('toggle');
    try {
      window.localStorage.setItem(STORAGE_THEME, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateAccent = useCallback((next: AccentId) => {
    setAccent(next);
    setAccentState(next);
    playTactileClick('tick');
    try {
      window.localStorage.setItem(STORAGE_ACCENT, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateDensity = useCallback((next: DensityMode) => {
    setDomDensity(next);
    setDensityState(next);
    playTactileClick('tick');
  }, []);

  const openCommandPalette = useCallback(() => {
    playTactileClick('snap');
    setPaletteOpen(true);
  }, []);

  const cycleAccent = useCallback(() => {
    const idx = ACCENT_OPTIONS.findIndex((opt) => opt.id === accent);
    const nextOpt = ACCENT_OPTIONS[(idx + 1) % ACCENT_OPTIONS.length] ?? ACCENT_OPTIONS[0];
    if (nextOpt) {
      updateAccent(nextOpt.id);
    }
  }, [accent, updateAccent]);

  const activeAccentOption = useMemo(
    () => ACCENT_OPTIONS.find((opt) => opt.id === accent) ?? ACCENT_OPTIONS[0],
    [accent],
  );

  useCommandPaletteShortcut(openCommandPalette, true);

  // Focus first visible [data-page-search] input when pressing '/' outside inputs/modals
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (paletteOpen || mobileNavOpen) return;

      const target =
        (event.target as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
      if (target) {
        if (target.closest('input, textarea, select')) return;
        if (
          target.isContentEditable ||
          target.closest('[contenteditable=""], [contenteditable="true"]')
        ) {
          return;
        }
      }

      const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"]');
      for (const dialog of dialogs) {
        if (dialog.getClientRects().length > 0) return;
      }

      const inputs = document.querySelectorAll<HTMLInputElement>('[data-page-search]');
      for (const input of inputs) {
        if (input.disabled) continue;
        const style = window.getComputedStyle(input);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (input.getClientRects().length === 0) continue;
        event.preventDefault();
        input.focus();
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, mobileNavOpen]);

  const paletteItems = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'route-overview',
        label: t('nav.overview'),
        description: t('cmd.route.overview.desc'),
        group: t('cmd.group.routes'),
        keywords: [
          'Overview',
          'Gallery',
          'Tokens',
          'Chamber',
          'Orb',
          'LiquidGooey',
          'MetalRing',
          'VoiceWave',
          'ImageReveal',
          '概览',
          '画廊',
        ],
        onSelect: () => navigate('/'),
      },
      {
        id: 'route-registry',
        label: t('nav.registry'),
        description: t('cmd.route.registry.desc'),
        group: t('cmd.group.routes'),
        keywords: [
          'Registry',
          '62',
          'Components',
          'Studio',
          'Playground',
          'Slider',
          'ScrubSlider',
          'SpringCurve',
          'Physics FX',
          'Prompt',
          '组件工作室',
          '组件配方',
          '源码',
        ],
        onSelect: () => navigate('/registry'),
      },
      {
        id: 'route-patterns',
        label: t('nav.patterns'),
        description: t('cmd.route.patterns.desc'),
        group: t('cmd.group.routes'),
        keywords: ['Patterns', 'Auth', 'OTP', 'Vault', 'CSP', '设计模式', '认证'],
        onSelect: () => navigate('/patterns'),
      },
      {
        id: 'route-workbench',
        label: t('nav.workbench'),
        description: t('cmd.route.workbench.desc'),
        group: t('cmd.group.routes'),
        keywords: ['Workbench', 'Operations', 'Telemetry', '工作台', '运维'],
        onSelect: () => navigate('/workbench'),
      },
      {
        id: 'route-methodology',
        label: t('nav.methodology'),
        description: t('cmd.route.methodology.desc'),
        group: t('cmd.group.routes'),
        keywords: [
          'Methodology',
          'HIG',
          '47',
          'Placement',
          'Stability',
          'Concentricity',
          'Liquid Glass',
          'Blur Test',
          'Typography',
          '设计方法论',
          '同心圆角',
          '空间定位',
          '零跳动',
        ],
        onSelect: () => navigate('/methodology'),
      },
      {
        id: 'route-benchmark',
        label: t('nav.benchmark'),
        description: t('cmd.route.benchmark.desc'),
        group: t('cmd.group.routes'),
        keywords: ['Benchmark', '120Hz', 'Metal', 'Gold', 'Perf', '黄金基准', '性能'],
        onSelect: () => navigate('/benchmark'),
      },
      {
        id: 'action-cobalt-accent',
        label: t('cmd.action.cobaltAccent'),
        description: t('cmd.action.cobaltAccent.desc'),
        group: t('cmd.group.actions'),
        keywords: ['Cobalt', 'Accent', 'Default', '钴蓝', '默认'],
        onSelect: () => updateAccent('cobalt'),
      },
      {
        id: 'action-toggle-theme',
        label: t('cmd.action.toggleTheme'),
        group: t('cmd.group.actions'),
        keywords: ['Theme', 'Dark', 'Light', '主题', '暗色', '亮色'],
        onSelect: () => updateThemeMode(effectiveMode === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'action-toggle-lang',
        label: t('cmd.action.toggleLang'),
        group: t('cmd.group.actions'),
        keywords: ['Language', 'English', 'Chinese', '语言', '中文'],
        onSelect: () => {
          playTactileClick('tick');
          setLocale(locale === 'en' ? 'zh-CN' : 'en');
        },
      },
      {
        id: 'action-toggle-density',
        label: t('cmd.action.toggleDensity'),
        group: t('cmd.group.actions'),
        keywords: ['Density', 'Compact', 'Comfortable', '密度', '紧凑', '舒适'],
        onSelect: () => updateDensity(density === 'compact' ? 'comfortable' : 'compact'),
      },
    ],
    [
      t,
      navigate,
      updateAccent,
      updateThemeMode,
      effectiveMode,
      setLocale,
      locale,
      updateDensity,
      density,
    ],
  );

  const controlsValue = useMemo<ShowcaseControlsContextValue>(
    () => ({
      themeMode,
      effectiveMode,
      accent,
      density,
      soundEnabled,
      updateThemeMode,
      updateAccent,
      updateDensity,
      setSoundEnabled,
      openCommandPalette,
    }),
    [
      themeMode,
      effectiveMode,
      accent,
      density,
      soundEnabled,
      updateThemeMode,
      updateAccent,
      updateDensity,
      setSoundEnabled,
      openCommandPalette,
    ],
  );

  return (
    <ShowcaseControlsContext.Provider value={controlsValue}>
      <div ref={shellRef} className="ol-cosmic-stage relative flex min-h-screen flex-col text-fg">
        <a href="#main" className="ol-skip-link">
          {t('app.skip')}
        </a>

        {/* Seamless Borderless 68px Header (zero bottom divider line, libraries.dev restraint) */}
        <header className="ol-showcase-header sticky top-0 z-[var(--ol-z-sticky)] border-0">
          <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3 sm:gap-6">
              <Button
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                aria-label={t('nav.menu')}
                onClick={() => {
                  playTactileClick('tick');
                  setMobileNavOpen(true);
                }}
              >
                <MenuIcon className="size-4" aria-hidden="true" />
              </Button>

              <Link
                to="/"
                onClick={() => playTactileClick('tick')}
                className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-1 text-fg transition-opacity hover:opacity-90"
              >
                <BrandMark small className="size-5 shrink-0" />
                <span className="hidden truncate text-[15px] font-medium tracking-[-0.015em] sm:inline">
                  <span className="text-fg">Tact</span>
                  <span className="text-fg-muted"> · openlinkos</span>
                </span>
              </Link>

              <nav aria-label={t('nav.primary')} className="hidden items-center gap-1 md:flex">
                {NAV_ITEMS.map((item) => {
                  const active = route === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => playTactileClick('tick')}
                      className={cn(
                        'inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-100',
                        active
                          ? 'ol-nav-active'
                          : 'text-fg-muted hover:bg-fill-subtle hover:text-fg',
                      )}
                    >
                      {t(item.labelKey)}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* 36px Soft Pill Search ⌘K Trigger */}
              <button
                type="button"
                aria-label={t('cmd.trigger')}
                onClick={openCommandPalette}
                className="ol-header-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium cursor-pointer"
              >
                <Search className="size-3.5 text-fg-subtle" aria-hidden="true" />
                <span className="hidden lg:inline">{t('cmd.short')}</span>
                <kbd className="ol-kbd hidden sm:inline">⌘K</kbd>
              </button>

              {/* 36px Soft Pill Appearance Popover Trigger */}
              <Popover>
                <PopoverTrigger
                  data-ol-appearance-trigger="true"
                  aria-label={t('controls.appearance')}
                  onClick={() => playTactileClick('tick')}
                  className="ol-header-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium cursor-pointer"
                >
                  <ThinkingOrbBead accent={accent} />
                  <SlidersHorizontal className="size-3.5 text-fg-subtle" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('controls.appearance')}</span>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={10}
                  className="w-[320px] max-w-[calc(100vw-24px)] p-4"
                >
                  <div className="flex flex-col gap-4">
                    <PopoverHeader>
                      <PopoverTitle>{t('controls.appearance')}</PopoverTitle>
                      <PopoverDescription>{t('controls.appearanceDesc')}</PopoverDescription>
                    </PopoverHeader>

                    {/* 1. Theme (Light / Dark / System) */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-fg-muted">
                        {t('controls.theme')}
                      </span>
                      <SegmentedControl
                        ariaLabel={t('controls.theme')}
                        value={themeMode}
                        onValueChange={updateThemeMode}
                        size="xs"
                        shape="pill"
                        equalWidth
                        className="w-full"
                        options={[
                          {
                            value: 'light',
                            label: t('theme.light'),
                            icon: <Sun className="size-3.5" aria-hidden="true" />,
                            ariaLabel: t('theme.light'),
                          },
                          {
                            value: 'dark',
                            label: t('theme.dark'),
                            icon: <Moon className="size-3.5" aria-hidden="true" />,
                            ariaLabel: t('theme.dark'),
                          },
                          {
                            value: 'system',
                            label: t('theme.system'),
                            icon: <Monitor className="size-3.5" aria-hidden="true" />,
                            ariaLabel: t('theme.system'),
                          },
                        ]}
                      />
                    </div>

                    {/* 2. 6-Jewel Accent Picker */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-fg-muted">
                        {t('controls.accent')}
                      </span>
                      <fieldset
                        aria-label={t('controls.accent')}
                        className="m-0 grid grid-cols-2 gap-1.5 border-0 p-0"
                      >
                        {ACCENT_OPTIONS.map((item) => {
                          const selected = accent === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              data-accent-option={item.id}
                              aria-label={t(item.labelKey)}
                              title={t(item.labelKey)}
                              aria-pressed={selected}
                              onClick={() => updateAccent(item.id)}
                              className="ol-jewel-chip inline-flex h-8 items-center gap-2 px-3 text-left text-xs font-medium cursor-pointer"
                            >
                              <ThinkingOrbBead accent={item.id} />
                              <span>{t(item.shortLabelKey)}</span>
                            </button>
                          );
                        })}
                      </fieldset>
                    </div>

                    {/* 3. Density */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-fg-muted">
                        {t('controls.density')}
                      </span>
                      <SegmentedControl
                        ariaLabel={t('controls.density')}
                        value={density}
                        onValueChange={updateDensity}
                        size="xs"
                        shape="pill"
                        equalWidth
                        className="w-full"
                        options={[
                          { value: 'compact', label: t('density.compact') },
                          { value: 'comfortable', label: t('density.comfortable') },
                        ]}
                      />
                    </div>

                    {/* 4. Language */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-fg-muted">
                        {t('controls.language')}
                      </span>
                      <SegmentedControl
                        ariaLabel={t('controls.language')}
                        value={locale}
                        onValueChange={(next) => {
                          playTactileClick('tick');
                          setLocale(next);
                        }}
                        size="xs"
                        shape="pill"
                        equalWidth
                        className="w-full"
                        options={[
                          { value: 'en', label: 'EN', ariaLabel: 'English' },
                          { value: 'zh-CN', label: '中文', ariaLabel: '简体中文' },
                        ]}
                      />
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* 36px Translucent Surgical Cobalt Pill (libraries.dev Get Pro restraint) */}
              <button
                type="button"
                onClick={() => {
                  playTactileClick('snap');
                  navigate('/registry');
                }}
                className="ol-pill-tinted hidden h-9 items-center px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer sm:inline-flex"
              >
                {t('nav.mitBadge')}
              </button>
            </div>
          </div>
        </header>

        <main
          id="main"
          className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8"
        >
          {children}
        </main>

        {/* Generous pb-24 ensures the floating bottom utility dock NEVER overlaps footer links/copy */}
        <footer className="ol-hairline-top relative z-10 pb-24">
          <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 pt-7 pb-6 text-xs text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <BrandMark small className="size-4 opacity-80" />
              <span>{t('app.footer.note')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span>{t('app.footer.freeService')}</span>
              <Link
                to="/benchmark"
                className="ol-pill-chip inline-flex h-7 items-center gap-1.5 px-2.5 font-mono text-[11px] font-medium"
              >
                <Gauge className="size-3" aria-hidden="true" />
                <span>{t('nav.benchmark')}</span>
              </Link>
            </div>
          </div>
        </footer>

        {/* Floating Bottom Hardware Utility Dock (Skiper UI × SmoothUI × HeroUI v3) */}
        <section
          data-ol-floating-dock="true"
          aria-label={t('dock.aria')}
          className="ol-dock-floating ol-showcase-dock fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1"
        >
          {/* 1. Optional Mechanical Tactile Micro-Sound Toggle (OFF by default) */}
          <button
            type="button"
            data-ol-dock-sound="true"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? t('dock.soundOn') : t('dock.soundOff')}
            title={soundEnabled ? t('dock.soundOn') : t('dock.soundOff')}
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="ol-pill-chip inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="size-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t('dock.sound')}</span>
          </button>

          <span aria-hidden="true" className="ol-dock-divider" />

          {/* 2. Instant Dark / Light Polarity Toggle */}
          <button
            type="button"
            data-ol-dock-theme="true"
            aria-label={t('dock.themeToggle')}
            title={t('dock.themeToggle')}
            onClick={() => updateThemeMode(effectiveMode === 'dark' ? 'light' : 'dark')}
            className="ol-pill-chip inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            {effectiveMode === 'dark' ? (
              <Moon className="size-3.5" aria-hidden="true" />
            ) : (
              <Sun className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {effectiveMode === 'dark' ? t('theme.dark') : t('theme.light')}
            </span>
          </button>

          {/* 3. Instant EN / 中文 Locale Toggle */}
          <button
            type="button"
            data-ol-dock-lang="true"
            aria-label={t('dock.langToggle')}
            title={t('dock.langToggle')}
            onClick={() => {
              playTactileClick('tick');
              setLocale(locale === 'en' ? 'zh-CN' : 'en');
            }}
            className="ol-pill-chip inline-flex h-8 items-center px-2.5 font-mono text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            {locale === 'en' ? '中文' : 'EN'}
          </button>

          {/* 4. 6-Jewel Accent Dot Cycler */}
          <button
            type="button"
            data-ol-dock-accent="true"
            aria-label={`${t('dock.accentCycle')}: ${activeAccentOption ? t(activeAccentOption.shortLabelKey) : accent}`}
            title={activeAccentOption ? t(activeAccentOption.labelKey) : accent}
            onClick={cycleAccent}
            className="ol-pill-chip inline-flex size-8 items-center justify-center p-0 cursor-pointer"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2.5 rounded-full',
                activeAccentOption?.swatchClass ?? 'ol-swatch-cobalt',
              )}
            />
          </button>

          <span aria-hidden="true" className="ol-dock-divider" />

          {/* 5. ⌘K Search Trigger */}
          <button
            type="button"
            data-ol-dock-search="true"
            aria-label={t('cmd.trigger')}
            title={t('cmd.trigger')}
            onClick={openCommandPalette}
            className="ol-pill-chip inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span className="font-mono text-[11px]">⌘K</span>
          </button>
        </section>

        {/* Mobile Navigation Drawer */}
        <Drawer open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <DrawerContent size="sm" closeLabel={t('drawer.close')}>
            <DrawerHeader>
              <DrawerTitle>{t('nav.menuTitle')}</DrawerTitle>
              <DrawerDescription>{t('app.tagline')}</DrawerDescription>
            </DrawerHeader>
            <DrawerBody className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = route === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => {
                      playTactileClick('tick');
                      setMobileNavOpen(false);
                    }}
                    className={cn(
                      'flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                      active ? 'ol-nav-active' : 'text-fg-muted hover:bg-fill-subtle hover:text-fg',
                    )}
                  >
                    {item.icon}
                    <span>{t(item.labelKey)}</span>
                  </Link>
                );
              })}

              <div className="ol-hairline-top mt-2 pt-3">
                <Link
                  to="/benchmark"
                  onClick={() => {
                    playTactileClick('tick');
                    setMobileNavOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-fill-subtle hover:text-fg"
                >
                  <Gauge className="size-4" aria-hidden="true" />
                  <span>{t('nav.benchmark')}</span>
                </Link>
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>

        {/* Global Command Palette (⌘K) */}
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          items={paletteItems}
          title={t('cmd.title')}
          placeholder={t('cmd.placeholder')}
          emptyText={t('cmd.empty')}
          searchingText={t('cmd.searching')}
          escLabel={t('cmd.esc')}
          navigateLabel={t('cmd.navigate')}
          selectLabel={t('cmd.select')}
        />
      </div>
    </ShowcaseControlsContext.Provider>
  );
}
