import {
  Activity,
  CheckCircle2,
  Compass,
  Cpu,
  FolderOpen,
  Inbox,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useShowcaseControls } from '@/components/showcase/app-shell';
import { BrandMark } from '@/components/showcase/brand-mark';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Alert, type AlertTone, type AlertVariant } from '@/components/ui/alert';
import {
  AppShellBody,
  AppShellHeader,
  AppShellInspector,
  AppShellSidebar,
  AppShell as RegistryAppShell,
} from '@/components/ui/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge, type BadgeTone, type BadgeVariant } from '@/components/ui/badge';
import {
  BorderBeam,
  type BorderBeamFamily,
  type BorderBeamLook,
  type BorderBeamSpeed,
  type BorderBeamThickness,
  type BorderBeamTone,
} from '@/components/ui/border-beam';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  Button,
  type ButtonShape,
  type ButtonSize,
  type ButtonVariant,
} from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ChartBridge, type ChartSeries } from '@/components/ui/chart-bridge';
import { Checkbox, CheckboxGroup } from '@/components/ui/checkbox';
import { CodeBlock, InlineCode } from '@/components/ui/code-block';
import { type ComboboxOption, SimpleCombobox } from '@/components/ui/combobox';
import { CommandPalette, type PaletteItem } from '@/components/ui/command-palette';
import { type Column, DataTable } from '@/components/ui/data-table';
import {
  DescriptionItem,
  DescriptionList,
  type DescriptionListLayout,
} from '@/components/ui/description-list';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { EmptyState, type EmptyStateVariant } from '@/components/ui/empty-state';
import { ClearableInput, FormField, PasswordInput } from '@/components/ui/field';
import { HeartbeatBar } from '@/components/ui/heartbeat-bar';
import {
  ImageReveal,
  type ImageRevealState,
  type ImageRevealTone,
} from '@/components/ui/image-reveal';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { KineticSlider } from '@/components/ui/kinetic-slider';
import { LiquidGlassLens } from '@/components/ui/liquid-glass-lens';
import {
  LiquidGooey,
  type LiquidGooeyIntensity,
  type LiquidGooeyPreset,
  type LiquidGooeySpeed,
  type LiquidGooeyTone,
} from '@/components/ui/liquid-gooey';
import { LiquidJewelOrb } from '@/components/ui/liquid-jewel-orb';
import { MagneticDock, type MagneticDockItem } from '@/components/ui/magnetic-dock';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import {
  MetalRing,
  type MetalRingShape,
  type MetalRingSpeed,
  type MetalRingThickness,
  type MetalRingVariant,
} from '@/components/ui/metal-ring';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { NavTabs } from '@/components/ui/nav-tabs';
import { NumberField } from '@/components/ui/number-field';
import {
  OpticalChamber,
  type OpticalChamberHeight,
  type OpticalChamberTone,
} from '@/components/ui/optical-chamber';
import { OpticalDustCanvas } from '@/components/ui/optical-dust-canvas';
import { OpticalTelemetryCard } from '@/components/ui/optical-telemetry-card';
import { OtpInput } from '@/components/ui/otp-input';
import { Pagination } from '@/components/ui/pagination';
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
import { Progress, type ProgressTone, Spinner } from '@/components/ui/progress';
import { Radio, RadioCard, RadioGroup } from '@/components/ui/radio-group';
import {
  SegmentedControl,
  type SegmentedControlShape,
  type SegmentedControlSize,
} from '@/components/ui/segmented-control';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton, SkeletonRegion, SkeletonRows, SkeletonText } from '@/components/ui/skeleton';
import { ScrubSlider, Slider, type SliderTone, type SliderVariant } from '@/components/ui/slider';
import { SlidingGlassTabs } from '@/components/ui/sliding-glass-tabs';
import {
  evaluateSpring,
  SpringCurve,
  type SpringCurveMode,
  type SpringCurveParameters,
  type SpringCurveTone,
  springDurationBounceToPhysics,
  springPhysicsToDurationBounce,
} from '@/components/ui/spring-curve';
import { StatCard } from '@/components/ui/stat-card';
import { StatusPill } from '@/components/ui/status-pill';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  THINKING_ORB_STATES,
  ThinkingOrb,
  type ThinkingOrbAccent,
  type ThinkingOrbSize,
  type ThinkingOrbState,
  type ThinkingOrbTone,
} from '@/components/ui/thinking-orb';
import { toast } from '@/components/ui/toast';
import { SimpleTooltip, TooltipProvider } from '@/components/ui/tooltip';
import { Tree } from '@/components/ui/tree';
import {
  VoiceWave,
  type VoiceWaveIntensity,
  type VoiceWaveTone,
  type VoiceWaveVariant,
} from '@/components/ui/voice-wave';
import { ACCENT_OPTIONS, MONITOR_SERVICES, VAULT_TREE } from '@/data/showcase-data';
import { type MessageKey, useI18n } from '@/lib/i18n';
import { playTactileClick } from '@/lib/sound';
import { readCssTokens, useThemeVersion } from '@/lib/theme-bridge';
import { cn } from '@/lib/utils';

const COMBOBOX_REGIONS: readonly ComboboxOption[] = [
  {
    value: 'ap-east-1',
    label: 'ap-east-1 (Hong Kong)',
    description: '24 ms p95 · Primary POP',
    group: 'Asia Pacific',
  },
  {
    value: 'ap-northeast-1',
    label: 'ap-northeast-1 (Tokyo)',
    description: '19 ms p95 · OCI Edge',
    group: 'Asia Pacific',
  },
  {
    value: 'us-west-2',
    label: 'us-west-2 (Oregon)',
    description: '31 ms p95 · Workload CA',
    group: 'Americas',
  },
  {
    value: 'us-east-1',
    label: 'us-east-1 (Virginia)',
    description: '48 ms p95 · MCP Gateway',
    group: 'Americas',
  },
  {
    value: 'eu-central-1',
    label: 'eu-central-1 (Frankfurt)',
    description: '36 ms p95 · Status Feed',
    group: 'Europe',
  },
];

interface PreviewRow {
  id: string;
  cluster: string;
  region: string;
  latency: number;
}

const PREVIEW_ROWS: readonly PreviewRow[] = [
  { id: 'c1', cluster: 'edge-api-east', region: 'ap-east-1', latency: 24 },
  { id: 'c2', cluster: 'oci-cdn-north', region: 'ap-northeast-1', latency: 19 },
  { id: 'c3', cluster: 'jwks-signer-west', region: 'us-west-2', latency: 31 },
];

const PAUSABLE_FX_ITEMS = new Set([
  'thinking-orb',
  'border-beam',
  'liquid-gooey',
  'metal-ring',
  'voice-wave',
]);

type PopoverSideOption = 'top' | 'bottom' | 'left' | 'right';
type PopoverAlignOption = 'start' | 'center' | 'end';

interface PillOption<T extends string> {
  value: T;
  label: string;
}

function InspectorPillGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  compact = false,
}: {
  label: string;
  value: T;
  options: readonly PillOption<T>[];
  onChange: (next: T) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium text-fg-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              data-active={active ? 'true' : 'false'}
              onClick={() => {
                playTactileClick('tick');
                onChange(opt.value);
              }}
              className={cn(
                'ol-pill-chip font-medium',
                compact ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-xs',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InspectorToggleRow({
  label,
  checked,
  onChange,
  onLabel,
  offLabel,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  onLabel: string;
  offLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-fg-muted">{label}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-pressed={!checked}
          data-active={!checked ? 'true' : 'false'}
          onClick={() => {
            playTactileClick('toggle');
            onChange(false);
          }}
          className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
        >
          {offLabel}
        </button>
        <button
          type="button"
          aria-pressed={checked}
          data-active={checked ? 'true' : 'false'}
          onClick={() => {
            playTactileClick('toggle');
            onChange(true);
          }}
          className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
        >
          {onLabel}
        </button>
      </div>
    </div>
  );
}

/**
 * Strict-CSP live analytical spring puck driven directly via SVG attribute mutation (zero inline styles).
 */
function SpringPhysicsTrack({
  stiffness,
  damping,
  mass,
  tone,
  replayKey,
  label,
}: {
  stiffness: number;
  damping: number;
  mass: number;
  tone: SpringCurveTone;
  replayKey: number;
  label: string;
}) {
  const puckRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    void replayKey;
    const startX = 18;
    const endX = 222;
    const puck = puckRef.current;
    if (!puck) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      puck.setAttribute('cx', String(endX));
      return;
    }

    let rafId = 0;
    const startMs = performance.now();

    const tick = (now: number) => {
      const elapsedSec = (now - startMs) / 1000;
      const y = evaluateSpring(elapsedSec, stiffness, damping, mass);
      const cx = Math.max(12, Math.min(248, startX + (endX - startX) * y));
      puck.setAttribute('cx', cx.toFixed(2));
      if (elapsedSec < 2.2) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        puck.setAttribute('cx', String(endX));
      }
    };

    puck.setAttribute('cx', String(startX));
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stiffness, damping, mass, replayKey]);

  return (
    <svg
      viewBox="0 0 260 28"
      role="img"
      aria-label={label}
      className="h-7 w-full max-w-[300px] overflow-visible"
    >
      <rect x="6" y="4" width="248" height="20" rx="10" className="ol-spring-track-rail" />
      <line x1="222" y1="6" x2="222" y2="22" className="ol-spring-track-target" />
      <circle
        ref={puckRef}
        cx="222"
        cy="14"
        r="6.5"
        data-tone={tone}
        className="ol-spring-track-puck"
      />
    </svg>
  );
}

export interface RegistryPlaygroundProps {
  itemName: string;
  onUsageCodeChange?: (code: string) => void;
}

export function RegistryPlayground({ itemName, onUsageCodeChange }: RegistryPlaygroundProps) {
  const { locale, t } = useI18n();
  const { accent } = useShowcaseControls();
  const themeVersion = useThemeVersion();
  const isZh = locale === 'zh-CN';
  const lensStageRef = useRef<HTMLDivElement | null>(null);

  // Shared FX Pause / Resume control (floating pill at bottom-center of matte stage)
  const [fxPaused, setFxPaused] = useState(false);

  // 1. ThinkingOrb (default pure monochrome white/graphite 3D dot sphere!)
  const [orbState, setOrbState] = useState<ThinkingOrbState>('thinking');
  const [orbSize, setOrbSize] = useState<ThinkingOrbSize>('lg');
  const [orbTone, setOrbTone] = useState<ThinkingOrbTone>('monochrome');
  const [orbJewel, setOrbJewel] = useState<ThinkingOrbAccent>(accent);
  const [orbGravity, setOrbGravity] = useState(true);
  const [orbChamber, setOrbChamber] = useState(false);

  // 2. BorderBeam (default whisper-thin 1px pearl optical sheen!)
  const [beamFamily, setBeamFamily] = useState<BorderBeamFamily>('rotate');
  const [beamLook, setBeamLook] = useState<BorderBeamLook>('glow');
  const [beamSpeed, setBeamSpeed] = useState<BorderBeamSpeed>('normal');
  const [beamTone, setBeamTone] = useState<BorderBeamTone>('pearl');
  const [beamThickness, setBeamThickness] = useState<BorderBeamThickness>('1');

  // 3. LiquidGooey (default sculptural monochrome metaballs!)
  const [gooeyPreset, setGooeyPreset] = useState<LiquidGooeyPreset>('split');
  const [gooeyIntensity, setGooeyIntensity] = useState<LiquidGooeyIntensity>('normal');
  const [gooeySpeed, setGooeySpeed] = useState<LiquidGooeySpeed>('normal');
  const [gooeyTone, setGooeyTone] = useState<LiquidGooeyTone>('monochrome');
  const [gooeyJewel, setGooeyJewel] = useState<ThinkingOrbAccent>(accent);
  const [gooeyInteractive, setGooeyInteractive] = useState(true);

  // 4. MetalRing (default hair-thin brushed titanium bezel!)
  const [metalVariant, setMetalVariant] = useState<MetalRingVariant>('titanium');
  const [metalShape, setMetalShape] = useState<MetalRingShape>('circle');
  const [metalThickness, setMetalThickness] = useState<MetalRingThickness>('thin');
  const [metalSpeed, setMetalSpeed] = useState<MetalRingSpeed>('normal');
  const [metalInteractive, setMetalInteractive] = useState(true);

  // 5. VoiceWave (default precision monochrome audio ring!)
  const [voiceVariant, setVoiceVariant] = useState<VoiceWaveVariant>('ring');
  const [voiceIntensity, setVoiceIntensity] = useState<VoiceWaveIntensity>('speaking');
  const [voiceTone, setVoiceTone] = useState<VoiceWaveTone>('monochrome');
  const [voiceJewel, setVoiceJewel] = useState<ThinkingOrbAccent>(accent);

  // 6. ImageReveal (default monochrome pixel-matrix shimmer!)
  const [revealState, setRevealState] = useState<ImageRevealState>('revealing');
  const [revealTone, setRevealTone] = useState<ImageRevealTone>('monochrome');
  const [revealJewel, setRevealJewel] = useState<ThinkingOrbAccent>(accent);
  const [revealKey, setRevealKey] = useState(0);

  // 7. NEW Slider / ScrubSlider (DialKit × React Bits hardware scrub bar!)
  const [hwSliderVariant, setHwSliderVariant] = useState<SliderVariant>('scrub');
  const [hwSliderTone, setHwSliderTone] = useState<SliderTone>('monochrome');
  const [hwSliderTicks, setHwSliderTicks] = useState(8);
  const [hwSliderStep, setHwSliderStep] = useState<'1' | '5' | '10'>('1');
  const [hwSliderDisabled, setHwSliderDisabled] = useState(false);
  const [hwSliderScale, setHwSliderScale] = useState(64);
  const [hwSliderOpacity, setHwSliderOpacity] = useState(82);

  // 8. NEW SpringCurve (DialKit-grade interactive spring physics studio!)
  const [springMode, setSpringMode] = useState<SpringCurveMode>('time');
  const [springDuration, setSpringDuration] = useState(0.55);
  const [springBounce, setSpringBounce] = useState(0.28);
  const [springStiffness, setSpringStiffness] = useState(260);
  const [springDamping, setSpringDamping] = useState(22);
  const [springMass, setSpringMass] = useState(1.0);
  const [springTone, setSpringTone] = useState<SpringCurveTone>('monochrome');
  const [springGrid, setSpringGrid] = useState(true);
  const [springReplayKey, setSpringReplayKey] = useState(0);

  // 9. OpticalChamber
  const [chamberTone, setChamberTone] = useState<OpticalChamberTone>('pearl');
  const [chamberHeight, setChamberHeight] = useState<OpticalChamberHeight>('sm');
  const [chamberGrid, setChamberGrid] = useState(true);

  // 10. Popover placement tester
  const [popSide, setPopSide] = useState<PopoverSideOption>('top');
  const [popAlign, setPopAlign] = useState<PopoverAlignOption>('start');
  const [popArrow, setPopArrow] = useState(true);

  // 11. Tabs zero-jump
  const [tabsStabilize, setTabsStabilize] = useState(true);

  // 12. Combobox multi-select + grouped
  const [comboMultiple, setComboMultiple] = useState(true);
  const [comboClearable, setComboClearable] = useState(true);
  const [comboLoading, setComboLoading] = useState(false);
  const [comboVal, setComboVal] = useState<ComboboxOption | null>(COMBOBOX_REGIONS[0] ?? null);
  const [comboMultiVal, setComboMultiVal] = useState<ComboboxOption[]>([
    COMBOBOX_REGIONS[0] as ComboboxOption,
    COMBOBOX_REGIONS[2] as ComboboxOption,
  ]);

  // 13. FormField reserveMessageSpace
  const [fieldReserve, setFieldReserve] = useState(true);
  const [fieldErrDemo, setFieldErrDemo] = useState(false);
  const [fieldText, setFieldText] = useState('edge-api-east');

  // 14. Upgraded Button (v5 subtle + tinted + pill/control shape!)
  const [btnVariant, setBtnVariant] = useState<ButtonVariant>('primary');
  const [btnShape, setBtnShape] = useState<ButtonShape>('pill');
  const [btnSize, setBtnSize] = useState<ButtonSize>('md');
  const [btnLoading, setBtnLoading] = useState(false);

  // Other parameterized primitives
  const [badgeTone, setBadgeTone] = useState<BadgeTone>('neutral');
  const [badgeVariant, setBadgeVariant] = useState<BadgeVariant>('soft');
  const [badgeDot, setBadgeDot] = useState(true);

  const [segVal, setSegVal] = useState<'canvas' | 'code' | 'tokens'>('canvas');
  const [segSize, setSegSize] = useState<SegmentedControlSize>('sm');
  const [segShape, setSegShape] = useState<SegmentedControlShape>('pill');
  const [segEqual, setSegEqual] = useState(false);

  const [alertTone, setAlertTone] = useState<AlertTone>('info');
  const [alertVariant, setAlertVariant] = useState<AlertVariant>('soft');
  const [alertDismissed, setAlertDismissed] = useState(false);

  const [progressVal, setProgressVal] = useState(68);
  const [progressIndet, setProgressIndet] = useState(false);
  const [progressTone, setProgressTone] = useState<ProgressTone>('accent');

  const [otpLength, setOtpLength] = useState<'6' | '8'>('6');
  const [otpSep, setOtpSep] = useState(true);
  const [otpInvalid, setOtpInvalid] = useState(false);
  const [otpVal, setOtpVal] = useState('482');

  const [switchOn, setSwitchOn] = useState(true);
  const [microOn, setMicroOn] = useState(true);
  const [selectVal, setSelectVal] = useState('ap-east-1');
  const [numVal, setNumVal] = useState<number | null>(25);
  const [checkedItems, setCheckedItems] = useState<string[]>(['csp', 'a11y']);
  const [radioTier, setRadioTier] = useState('edge');
  const [navTabActive, setNavTabActive] = useState('overview');
  const [pageNum, setPageNum] = useState(3);
  const [slidingTab, setSlidingTab] = useState('liquid');
  const [sliderVal, setSliderVal] = useState(68);
  const [dockIndex, setDockIndex] = useState(0);
  const [jewelPreview, setJewelPreview] = useState<ThinkingOrbAccent>(accent);
  const [treeSelected, setTreeSelected] = useState('prod-edge');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [cardTone, setCardTone] = useState<'default' | 'accent' | 'danger'>('default');
  const [emptyVariant, setEmptyVariant] = useState<EmptyStateVariant>('first-use');
  const [dlLayout, setDlLayout] = useState<DescriptionListLayout>('horizontal');
  const [skeletonLoading, setSkeletonLoading] = useState(true);
  const [cnHighlighted, setCnHighlighted] = useState(true);
  const [codeLineNums, setCodeLineNums] = useState(true);

  useEffect(() => {
    setOrbJewel(accent);
    setGooeyJewel(accent);
    setVoiceJewel(accent);
    setRevealJewel(accent);
    setJewelPreview(accent);
  }, [accent]);

  // Reset pause state whenever the user switches items so every fresh showcase animates
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset pause state when selected item changes
  useEffect(() => {
    setFxPaused(false);
  }, [itemName]);

  // Resolved physics for SpringPhysicsTrack
  const resolvedSpringPhysics = useMemo(() => {
    if (springMode === 'time') {
      const p = springDurationBounceToPhysics(springDuration, springBounce, springMass);
      return { stiffness: p.stiffness, damping: p.damping, mass: springMass };
    }
    return { stiffness: springStiffness, damping: springDamping, mass: springMass };
  }, [springMode, springDuration, springBounce, springStiffness, springDamping, springMass]);

  const handleSpringInteractiveChange = (params: SpringCurveParameters) => {
    setSpringDuration(Number(Math.max(0.15, Math.min(1.0, params.duration)).toFixed(2)));
    setSpringBounce(Number(Math.max(-0.4, Math.min(0.8, params.bounce)).toFixed(2)));
    setSpringStiffness(Math.round(params.stiffness));
    setSpringDamping(Math.round(params.damping));
    setSpringMass(Number(params.mass.toFixed(1)));
    setSpringReplayKey((k) => k + 1);
  };

  const applySpringPreset = (preset: 'snappy' | 'bouncy' | 'smooth') => {
    playTactileClick('snap');
    const next =
      preset === 'snappy'
        ? { duration: 0.36, bounce: 0.12 }
        : preset === 'bouncy'
          ? { duration: 0.58, bounce: 0.48 }
          : { duration: 0.72, bounce: 0.0 };
    const phys = springDurationBounceToPhysics(next.duration, next.bounce, 1);
    setSpringDuration(next.duration);
    setSpringBounce(next.bounce);
    setSpringStiffness(Math.round(phys.stiffness));
    setSpringDamping(Math.round(phys.damping));
    setSpringMass(1.0);
    setSpringReplayKey((k) => k + 1);
  };

  const tokenReadout = useMemo(() => {
    void themeVersion;
    return readCssTokens(['--ol-color-bg', '--ol-color-surface', '--ol-color-accent-solid']);
  }, [themeVersion]);

  const previewColumns = useMemo<Column<PreviewRow>[]>(
    () => [
      {
        key: 'cluster',
        header: isZh ? '集群节点' : 'Cluster',
        primary: true,
        sortable: true,
        value: (row) => row.cluster,
        render: (row) => (
          <span className="font-mono text-xs font-medium text-fg">{row.cluster}</span>
        ),
      },
      {
        key: 'region',
        header: isZh ? '部署区域' : 'Region',
        sortable: true,
        value: (row) => row.region,
        render: (row) => <span className="font-mono text-xs text-fg-muted">{row.region}</span>,
      },
      {
        key: 'latency',
        header: 'P95',
        align: 'right',
        sortable: true,
        value: (row) => row.latency,
        render: (row) => <span className="ol-tabular font-mono text-xs">{row.latency} ms</span>,
      },
    ],
    [isZh],
  );

  const previewChartSeries = useMemo<ChartSeries[]>(
    () => [
      { id: 'gateway', label: t('workbench.chart.series.gateway'), values: [38, 41, 44, 40, 41] },
      { id: 'probe', label: t('workbench.chart.series.probe'), values: [26, 28, 31, 29, 27] },
    ],
    [t],
  );

  const previewDockItems = useMemo<readonly MagneticDockItem[]>(
    () => [
      {
        id: 'optics',
        icon: Sparkles,
        label: t('methodology.kinetics.dockItem.optics'),
        gradFrom: '#68b0ff',
        gradVia: '#006bfc',
        gradTo: '#0047c7',
        glow: 'rgba(0, 107, 252, 0.45)',
      },
      {
        id: 'concentric',
        icon: Compass,
        label: t('methodology.kinetics.dockItem.concentric'),
        gradFrom: '#9aa0ff',
        gradVia: '#5b63f6',
        gradTo: '#373ec7',
        glow: 'rgba(91, 99, 246, 0.45)',
      },
      {
        id: 'telemetry',
        icon: Activity,
        label: t('methodology.kinetics.dockItem.telemetry'),
        gradFrom: '#4fd6f2',
        gradVia: '#0891b2',
        gradTo: '#046885',
        glow: 'rgba(8, 145, 178, 0.45)',
      },
      {
        id: 'kinetics',
        icon: Cpu,
        label: t('methodology.kinetics.dockItem.kinetics'),
        gradFrom: '#c4a5ff',
        gradVia: '#8b5cf6',
        gradTo: '#6232d6',
        glow: 'rgba(139, 92, 246, 0.45)',
      },
      {
        id: 'csp',
        icon: ShieldCheck,
        label: t('methodology.kinetics.dockItem.csp'),
        gradFrom: '#ff9a52',
        gradVia: '#e05a14',
        gradTo: '#b03d00',
        glow: 'rgba(224, 90, 20, 0.45)',
      },
    ],
    [t],
  );

  const previewPaletteItems = useMemo<PaletteItem[]>(
    () => [
      {
        id: 'p-1',
        label: isZh ? '检查令牌对比度' : 'Inspect token contrast',
        group: isZh ? '示例指令' : 'Demo',
        onSelect: () => toast(t('registry.preview.sampleToast'), { tone: 'info' }),
      },
      {
        id: 'p-2',
        label: isZh ? '校验严格 CSP 契约' : 'Verify Strict CSP',
        group: isZh ? '示例指令' : 'Demo',
        onSelect: () => toast(t('registry.preview.cspReady'), { tone: 'success' }),
      },
    ],
    [isZh, t],
  );

  // Live-synced JSX code string reflecting active Inspector controls for ALL 62 items
  const usageCode = useMemo(() => {
    switch (itemName) {
      case 'thinking-orb':
        return `import { ThinkingOrb } from '@/components/ui/thinking-orb';

<ThinkingOrb
  state="${orbState}"
  tone="${orbTone}"${orbTone === 'accent' ? `\n  accent="${orbJewel}"` : ''}
  size="${orbSize}"
  cursorGravity={${orbGravity}}${orbChamber ? '\n  showChamber' : ''}${fxPaused ? '\n  paused' : ''}
/>`;
      case 'spring-curve':
        return springMode === 'time'
          ? `import { SpringCurve } from '@/components/ui/spring-curve';

<SpringCurve
  mode="time"
  duration={${springDuration.toFixed(2)}}
  bounce={${springBounce.toFixed(2)}}
  tone="${springTone}"
  showGrid={${springGrid}}
  interactive
/>`
          : `import { SpringCurve } from '@/components/ui/spring-curve';

<SpringCurve
  mode="physics"
  stiffness={${springStiffness}}
  damping={${springDamping}}
  mass={${springMass.toFixed(1)}}
  tone="${springTone}"
  showGrid={${springGrid}}
  interactive
/>`;
      case 'slider':
        return `import { Slider } from '@/components/ui/slider';

<Slider
  label="Scale"
  variant="${hwSliderVariant}"
  tone="${hwSliderTone}"
  value={${hwSliderScale}}
  onValueChange={setScale}
  min={0}
  max={100}
  step={${hwSliderStep}}
  ticks={${hwSliderTicks}}${hwSliderDisabled ? '\n  disabled' : ''}
/>`;
      case 'border-beam':
        return `import { BorderBeam } from '@/components/ui/border-beam';

<BorderBeam
  state="${fxPaused ? 'paused' : 'active'}"
  family="${beamFamily}"
  look="${beamLook}"
  speed="${beamSpeed}"
  tone="${beamTone}"
  thickness="${beamThickness}"
  radius="overlay"
>
  <div className="ol-bezel-card rounded-overlay p-4">Active AI composer</div>
</BorderBeam>`;
      case 'liquid-gooey':
        return `import { LiquidGooey } from '@/components/ui/liquid-gooey';

<LiquidGooey
  preset="${gooeyPreset}"
  intensity="${gooeyIntensity}"
  speed="${gooeySpeed}"
  tone="${gooeyTone}"${gooeyTone === 'accent' ? `\n  accent="${gooeyJewel}"` : ''}
  interactive={${gooeyInteractive}}${fxPaused ? '\n  paused' : ''}
/>`;
      case 'metal-ring':
        return `import { MetalRing } from '@/components/ui/metal-ring';

<MetalRing
  variant="${metalVariant}"
  shape="${metalShape}"
  thickness="${metalThickness}"
  speed="${metalSpeed}"
  interactive={${metalInteractive}}${fxPaused ? '\n  paused' : ''}
>
  <span className="px-4 py-2 text-xs font-medium">OpenLinkOS</span>
</MetalRing>`;
      case 'voice-wave':
        return `import { VoiceWave } from '@/components/ui/voice-wave';

<VoiceWave
  variant="${voiceVariant}"
  intensity="${voiceIntensity}"
  tone="${voiceTone}"${voiceTone === 'accent' ? `\n  accent="${voiceJewel}"` : ''}${fxPaused ? '\n  paused' : ''}
/>`;
      case 'image-reveal':
        return `import { ImageReveal } from '@/components/ui/image-reveal';

<ImageReveal
  state="${revealState}"
  tone="${revealTone}"${revealTone === 'accent' ? `\n  accent="${revealJewel}"` : ''}
  replayKey={${revealKey}}
/>`;
      case 'optical-chamber':
        return `import { OpticalChamber } from '@/components/ui/optical-chamber';
import { ThinkingOrb } from '@/components/ui/thinking-orb';

<OpticalChamber tone="${chamberTone}" height="${chamberHeight}" grid={${chamberGrid}} title="Optical Stage">
  <ThinkingOrb state="planning" tone="monochrome" size="md" showChamber={false} />
</OpticalChamber>`;
      case 'popover':
        return `import {
  Popover, PopoverTrigger, PopoverContent,
  PopoverHeader, PopoverTitle, PopoverDescription,
  PopoverFooter, PopoverClose,
} from '@/components/ui/popover';

<Popover>
  <PopoverTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>Open Popover</PopoverTrigger>
  <PopoverContent side="${popSide}" align="${popAlign}" showArrow={${popArrow}}>
    <PopoverHeader>
      <PopoverTitle>CSP Header Verification</PopoverTitle>
      <PopoverDescription>Strict CSP forbids inline styles across every route.</PopoverDescription>
    </PopoverHeader>
    <PopoverFooter>
      <PopoverClose render={<Button size="sm" variant="secondary" shape="pill" />}>Dismiss</PopoverClose>
    </PopoverFooter>
  </PopoverContent>
</Popover>`;
      case 'tabs':
        return `import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

<Tabs defaultValue="a" stabilizeHeight={${tabsStabilize}}>
  <TabsList>
    <TabsTrigger value="a">Overview</TabsTrigger>
    <TabsTrigger value="b" badge={12}>Metrics</TabsTrigger>
    <TabsTrigger value="c">Tokens</TabsTrigger>
  </TabsList>
  <TabsContent value="a">Compact summary panel</TabsContent>
  <TabsContent value="b">Multi-row telemetry panel</TabsContent>
</Tabs>`;
      case 'combobox':
        return `import { SimpleCombobox } from '@/components/ui/combobox';

<SimpleCombobox
  multiple={${comboMultiple}}
  clearable={${comboClearable}}
  loading={${comboLoading}}
  aria-label="Target edge regions"
  options={groupedRegions}
  value={selected}
  onValueChange={setSelected}
  placeholder="Search grouped regions…"
/>`;
      case 'field':
        return `import { FormField, ClearableInput } from '@/components/ui/field';

<FormField
  label="Cluster Identifier"
  reserveMessageSpace={${fieldReserve}}${fieldErrDemo ? '\n  error="Cluster identifier must match RFC-1123."' : ''}
>
  <ClearableInput value={value} onChange={(e) => setValue(e.target.value)} onClear={() => setValue('')} />
</FormField>`;
      case 'button':
        return `import { Button } from '@/components/ui/button';

<Button variant="${btnVariant}" shape="${btnShape}" size="${btnSize}"${btnLoading ? ' loading' : ''}>
  Deploy Canary
</Button>`;
      case 'badge':
        return `import { Badge } from '@/components/ui/badge';

<Badge tone="${badgeTone}" variant="${badgeVariant}"${badgeDot ? ' dot' : ''}>
  Operational
</Badge>`;
      case 'segmented-control':
        return `import { SegmentedControl } from '@/components/ui/segmented-control';

<SegmentedControl
  ariaLabel="Preview mode"
  value="${segVal}"
  onValueChange={setMode}
  size="${segSize}"
  shape="${segShape}"${segEqual ? '\n  equalWidth' : ''}
  options={[
    { value: 'canvas', label: 'Canvas' },
    { value: 'code', label: 'Code' },
    { value: 'tokens', label: 'Tokens' },
  ]}
/>`;
      case 'alert':
        return `import { Alert } from '@/components/ui/alert';

<Alert
  tone="${alertTone}"
  variant="${alertVariant}"
  title="Edge cluster policy verified"
  description="Strict CSP and AA contrast checks passed."
/>`;
      case 'progress':
        return `import { Progress, Spinner } from '@/components/ui/progress';

<Progress
  value={${progressIndet ? 'null' : progressVal}}
  tone="${progressTone}"
  label="Canary rollout"
  showValue
/>`;
      case 'otp-input':
        return `import { OtpInput } from '@/components/ui/otp-input';

<OtpInput
  length={${otpLength}}
  showSeparator={${otpSep}}${otpInvalid ? '\n  invalid' : ''}
  value={code}
  onValueChange={setCode}
  label="Verification Code"
/>`;
      case 'nav-tabs':
        return `import { NavTabs } from '@/components/ui/nav-tabs';

<NavTabs
  ariaLabel="Workspace sections"
  activeId="${navTabActive}"
  overflowMode="priority"
  items={[
    { id: 'overview', label: 'Overview', href: '#overview' },
    { id: 'deployments', label: 'Deployments', href: '#deployments', count: 8 },
    { id: 'telemetry', label: 'Telemetry', href: '#telemetry' },
    { id: 'registry', label: 'Registry', href: '#registry', count: 62 },
  ]}
/>`;
      case 'checkbox':
        return `import { Checkbox, CheckboxGroup } from '@/components/ui/checkbox';

<CheckboxGroup label="Strict Safeguards" value={selected} onValueChange={setSelected}>
  <Checkbox value="csp" label="Strict CSP (0 inline styles)" />
  <Checkbox value="a11y" label="WCAG 2.2 AA Contrast" />
  <Checkbox value="motion" label="prefers-reduced-motion fallback" />
</CheckboxGroup>`;
      case 'radio-group':
        return `import { RadioGroup, RadioCard } from '@/components/ui/radio-group';

<RadioGroup label="Compute Tier" value="${radioTier}" onValueChange={setTier}>
  <RadioCard value="edge" label="Edge POP" description="Sub-25ms global routing" meta="Included" />
  <RadioCard value="dedicated" label="Dedicated Cluster" description="Isolated HSM workload CA" meta="Pro" />
</RadioGroup>`;
      case 'number-field':
        return `import { NumberField } from '@/components/ui/number-field';

<NumberField
  label="Probe Concurrency"
  value={${numVal ?? 25}}
  onValueChange={setValue}
  min={5}
  max={100}
  step={5}
  unit="req/s"
/>`;
      case 'skeleton':
        return `import { SkeletonRegion, Skeleton, SkeletonText } from '@/components/ui/skeleton';

<SkeletonRegion label="Loading node summary">
  <Skeleton variant="circle" />
  <SkeletonText lines={3} />
</SkeletonRegion>`;
      case 'empty-state':
        return `import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

<EmptyState
  variant="${emptyVariant}"
  bordered
  title="No matching monitors"
  description="Adjust your active filter or create a new synthetic probe."
  action={<Button variant="primary" size="sm" shape="pill">Create Probe</Button>}
/>`;
      case 'separator':
        return `import { Separator } from '@/components/ui/separator';

<Separator label="OR" />
<Separator orientation="vertical" />`;
      case 'kbd':
        return `import { Kbd, KbdGroup } from '@/components/ui/kbd';

<KbdGroup separator="+">
  <Kbd>⌘</Kbd>
  <Kbd>K</Kbd>
</KbdGroup>`;
      case 'avatar':
        return `import { Avatar } from '@/components/ui/avatar';

<Avatar name="Ada Lovelace" size="md" status="online" statusLabel="Online" />`;
      case 'code-block':
        return `import { CodeBlock } from '@/components/ui/code-block';

<CodeBlock
  filename="tokens.css"
  showLineNumbers={${codeLineNums}}
  code=":root { --ol-color-bg: #f6f6f6; }"
/>`;
      case 'description-list':
        return `import { DescriptionList, DescriptionItem } from '@/components/ui/description-list';

<DescriptionList layout="${dlLayout}">
  <DescriptionItem term="Endpoint" value="https://api.edge-cloud.dev/v1/health" mono copyable />
  <DescriptionItem term="Region" value="ap-east-1" mono />
</DescriptionList>`;
      case 'breadcrumb':
        return `import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem><BreadcrumbLink href="#ws">Workspace</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem><BreadcrumbPage>ap-east-1</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`;
      case 'pagination':
        return `import { Pagination } from '@/components/ui/pagination';

<Pagination page={${pageNum}} totalPages={12} totalItems={120} pageSize={10} onPageChange={setPage} />`;
      case 'accordion':
        return `import { Accordion, AccordionItem, AccordionTrigger, AccordionPanel } from '@/components/ui/accordion';

<Accordion bordered defaultValue={['csp']}>
  <AccordionItem value="csp">
    <AccordionTrigger>How is Strict CSP enforced?</AccordionTrigger>
    <AccordionPanel>Zero JSX inline styles and zero runtime style injection.</AccordionPanel>
  </AccordionItem>
</Accordion>`;
      case 'app-shell':
        return `import { AppShell, AppShellSidebar, AppShellBody, AppShellHeader, AppShellMain } from '@/components/ui/app-shell';

<AppShell hosting="embedded">
  <AppShellSidebar header="OpenLinkOS">...</AppShellSidebar>
  <AppShellBody>
    <AppShellHeader glass>Workspace</AppShellHeader>
    <AppShellMain>...</AppShellMain>
  </AppShellBody>
</AppShell>`;
      case 'card':
        return `import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

<Card tone="${cardTone}">
  <CardHeader>
    <CardTitle>Opaque Matte L2 Card</CardTitle>
    <CardDescription>Zero backdrop-filter for crisp reading SNR.</CardDescription>
  </CardHeader>
  <CardContent>...</CardContent>
</Card>`;
      case 'status-pill':
        return `import { StatusPill } from '@/components/ui/status-pill';

<StatusPill status="up" label="Operational" />`;
      case 'dialog':
        return `import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle } from '@/components/ui/dialog';

<AlertDialog>
  <AlertDialogTrigger>Confirm Rollout</AlertDialogTrigger>
  <AlertDialogContent>...</AlertDialogContent>
</AlertDialog>`;
      case 'drawer':
        return `import { Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerTitle, DrawerBody } from '@/components/ui/drawer';

<Drawer>
  <DrawerTrigger>Inspect Node</DrawerTrigger>
  <DrawerContent size="md">...</DrawerContent>
</Drawer>`;
      case 'menu':
        return `import { Menu, MenuTrigger, MenuContent, MenuItem } from '@/components/ui/menu';

<Menu>
  <MenuTrigger>Actions</MenuTrigger>
  <MenuContent side="bottom" align="start">
    <MenuItem onClick={onRotate}>Rotate Key</MenuItem>
  </MenuContent>
</Menu>`;
      case 'select':
        return `import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

<Select value="${selectVal}" onValueChange={setRegion}>
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="ap-east-1">ap-east-1</SelectItem>
  </SelectContent>
</Select>`;
      case 'switch':
        return `import { Switch } from '@/components/ui/switch';

<Switch checked={${switchOn}} onCheckedChange={setEnabled} aria-label="Strict CSP" />`;
      case 'tooltip':
        return `import { TooltipProvider, SimpleTooltip } from '@/components/ui/tooltip';

<TooltipProvider>
  <SimpleTooltip content="Strict CSP CSSOM positioning" showArrow>
    <Button variant="secondary" shape="pill">Hover me</Button>
  </SimpleTooltip>
</TooltipProvider>`;
      case 'toast':
        return `import { toast } from '@/components/ui/toast';

toast('Canary deployment verified', { tone: 'success' });`;
      case 'command-palette':
        return `import { CommandPalette, useCommandPaletteShortcut } from '@/components/ui/command-palette';

<CommandPalette open={open} onOpenChange={setOpen} items={items} />`;
      case 'data-table':
        return `import { DataTable } from '@/components/ui/data-table';

<DataTable rows={rows} columns={columns} rowKey={(r) => r.id} />`;
      case 'stat-card':
        return `import { StatCard } from '@/components/ui/stat-card';

<StatCard label="Edge Uptime" value="99.98%" delta={{ label: '+0.04%', good: true }} sparkline={[99.4, 99.6, 99.98]} />`;
      case 'heartbeat-bar':
        return `import { HeartbeatBar } from '@/components/ui/heartbeat-bar';

<HeartbeatBar beats={beats} label="Service heartbeat" />`;
      case 'tree':
        return `import { Tree } from '@/components/ui/tree';

<Tree nodes={nodes} selectedId="${treeSelected}" onSelect={setSelected} ariaLabel="Vault folders" />`;
      case 'chart-bridge':
        return `import { ChartBridge } from '@/components/ui/chart-bridge';

<ChartBridge labels={labels} series={series} ariaLabel="Edge telemetry" />`;
      case 'kinetic-slider':
        return `import { KineticSlider } from '@/components/ui/kinetic-slider';

<KineticSlider value={${sliderVal}} onChange={setValue} label="Optical Gain" />`;
      case 'sliding-glass-tabs':
        return `import { SlidingGlassTabs } from '@/components/ui/sliding-glass-tabs';

<SlidingGlassTabs value="${slidingTab}" onChange={setTab} ariaLabel="Craft mode" options={options} />`;
      case 'micro-switch-chip':
        return `import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';

<MicroSwitchChip checked={${microOn}} onChange={setEnabled} label="Hardware Sync" />`;
      case 'magnetic-dock':
        return `import { MagneticDock } from '@/components/ui/magnetic-dock';

<MagneticDock items={dockItems} activeIndex={${dockIndex}} onSelect={setActiveIndex} ariaLabel="Workspace dock" />`;
      case 'liquid-glass-lens':
        return `import { LiquidGlassLens } from '@/components/ui/liquid-glass-lens';

<div ref={stageRef} className="ol-optical-backdrop relative h-44 rounded-[16px]">
  <LiquidGlassLens stageRef={stageRef} />
</div>`;
      case 'liquid-jewel-orb':
        return `import { LiquidJewelOrb } from '@/components/ui/liquid-jewel-orb';

<LiquidJewelOrb accent="${jewelPreview}" size="lg" active />`;
      case 'optical-dust-canvas':
        return `import { OpticalChamber } from '@/components/ui/optical-chamber';
import { OpticalDustCanvas } from '@/components/ui/optical-dust-canvas';

<OpticalChamber tone="darkroom" height="sm">
  <OpticalDustCanvas accent="${accent}" theme="dark" className="absolute inset-0" />
</OpticalChamber>`;
      case 'optical-telemetry-card':
        return `import { OpticalTelemetryCard } from '@/components/ui/optical-telemetry-card';

<OpticalTelemetryCard title="P95 Telemetry" subtitle="120Hz CTM" craftMode="liquid" />`;
      case 'use-pointer-light':
        return `import { usePointerLightField } from '@/lib/use-pointer-light';

const containerRef = useRef<HTMLDivElement>(null);
usePointerLightField(containerRef);`;
      case 'theme-bridge':
        return `import { setThemeMode, setAccent, readCssTokens } from '@/lib/theme-bridge';

setThemeMode('dark');
setAccent('cobalt');
const tokens = readCssTokens(['--ol-color-bg', '--ol-color-accent-solid']);`;
      case 'csp-provider':
        return `import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';

<OpenLinkOSCSPProvider disableStyleElements>
  <App />
</OpenLinkOSCSPProvider>`;
      case 'utils':
        return `import { cn } from '@/lib/utils';

const classes = cn('ol-bezel-card px-3 py-2', isActive && 'ol-pill-tinted');`;
      default:
        return `import '@openlinkos/tact-tokens/tokens.css';
import '@/styles/openlinkos.css';`;
    }
  }, [
    itemName,
    orbState,
    orbTone,
    orbJewel,
    orbSize,
    orbGravity,
    orbChamber,
    fxPaused,
    springMode,
    springDuration,
    springBounce,
    springStiffness,
    springDamping,
    springMass,
    springTone,
    springGrid,
    hwSliderVariant,
    hwSliderTone,
    hwSliderScale,
    hwSliderStep,
    hwSliderTicks,
    hwSliderDisabled,
    beamFamily,
    beamLook,
    beamSpeed,
    beamTone,
    beamThickness,
    gooeyPreset,
    gooeyIntensity,
    gooeySpeed,
    gooeyTone,
    gooeyJewel,
    gooeyInteractive,
    metalVariant,
    metalShape,
    metalThickness,
    metalSpeed,
    metalInteractive,
    voiceVariant,
    voiceIntensity,
    voiceTone,
    voiceJewel,
    revealState,
    revealTone,
    revealJewel,
    revealKey,
    chamberTone,
    chamberHeight,
    chamberGrid,
    popSide,
    popAlign,
    popArrow,
    tabsStabilize,
    comboMultiple,
    comboClearable,
    comboLoading,
    fieldReserve,
    fieldErrDemo,
    btnVariant,
    btnShape,
    btnSize,
    btnLoading,
    badgeTone,
    badgeVariant,
    badgeDot,
    segVal,
    segSize,
    segShape,
    segEqual,
    alertTone,
    alertVariant,
    progressIndet,
    progressVal,
    progressTone,
    otpLength,
    otpSep,
    otpInvalid,
    navTabActive,
    radioTier,
    numVal,
    emptyVariant,
    codeLineNums,
    dlLayout,
    pageNum,
    cardTone,
    selectVal,
    switchOn,
    treeSelected,
    sliderVal,
    slidingTab,
    microOn,
    dockIndex,
    jewelPreview,
    accent,
  ]);

  useEffect(() => {
    onUsageCodeChange?.(usageCode);
  }, [usageCode, onUsageCodeChange]);

  const allChecked = checkedItems.length === 3;
  const someChecked = checkedItems.length > 0 && checkedItems.length < 3;

  const renderToneAndJewel = (
    tone: 'monochrome' | 'accent',
    onToneChange: (next: 'monochrome' | 'accent') => void,
    jewel: ThinkingOrbAccent,
    onJewelChange: (next: ThinkingOrbAccent) => void,
  ) => (
    <div className="flex flex-col gap-2.5">
      <InspectorPillGroup
        label={t('pg.tone')}
        value={tone}
        onChange={onToneChange}
        compact
        options={[
          { value: 'monochrome', label: t('pg.monochrome') },
          { value: 'accent', label: t('pg.accent') },
        ]}
      />
      {tone === 'accent' && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-fg-muted">{t('pg.jewel')}</span>
          <div className="flex flex-wrap gap-1">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={jewel === opt.id}
                onClick={() => {
                  playTactileClick('tick');
                  onJewelChange(opt.id);
                }}
                className="ol-jewel-chip inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium cursor-pointer"
              >
                <span aria-hidden="true" className={cn('size-2 rounded-full', opt.swatchClass)} />
                <span>{t(opt.shortLabelKey)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Floating Right Property Inspector Rail (ONLY silky pill chips + hardware ScrubSliders + monochrome toggles)
  const renderInspectorControls = () => {
    switch (itemName) {
      case 'thinking-orb':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.state')}
              value={orbState}
              onChange={setOrbState}
              compact
              options={THINKING_ORB_STATES.map((st) => ({
                value: st,
                label: t(`pg.orb.${st}` as MessageKey),
              }))}
            />

            <InspectorPillGroup
              label={t('pg.size')}
              value={orbSize}
              onChange={setOrbSize}
              compact
              options={[
                { value: 'xs', label: '20px' },
                { value: 'sm', label: '32px' },
                { value: 'md', label: '64px' },
                { value: 'lg', label: '112px' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.cursorGravity')}
              checked={orbGravity}
              onChange={setOrbGravity}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />

            <InspectorToggleRow
              label={t('pg.chamber')}
              checked={orbChamber}
              onChange={setOrbChamber}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />

            {renderToneAndJewel(orbTone, setOrbTone, orbJewel, setOrbJewel)}
          </div>
        );

      case 'spring-curve':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.mode')}
              value={springMode}
              onChange={(next) => {
                if (next === 'physics') {
                  const p = springDurationBounceToPhysics(springDuration, springBounce, springMass);
                  setSpringStiffness(Math.round(p.stiffness));
                  setSpringDamping(Math.round(p.damping));
                } else {
                  const tb = springPhysicsToDurationBounce(
                    springStiffness,
                    springDamping,
                    springMass,
                  );
                  setSpringDuration(Number(Math.max(0.15, Math.min(1.0, tb.duration)).toFixed(2)));
                  setSpringBounce(Number(Math.max(-0.4, Math.min(0.8, tb.bounce)).toFixed(2)));
                }
                setSpringMode(next);
                setSpringReplayKey((k) => k + 1);
              }}
              compact
              options={[
                { value: 'time', label: t('pg.modeTime') },
                { value: 'physics', label: t('pg.modePhysics') },
              ]}
            />

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-fg-muted">{t('pg.presets')}</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applySpringPreset('snappy')}
                  className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
                >
                  {t('pg.presetSnappy')}
                </button>
                <button
                  type="button"
                  onClick={() => applySpringPreset('bouncy')}
                  className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
                >
                  {t('pg.presetBouncy')}
                </button>
                <button
                  type="button"
                  onClick={() => applySpringPreset('smooth')}
                  className="ol-pill-chip h-7 px-2.5 text-[11px] font-medium"
                >
                  {t('pg.presetSmooth')}
                </button>
              </div>
            </div>

            {springMode === 'time' ? (
              <div className="flex flex-col gap-2">
                <ScrubSlider
                  label={t('pg.bounce')}
                  value={springBounce}
                  min={-0.4}
                  max={0.8}
                  step={0.05}
                  ticks={8}
                  tone={springTone}
                  formatValue={(v) => v.toFixed(2)}
                  onValueChange={(next) => {
                    setSpringBounce(next);
                    setSpringReplayKey((k) => k + 1);
                  }}
                />
                <ScrubSlider
                  label={t('pg.duration')}
                  value={springDuration}
                  min={0.15}
                  max={1.0}
                  step={0.05}
                  ticks={8}
                  tone={springTone}
                  formatValue={(v) => `${v.toFixed(2)}s`}
                  onValueChange={(next) => {
                    setSpringDuration(next);
                    setSpringReplayKey((k) => k + 1);
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <ScrubSlider
                  label={t('pg.stiffness')}
                  value={springStiffness}
                  min={60}
                  max={900}
                  step={10}
                  ticks={8}
                  tone={springTone}
                  onValueChange={(next) => {
                    setSpringStiffness(next);
                    setSpringReplayKey((k) => k + 1);
                  }}
                />
                <ScrubSlider
                  label={t('pg.damping')}
                  value={springDamping}
                  min={6}
                  max={60}
                  step={1}
                  ticks={8}
                  tone={springTone}
                  onValueChange={(next) => {
                    setSpringDamping(next);
                    setSpringReplayKey((k) => k + 1);
                  }}
                />
                <ScrubSlider
                  label={t('pg.mass')}
                  value={springMass}
                  min={0.5}
                  max={3.0}
                  step={0.1}
                  ticks={6}
                  tone={springTone}
                  formatValue={(v) => `${v.toFixed(1)}`}
                  onValueChange={(next) => {
                    setSpringMass(next);
                    setSpringReplayKey((k) => k + 1);
                  }}
                />
              </div>
            )}

            <InspectorPillGroup
              label={t('pg.tone')}
              value={springTone}
              onChange={setSpringTone}
              compact
              options={[
                { value: 'monochrome', label: t('pg.monochrome') },
                { value: 'accent', label: t('pg.accent') },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.showGrid')}
              checked={springGrid}
              onChange={setSpringGrid}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'slider':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.variant')}
              value={hwSliderVariant}
              onChange={setHwSliderVariant}
              compact
              options={[
                { value: 'scrub', label: 'scrub' },
                { value: 'track', label: 'track' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.tone')}
              value={hwSliderTone}
              onChange={setHwSliderTone}
              compact
              options={[
                { value: 'monochrome', label: t('pg.monochrome') },
                { value: 'accent', label: t('pg.accent') },
              ]}
            />

            <ScrubSlider
              label={t('pg.ticks')}
              value={hwSliderTicks}
              min={0}
              max={16}
              step={2}
              ticks={8}
              onValueChange={setHwSliderTicks}
            />

            <InspectorPillGroup
              label={t('pg.step')}
              value={hwSliderStep}
              onChange={setHwSliderStep}
              compact
              options={[
                { value: '1', label: '1' },
                { value: '5', label: '5' },
                { value: '10', label: '10' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.disabled')}
              checked={hwSliderDisabled}
              onChange={setHwSliderDisabled}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'border-beam':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.family')}
              value={beamFamily}
              onChange={setBeamFamily}
              compact
              options={[
                { value: 'rotate', label: 'rotate' },
                { value: 'pulse', label: 'pulse' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.look')}
              value={beamLook}
              onChange={setBeamLook}
              compact
              options={[
                { value: 'glow', label: t('overview.chamber.beamLookGlow') },
                { value: 'dither', label: t('overview.chamber.beamLookDither') },
                { value: 'mono', label: t('overview.chamber.beamLookMono') },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.thickness')}
              value={beamThickness}
              onChange={setBeamThickness}
              compact
              options={[
                { value: '1', label: '1px' },
                { value: '1.5', label: '1.5px' },
                { value: '2', label: '2px' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.speed')}
              value={beamSpeed}
              onChange={setBeamSpeed}
              compact
              options={[
                { value: 'slow', label: 'slow' },
                { value: 'normal', label: 'normal' },
                { value: 'fast', label: 'fast' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.tone')}
              value={beamTone}
              onChange={setBeamTone}
              compact
              options={[
                { value: 'pearl', label: 'pearl' },
                { value: 'monochrome', label: 'mono' },
                { value: 'accent', label: 'accent' },
                { value: 'success', label: 'success' },
                { value: 'warning', label: 'warning' },
                { value: 'danger', label: 'danger' },
              ]}
            />
          </div>
        );

      case 'liquid-gooey':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.preset')}
              value={gooeyPreset}
              onChange={setGooeyPreset}
              compact
              options={[
                { value: 'split', label: 'split' },
                { value: 'orbit', label: 'orbit' },
                { value: 'dock', label: 'dock' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.intensity')}
              value={gooeyIntensity}
              onChange={setGooeyIntensity}
              compact
              options={[
                { value: 'subtle', label: 'subtle' },
                { value: 'normal', label: 'normal' },
                { value: 'viscous', label: 'viscous' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.speed')}
              value={gooeySpeed}
              onChange={setGooeySpeed}
              compact
              options={[
                { value: 'slow', label: 'slow' },
                { value: 'normal', label: 'normal' },
                { value: 'fast', label: 'fast' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.interactive')}
              checked={gooeyInteractive}
              onChange={setGooeyInteractive}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />

            {renderToneAndJewel(gooeyTone, setGooeyTone, gooeyJewel, setGooeyJewel)}
          </div>
        );

      case 'metal-ring':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.variant')}
              value={metalVariant}
              onChange={setMetalVariant}
              compact
              options={[
                { value: 'titanium', label: 'titanium' },
                { value: 'chrome', label: 'chrome' },
                { value: 'obsidian', label: 'obsidian' },
                { value: 'gold', label: 'gold' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.shape')}
              value={metalShape}
              onChange={setMetalShape}
              compact
              options={[
                { value: 'circle', label: 'circle' },
                { value: 'pill', label: 'pill' },
                { value: 'rounded', label: 'rounded' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.thickness')}
              value={metalThickness}
              onChange={setMetalThickness}
              compact
              options={[
                { value: 'thin', label: 'thin' },
                { value: 'normal', label: 'normal' },
                { value: 'bold', label: 'bold' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.speed')}
              value={metalSpeed}
              onChange={setMetalSpeed}
              compact
              options={[
                { value: 'slow', label: 'slow' },
                { value: 'normal', label: 'normal' },
                { value: 'fast', label: 'fast' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.interactive')}
              checked={metalInteractive}
              onChange={setMetalInteractive}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'voice-wave':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.variant')}
              value={voiceVariant}
              onChange={setVoiceVariant}
              compact
              options={[
                { value: 'ring', label: 'ring' },
                { value: 'edge', label: 'edge' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.intensity')}
              value={voiceIntensity}
              onChange={setVoiceIntensity}
              compact
              options={[
                { value: 'calm', label: 'calm' },
                { value: 'listening', label: 'listening' },
                { value: 'speaking', label: 'speaking' },
              ]}
            />

            {renderToneAndJewel(voiceTone, setVoiceTone, voiceJewel, setVoiceJewel)}
          </div>
        );

      case 'image-reveal':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.state')}
              value={revealState}
              onChange={setRevealState}
              compact
              options={[
                { value: 'generating', label: 'generating' },
                { value: 'revealing', label: 'revealing' },
                { value: 'revealed', label: 'revealed' },
              ]}
            />

            {renderToneAndJewel(revealTone, setRevealTone, revealJewel, setRevealJewel)}
          </div>
        );

      case 'optical-chamber':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.tone')}
              value={chamberTone}
              onChange={setChamberTone}
              compact
              options={[
                { value: 'darkroom', label: 'darkroom' },
                { value: 'pearl', label: 'pearl' },
                { value: 'porcelain', label: 'porcelain' },
                { value: 'auto', label: 'auto' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.height')}
              value={chamberHeight}
              onChange={setChamberHeight}
              compact
              options={[
                { value: 'auto', label: 'auto' },
                { value: 'sm', label: 'sm' },
                { value: 'md', label: 'md' },
                { value: 'lg', label: 'lg' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.showGrid')}
              checked={chamberGrid}
              onChange={setChamberGrid}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'popover':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.side')}
              value={popSide}
              onChange={setPopSide}
              compact
              options={[
                { value: 'top', label: 'top' },
                { value: 'bottom', label: 'bottom' },
                { value: 'left', label: 'left' },
                { value: 'right', label: 'right' },
              ]}
            />

            <InspectorPillGroup
              label={t('pg.align')}
              value={popAlign}
              onChange={setPopAlign}
              compact
              options={[
                { value: 'start', label: 'start' },
                { value: 'center', label: 'center' },
                { value: 'end', label: 'end' },
              ]}
            />

            <InspectorToggleRow
              label={t('pg.showArrow')}
              checked={popArrow}
              onChange={setPopArrow}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'tabs':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorToggleRow
              label={t('pg.stabilizeHeight')}
              checked={tabsStabilize}
              onChange={setTabsStabilize}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <p className="m-0 text-xs leading-relaxed text-fg-subtle">
              {isZh
                ? '在左侧切换 1 行与 4 行面板并观察下方锚线：开启后高度锁定为最大值，垂直位移严格为 0px。'
                : 'Switch between the 1-line and 4-row panels on the left and watch the anchor line below stay locked at 0px shift.'}
            </p>
          </div>
        );

      case 'combobox':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorToggleRow
              label={t('pg.multiple')}
              checked={comboMultiple}
              onChange={setComboMultiple}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <InspectorToggleRow
              label={t('pg.clearable')}
              checked={comboClearable}
              onChange={setComboClearable}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <InspectorToggleRow
              label={t('pg.loading')}
              checked={comboLoading}
              onChange={setComboLoading}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'field':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorToggleRow
              label={t('pg.reserveSpace')}
              checked={fieldReserve}
              onChange={setFieldReserve}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <InspectorToggleRow
              label={t('pg.simulateError')}
              checked={fieldErrDemo}
              onChange={setFieldErrDemo}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <p className="m-0 text-xs leading-relaxed text-fg-subtle">
              {isZh
                ? '切换模拟错误态并观察左侧按钮坐标：开启预留槽后按钮位移严格为 0px。'
                : 'Toggle validation error and watch the button below stay at 0px vertical displacement when reserved.'}
            </p>
          </div>
        );

      case 'button':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.variant')}
              value={btnVariant}
              onChange={setBtnVariant}
              compact
              options={[
                { value: 'primary', label: 'primary' },
                { value: 'secondary', label: 'secondary' },
                { value: 'subtle', label: 'subtle' },
                { value: 'tinted', label: 'tinted' },
                { value: 'outline', label: 'outline' },
                { value: 'ghost', label: 'ghost' },
                { value: 'danger', label: 'danger' },
              ]}
            />
            <InspectorPillGroup
              label={t('pg.shape')}
              value={btnShape}
              onChange={setBtnShape}
              compact
              options={[
                { value: 'pill', label: 'pill' },
                { value: 'control', label: 'control' },
              ]}
            />
            <InspectorPillGroup
              label={t('pg.size')}
              value={btnSize}
              onChange={setBtnSize}
              compact
              options={[
                { value: 'xs', label: 'xs' },
                { value: 'sm', label: 'sm' },
                { value: 'md', label: 'md' },
                { value: 'lg', label: 'lg' },
              ]}
            />
            <InspectorToggleRow
              label={t('pg.loading')}
              checked={btnLoading}
              onChange={setBtnLoading}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'badge':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.tone')}
              value={badgeTone}
              onChange={setBadgeTone}
              compact
              options={[
                { value: 'neutral', label: 'neutral' },
                { value: 'accent', label: 'accent' },
                { value: 'success', label: 'success' },
                { value: 'warning', label: 'warning' },
                { value: 'danger', label: 'danger' },
                { value: 'info', label: 'info' },
              ]}
            />
            <InspectorPillGroup
              label={t('pg.variant')}
              value={badgeVariant}
              onChange={setBadgeVariant}
              compact
              options={[
                { value: 'soft', label: 'soft' },
                { value: 'solid', label: 'solid' },
                { value: 'outline', label: 'outline' },
              ]}
            />
            <InspectorToggleRow
              label="Dot"
              checked={badgeDot}
              onChange={setBadgeDot}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'segmented-control':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.size')}
              value={segSize}
              onChange={setSegSize}
              compact
              options={[
                { value: 'xs', label: 'xs' },
                { value: 'sm', label: 'sm' },
                { value: 'md', label: 'md' },
              ]}
            />
            <InspectorPillGroup
              label={t('pg.shape')}
              value={segShape}
              onChange={setSegShape}
              compact
              options={[
                { value: 'pill', label: 'pill' },
                { value: 'control', label: 'control' },
              ]}
            />
            <InspectorToggleRow
              label={t('pg.equalWidth')}
              checked={segEqual}
              onChange={setSegEqual}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'alert':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.tone')}
              value={alertTone}
              onChange={(next) => {
                setAlertTone(next);
                setAlertDismissed(false);
              }}
              compact
              options={[
                { value: 'info', label: 'info' },
                { value: 'success', label: 'success' },
                { value: 'warning', label: 'warning' },
                { value: 'danger', label: 'danger' },
              ]}
            />
            <InspectorPillGroup
              label={t('pg.variant')}
              value={alertVariant}
              onChange={(next) => {
                setAlertVariant(next);
                setAlertDismissed(false);
              }}
              compact
              options={[
                { value: 'soft', label: 'soft' },
                { value: 'outline', label: 'outline' },
                { value: 'banner', label: 'banner' },
              ]}
            />
          </div>
        );

      case 'progress':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.tone')}
              value={progressTone}
              onChange={setProgressTone}
              compact
              options={[
                { value: 'accent', label: 'accent' },
                { value: 'success', label: 'success' },
                { value: 'warning', label: 'warning' },
                { value: 'danger', label: 'danger' },
              ]}
            />
            <ScrubSlider
              label={isZh ? '进度' : 'Progress'}
              value={progressVal}
              min={0}
              max={100}
              step={1}
              ticks={10}
              disabled={progressIndet}
              formatValue={(v) => `${v}%`}
              onValueChange={setProgressVal}
            />
            <InspectorToggleRow
              label={t('pg.indeterminate')}
              checked={progressIndet}
              onChange={setProgressIndet}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'otp-input':
        return (
          <div className="flex flex-col gap-3.5">
            <InspectorPillGroup
              label={t('pg.digits')}
              value={otpLength}
              onChange={(next) => {
                setOtpLength(next);
                setOtpVal((v) => v.slice(0, Number(next)));
              }}
              compact
              options={[
                { value: '6', label: '6' },
                { value: '8', label: '8' },
              ]}
            />
            <InspectorToggleRow
              label={t('pg.separator')}
              checked={otpSep}
              onChange={setOtpSep}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
            <InspectorToggleRow
              label={isZh ? '错误态' : 'Invalid'}
              checked={otpInvalid}
              onChange={setOtpInvalid}
              onLabel={t('pg.on')}
              offLabel={t('pg.off')}
            />
          </div>
        );

      case 'empty-state':
        return (
          <InspectorPillGroup
            label={t('pg.variant')}
            value={emptyVariant}
            onChange={setEmptyVariant}
            compact
            options={[
              { value: 'first-use', label: 'first' },
              { value: 'no-results', label: 'empty' },
              { value: 'cleared', label: 'clear' },
              { value: 'error', label: 'error' },
            ]}
          />
        );

      case 'description-list':
        return (
          <InspectorPillGroup
            label={isZh ? '布局' : 'Layout'}
            value={dlLayout}
            onChange={setDlLayout}
            compact
            options={[
              { value: 'horizontal', label: 'horizontal' },
              { value: 'stacked', label: 'stacked' },
              { value: 'grid', label: 'grid' },
            ]}
          />
        );

      case 'card':
        return (
          <InspectorPillGroup
            label={t('pg.tone')}
            value={cardTone}
            onChange={setCardTone}
            compact
            options={[
              { value: 'default', label: 'default' },
              { value: 'accent', label: 'accent' },
              { value: 'danger', label: 'danger' },
            ]}
          />
        );

      case 'kinetic-slider':
        return (
          <div className="flex flex-col gap-3.5">
            <ScrubSlider
              label={t('registry.preview.sliderLabel')}
              value={sliderVal}
              min={0}
              max={100}
              step={1}
              ticks={10}
              formatValue={(v) => `${v}%`}
              onValueChange={setSliderVal}
            />
            <p className="m-0 text-xs leading-relaxed text-fg-subtle">
              {t('registry.playgroundDirectHint')}
            </p>
          </div>
        );

      default:
        return (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-xs leading-relaxed text-fg-muted">
              {t('registry.playgroundDirectHint')}
            </p>
            <div className="ol-stage-matte flex flex-col gap-1.5 rounded-[12px] p-3">
              <span className="font-mono text-[11px] text-fg-subtle">Strict CSP · Zero Inline</span>
              <span className="text-xs text-fg-muted">
                {isZh
                  ? '该组件直接支持舞台点击、键盘导航与焦点环检验。'
                  : 'Interact directly on the matte stage with pointer or keyboard navigation.'}
              </span>
            </div>
          </div>
        );
    }
  };

  // Interactive Live Preview Stage for ALL 62 items (centered on pure borderless #171717 / #efefef matte stage)
  const renderStage = () => {
    switch (itemName) {
      case 'thinking-orb':
        return (
          <ThinkingOrb
            state={orbState}
            tone={orbTone}
            accent={orbTone === 'accent' ? orbJewel : undefined}
            size={orbSize}
            cursorGravity={orbGravity}
            showChamber={orbChamber}
            paused={fxPaused}
            label={t(`pg.orb.${orbState}` as MessageKey)}
            labelVisibility="sr-only"
          />
        );

      case 'spring-curve':
        return (
          <div className="flex w-full max-w-[320px] flex-col items-center gap-4 pb-8">
            <SpringCurve
              mode={springMode}
              duration={springDuration}
              bounce={springBounce}
              stiffness={springStiffness}
              damping={springDamping}
              mass={springMass}
              tone={springTone}
              showGrid={springGrid}
              showMetrics
              interactive
              onChange={handleSpringInteractiveChange}
              label={isZh ? '交互式弹簧物理曲线' : 'Interactive spring physics curve'}
              className="w-full"
            />
            <SpringPhysicsTrack
              stiffness={resolvedSpringPhysics.stiffness}
              damping={resolvedSpringPhysics.damping}
              mass={resolvedSpringPhysics.mass}
              tone={springTone}
              replayKey={springReplayKey}
              label={isZh ? '弹簧物理位移预览' : 'Spring physics step response track'}
            />
          </div>
        );

      case 'slider':
        return (
          <div className="flex w-full max-w-[320px] flex-col gap-4">
            <Slider
              label={isZh ? '缩放比例' : 'Scale'}
              variant={hwSliderVariant}
              tone={hwSliderTone}
              value={hwSliderScale}
              onValueChange={setHwSliderScale}
              min={0}
              max={100}
              step={Number(hwSliderStep)}
              ticks={hwSliderTicks}
              disabled={hwSliderDisabled}
              formatValue={(v) => `${v}%`}
            />
            <Slider
              label={isZh ? '光学不透明度' : 'Opacity'}
              variant={hwSliderVariant}
              tone={hwSliderTone}
              value={hwSliderOpacity}
              onValueChange={setHwSliderOpacity}
              min={0}
              max={100}
              step={Number(hwSliderStep)}
              ticks={hwSliderTicks}
              disabled={hwSliderDisabled}
              formatValue={(v) => `${v}%`}
            />
          </div>
        );

      case 'border-beam':
        return (
          <BorderBeam
            state={fxPaused ? 'paused' : 'active'}
            family={beamFamily}
            look={beamLook}
            speed={beamSpeed}
            tone={beamTone}
            thickness={beamThickness}
            radius="overlay"
            className="w-full max-w-sm"
          >
            <div className="ol-bezel-card flex flex-col gap-3 rounded-overlay p-4 text-fg">
              <div className="flex items-center justify-between gap-2">
                <ThinkingOrb
                  state={fxPaused ? 'idle' : 'streaming'}
                  tone="monochrome"
                  size="sm"
                  paused={fxPaused}
                  label={fxPaused ? t('pg.orb.idle') : t('pg.orb.streaming')}
                />
                <Badge tone="neutral" mono>
                  {beamThickness}px · {beamLook}
                </Badge>
              </div>
              <p className="m-0 text-xs leading-relaxed text-fg-muted">
                {t('overview.chamber.beamPromptPlaceholder')}
              </p>
            </div>
          </BorderBeam>
        );

      case 'liquid-gooey':
        return (
          <LiquidGooey
            preset={gooeyPreset}
            intensity={gooeyIntensity}
            speed={gooeySpeed}
            tone={gooeyTone}
            accent={gooeyTone === 'accent' ? gooeyJewel : undefined}
            interactive={gooeyInteractive}
            paused={fxPaused}
            className="h-48 w-72"
          />
        );

      case 'metal-ring':
        return (
          <MetalRing
            variant={metalVariant}
            shape={metalShape}
            thickness={metalThickness}
            speed={metalSpeed}
            interactive={metalInteractive}
            paused={fxPaused}
          >
            {metalShape === 'circle' ? (
              <div className="ol-bezel-well flex size-28 flex-col items-center justify-center gap-1.5 rounded-full text-fg">
                <BrandMark small className="size-8" />
                <span className="font-mono text-[11px] text-fg-subtle">{metalVariant}</span>
              </div>
            ) : (
              <div
                className={cn(
                  'ol-bezel-well flex items-center gap-2.5 px-5 py-3 text-fg',
                  metalShape === 'pill' ? 'rounded-full' : 'rounded-container',
                )}
              >
                <BrandMark small className="size-5" />
                <span className="text-xs font-medium tracking-tight">OpenLinkOS</span>
                <Badge tone="neutral" mono>
                  {metalVariant}
                </Badge>
              </div>
            )}
          </MetalRing>
        );

      case 'voice-wave':
        return (
          <VoiceWave
            variant={voiceVariant}
            intensity={voiceIntensity}
            tone={voiceTone}
            accent={voiceTone === 'accent' ? voiceJewel : undefined}
            paused={fxPaused}
            className={voiceVariant === 'ring' ? 'size-48' : 'h-32 w-full max-w-md'}
          />
        );

      case 'image-reveal':
        return (
          <ImageReveal
            state={revealState}
            tone={revealTone}
            accent={revealTone === 'accent' ? revealJewel : undefined}
            replayKey={revealKey}
            showReplayButton={false}
            className="mb-8 h-52 w-80 max-w-full"
          />
        );

      case 'optical-chamber':
        return (
          <OpticalChamber
            tone={chamberTone}
            grid={chamberGrid}
            aspect="auto"
            title="OpticalChamber"
            badge={
              <Badge tone="neutral" mono>
                {chamberTone} · {chamberHeight}
              </Badge>
            }
            className="w-full max-w-sm"
            stageClassName="min-h-40"
          >
            <ThinkingOrb
              state="planning"
              tone="monochrome"
              size="md"
              showChamber={false}
              label={t('pg.orb.planning')}
            />
          </OpticalChamber>
        );

      case 'popover':
        return (
          <div className="flex flex-col items-center gap-3">
            <Popover>
              <PopoverTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
                {t('patterns.csp.popoverBtn')}
              </PopoverTrigger>
              <PopoverContent
                side={popSide}
                align={popAlign}
                sideOffset={8}
                collisionPadding={12}
                showArrow={popArrow}
              >
                <PopoverHeader>
                  <PopoverTitle>{t('patterns.csp.popoverTitle')}</PopoverTitle>
                  <PopoverDescription>{t('patterns.csp.popoverDesc')}</PopoverDescription>
                </PopoverHeader>
                <PopoverFooter>
                  <PopoverClose render={<Button size="sm" variant="secondary" shape="pill" />}>
                    {t('patterns.csp.popoverClose')}
                  </PopoverClose>
                </PopoverFooter>
              </PopoverContent>
            </Popover>
            <span className="font-mono text-[11px] text-fg-subtle">
              side=&quot;{popSide}&quot; · align=&quot;{popAlign}&quot; · showArrow=
              {String(popArrow)}
            </span>
          </div>
        );

      case 'tabs':
        return (
          <div className="ol-bezel-card flex w-full max-w-md flex-col gap-3 rounded-[16px] p-4">
            <Tabs defaultValue="a" stabilizeHeight={tabsStabilize}>
              <TabsList>
                <TabsTrigger value="a">{t('registry.preview.tabA')}</TabsTrigger>
                <TabsTrigger value="b" badge={12}>
                  {t('registry.preview.tabB')}
                </TabsTrigger>
                <TabsTrigger value="c">{t('registry.preview.tabC')}</TabsTrigger>
              </TabsList>
              <TabsContent value="a" className="pt-3 text-xs text-fg-muted">
                {t('registry.preview.cardDesc')}
              </TabsContent>
              <TabsContent
                value="b"
                className="flex flex-col gap-1 pt-3 font-mono text-xs text-fg-muted"
              >
                <span>p95 latency · 24 ms (ap-east-1)</span>
                <span>uptime · 99.99% (30d rolling)</span>
                <span>CSP violations · 0 runtime styles</span>
                <span>vertical delta · {tabsStabilize ? '0px (locked)' : 'variable'}</span>
              </TabsContent>
              <TabsContent value="c" className="pt-3 font-mono text-xs text-fg-muted">
                --ol-color-accent-solid · --ol-radius-control
              </TabsContent>
            </Tabs>
            <div className="ol-hairline-top flex items-center justify-between pt-2.5 text-[11px] text-fg-subtle">
              <span>{isZh ? '下方固定锚线' : 'Lower Anchor Line'}</span>
              <Badge tone={tabsStabilize ? 'success' : 'warning'} mono>
                {tabsStabilize ? '|ΔY| === 0px' : 'unlocked'}
              </Badge>
            </div>
          </div>
        );

      case 'combobox':
        return (
          <div className="ol-bezel-card flex w-full max-w-sm flex-col gap-2.5 rounded-[16px] p-4">
            {comboMultiple ? (
              <SimpleCombobox
                multiple={true}
                clearable={comboClearable}
                loading={comboLoading}
                aria-label={t('registry.preview.selectAria')}
                options={COMBOBOX_REGIONS}
                value={comboMultiVal}
                onValueChange={setComboMultiVal}
                placeholder={isZh ? '多选边缘区域…' : 'Search grouped edge regions…'}
                emptyMessage={isZh ? '未找到匹配区域' : 'No matching regions'}
              />
            ) : (
              <SimpleCombobox
                multiple={false}
                clearable={comboClearable}
                loading={comboLoading}
                aria-label={t('registry.preview.selectAria')}
                options={COMBOBOX_REGIONS}
                value={comboVal}
                onValueChange={setComboVal}
                placeholder={isZh ? '搜索边缘区域…' : 'Search edge regions…'}
                emptyMessage={isZh ? '未找到匹配区域' : 'No matching regions'}
              />
            )}
            <span className="font-mono text-[11px] text-fg-subtle">
              {comboMultiple
                ? `${isZh ? '已选：' : 'Selected: '}${comboMultiVal.map((v) => v.value).join(', ') || '—'}`
                : `${isZh ? '当前选择：' : 'Selected: '}${comboVal?.value ?? '—'}`}
            </span>
          </div>
        );

      case 'field':
        return (
          <div className="ol-bezel-card flex w-full max-w-sm flex-col gap-2.5 rounded-[16px] p-4">
            <FormField
              label={t('registry.preview.sampleInputLabel')}
              reserveMessageSpace={fieldReserve}
              error={
                fieldErrDemo
                  ? isZh
                    ? '集群标识符须符合 RFC-1123 规范。'
                    : 'Cluster identifier must match RFC-1123.'
                  : undefined
              }
              help={
                !fieldErrDemo
                  ? isZh
                    ? '小写字母与连字符组成。'
                    : 'Lowercase letters and hyphens.'
                  : undefined
              }
            >
              <ClearableInput
                value={fieldText}
                invalid={fieldErrDemo}
                onChange={(e) => setFieldText(e.target.value)}
                onClear={() => setFieldText('')}
              />
            </FormField>
            <FormField label={t('patterns.auth.passwordLabel')}>
              <PasswordInput defaultValue="openlinkos-v5" />
            </FormField>
            <Button size="sm" variant="primary" shape="pill" className="w-full">
              {t('registry.preview.sampleBtn')}
            </Button>
          </div>
        );

      case 'button':
        return (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant={btnVariant} shape={btnShape} size={btnSize} loading={btnLoading}>
              {t('registry.preview.sampleBtn')}
            </Button>
            <Button variant="secondary" shape={btnShape} size={btnSize}>
              {t('registry.preview.btnSecondary')}
            </Button>
            <Button variant="subtle" shape={btnShape} size={btnSize}>
              subtle
            </Button>
            <Button variant="tinted" shape={btnShape} size={btnSize}>
              tinted
            </Button>
          </div>
        );

      case 'badge':
        return (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Badge tone={badgeTone} variant={badgeVariant} dot={badgeDot}>
              {t('registry.preview.badgeLive')}
            </Badge>
            <Badge tone="neutral" mono>
              v5.0.0
            </Badge>
            <Badge tone="success" dot>
              {t('status.up')}
            </Badge>
            <Badge tone="warning">{t('status.degraded')}</Badge>
            <Badge tone="danger">{t('status.down')}</Badge>
          </div>
        );

      case 'status-pill':
        return (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <StatusPill status="up" label={t('status.up')} />
            <StatusPill status="degraded" label={t('status.degraded')} />
            <StatusPill status="down" label={t('status.down')} />
            <StatusPill status="maintenance" label={t('status.maintenance')} />
            <StatusPill status="pending" label={t('status.pending')} />
            <StatusPill status="paused" label={t('status.paused')} />
            <StatusPill status="unknown" label={t('status.unknown')} />
          </div>
        );

      case 'separator':
        return (
          <div className="ol-bezel-card flex w-full max-w-md flex-col gap-4 rounded-[16px] p-5">
            <div className="flex items-center justify-center gap-3 text-xs text-fg-muted">
              <span>{t('registry.preview.tabA')}</span>
              <Separator orientation="vertical" className="h-4" />
              <span>{t('registry.preview.tabB')}</span>
              <Separator orientation="vertical" className="h-4" />
              <span>{t('registry.preview.tabC')}</span>
            </div>
            <Separator label={isZh ? '或者' : 'OR'} />
            <p className="m-0 text-center text-xs text-fg-subtle">
              {isZh ? '半透明发丝分隔线，自动适配亮/暗对比度。' : 'Translucent hairline divider.'}
            </p>
          </div>
        );

      case 'kbd':
        return (
          <div className="flex flex-wrap items-center justify-center gap-5">
            <KbdGroup separator="+">
              <Kbd size="md">⌘</Kbd>
              <Kbd size="md">K</Kbd>
            </KbdGroup>
            <KbdGroup separator="+">
              <Kbd size="sm">⇧</Kbd>
              <Kbd size="sm">⌘</Kbd>
              <Kbd size="sm">P</Kbd>
            </KbdGroup>
            <Kbd size="sm" variant="subtle">
              /
            </Kbd>
            <Kbd size="sm">ESC</Kbd>
          </div>
        );

      case 'openlinkos-style':
        return (
          <div className="grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="ol-bezel-well rounded-[16px] p-4 text-center text-xs font-medium text-fg">
              {t('registry.preview.styleWell')}
            </div>
            <div className="ol-bezel-card rounded-[16px] p-4 text-center text-xs font-medium text-fg">
              {t('registry.preview.styleCard')}
            </div>
            <div className="ol-glass-regular rounded-[16px] p-4 text-center text-xs font-medium text-fg">
              {t('registry.preview.styleGlass')}
            </div>
          </div>
        );

      case 'utils':
        return (
          <div className="flex flex-col items-center gap-3">
            <div
              className={cn(
                'rounded-[14px] px-4 py-2.5 text-xs font-medium transition-colors',
                cnHighlighted ? 'ol-pill-tinted' : 'ol-bezel-card text-fg-muted',
              )}
            >
              cn(&apos;ol-bezel-card&apos;, active &amp;&amp; &apos;ol-pill-tinted&apos;)
            </div>
            <Button
              size="xs"
              variant="subtle"
              shape="pill"
              onClick={() => setCnHighlighted((prev) => !prev)}
            >
              {isZh ? '切换条件类名' : 'Toggle Conditional Class'}
            </Button>
          </div>
        );

      case 'csp-provider':
        return (
          <div className="w-full max-w-md">
            <Alert
              tone="success"
              variant="soft"
              title="OpenLinkOSCSPProvider"
              description={t('registry.preview.cspReady')}
            />
          </div>
        );

      case 'theme-bridge':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] p-4">
            <DescriptionList layout="horizontal" size="sm">
              <DescriptionItem
                term="--ol-color-bg"
                value={tokenReadout['--ol-color-bg'] || '—'}
                mono
              />
              <DescriptionItem
                term="--ol-color-surface"
                value={tokenReadout['--ol-color-surface'] || '—'}
                mono
              />
              <DescriptionItem
                term="--ol-color-accent-solid"
                value={tokenReadout['--ol-color-accent-solid'] || '—'}
                mono
              />
            </DescriptionList>
          </div>
        );

      case 'checkbox':
        return (
          <div className="ol-bezel-card flex w-full max-w-sm flex-col gap-3 rounded-[16px] p-4">
            <Checkbox
              label={isZh ? '全选安全护栏' : 'Select all safeguards'}
              checked={allChecked}
              indeterminate={someChecked}
              onCheckedChange={(checked) =>
                setCheckedItems(checked ? ['csp', 'a11y', 'motion'] : [])
              }
            />
            <Separator />
            <CheckboxGroup value={checkedItems} onValueChange={setCheckedItems}>
              <Checkbox value="csp" label="Strict CSP (0 inline styles)" />
              <Checkbox value="a11y" label="WCAG 2.2 AA Contrast" />
              <Checkbox
                value="motion"
                label={isZh ? '减弱动态自动回退' : 'Reduced motion fallback'}
              />
            </CheckboxGroup>
          </div>
        );

      case 'radio-group':
        return (
          <div className="flex w-full max-w-md flex-col gap-3">
            <RadioGroup
              label={isZh ? '部署计算层级' : 'Compute Tier'}
              value={radioTier}
              onValueChange={(next) => setRadioTier(String(next))}
            >
              <RadioCard
                value="edge"
                label={isZh ? '边缘 POP 节点' : 'Edge POP'}
                description={isZh ? '全球就近路由，P95 < 25 ms' : 'Sub-25ms global edge routing'}
                meta="MIT"
              />
              <RadioCard
                value="dedicated"
                label={isZh ? '专属隔离集群' : 'Dedicated Cluster'}
                description={isZh ? '独立硬件安全模块与短效 CA' : 'Isolated HSM with ephemeral CA'}
                meta="SLA 99.99%"
              />
              <Radio value="custom" label={isZh ? '自定义混合拓扑' : 'Custom hybrid topology'} />
            </RadioGroup>
          </div>
        );

      case 'switch':
        return (
          <div className="ol-bezel-card flex items-center gap-3 rounded-[16px] px-4 py-3">
            <Switch
              checked={switchOn}
              onCheckedChange={setSwitchOn}
              aria-label={t('patterns.csp.switchLabel')}
            />
            <span className="text-xs font-medium text-fg">{t('patterns.csp.switchLabel')}</span>
            <Badge tone={switchOn ? 'success' : 'neutral'} mono>
              {switchOn ? t('pg.on') : t('pg.off')}
            </Badge>
          </div>
        );

      case 'select':
        return (
          <div className="w-full max-w-xs">
            <Select value={selectVal} onValueChange={(v) => v && setSelectVal(v)}>
              <SelectTrigger aria-label={t('registry.preview.selectAria')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ap-east-1">ap-east-1</SelectItem>
                <SelectItem value="us-west-2">us-west-2</SelectItem>
                <SelectItem value="eu-central-1">eu-central-1</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );

      case 'otp-input':
        return (
          <div className="flex flex-col items-center gap-3">
            <OtpInput
              length={Number(otpLength)}
              showSeparator={otpSep}
              invalid={otpInvalid}
              value={otpVal}
              onValueChange={setOtpVal}
              label={t('patterns.auth.otpLabel')}
            />
            <span className="ol-tabular font-mono text-xs text-fg-subtle">
              {isZh ? '已输入：' : 'Value: '}
              {otpVal || '—'} ({otpVal.length}/{otpLength})
            </span>
          </div>
        );

      case 'number-field':
        return (
          <NumberField
            label={isZh ? '拨测并发速率' : 'Probe Concurrency'}
            value={numVal}
            onValueChange={setNumVal}
            min={5}
            max={100}
            step={5}
            unit="req/s"
          />
        );

      case 'micro-switch-chip':
        return (
          <MicroSwitchChip
            checked={microOn}
            onChange={setMicroOn}
            label={t('registry.preview.microSwitch')}
          />
        );

      case 'segmented-control':
        return (
          <div className="flex w-full max-w-md flex-col items-center gap-3">
            <SegmentedControl
              ariaLabel={t('overview.chamber.tabsSegLabel')}
              value={segVal}
              onValueChange={setSegVal}
              size={segSize}
              shape={segShape}
              equalWidth={segEqual}
              className={segEqual ? 'w-full' : undefined}
              options={[
                { value: 'canvas', label: t('overview.chamber.tabsModeCanvas') },
                { value: 'code', label: t('overview.chamber.tabsModeCode') },
                { value: 'tokens', label: t('overview.chamber.tabsModeTokens') },
              ]}
            />
            <span className="font-mono text-xs text-fg-subtle">
              role=&quot;radiogroup&quot; · value=&quot;{segVal}&quot;
            </span>
          </div>
        );

      case 'nav-tabs':
        return (
          <div className="ol-bezel-card w-full max-w-lg rounded-[16px] px-4 pt-2">
            <NavTabs
              ariaLabel={isZh ? '演示路由导航' : 'Demo workspace navigation'}
              activeId={navTabActive}
              moreLabel={isZh ? '更多' : 'More'}
              items={[
                {
                  id: 'overview',
                  label: t('nav.overview'),
                  href: '#nav-overview',
                  onClick: (e) => {
                    e.preventDefault();
                    setNavTabActive('overview');
                  },
                },
                {
                  id: 'workbench',
                  label: t('nav.workbench'),
                  href: '#nav-workbench',
                  count: 8,
                  onClick: (e) => {
                    e.preventDefault();
                    setNavTabActive('workbench');
                  },
                },
                {
                  id: 'patterns',
                  label: t('nav.patterns'),
                  href: '#nav-patterns',
                  onClick: (e) => {
                    e.preventDefault();
                    setNavTabActive('patterns');
                  },
                },
                {
                  id: 'registry',
                  label: t('nav.registry'),
                  href: '#nav-registry',
                  count: 62,
                  onClick: (e) => {
                    e.preventDefault();
                    setNavTabActive('registry');
                  },
                },
              ]}
            />
          </div>
        );

      case 'breadcrumb':
        return (
          <div className="ol-bezel-card rounded-[16px] px-4 py-3">
            <Breadcrumb aria-label={isZh ? '路径导航' : 'Breadcrumb'}>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="#ws" onClick={(e) => e.preventDefault()}>
                    {isZh ? '工作区' : 'Workspace'}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbEllipsis label={isZh ? '更多层级' : 'More pages'} />
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="#clusters" onClick={(e) => e.preventDefault()}>
                    {isZh ? '边缘集群' : 'Edge Clusters'}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>ap-east-1</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        );

      case 'pagination':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] px-4 py-3">
            <Pagination
              page={pageNum}
              totalPages={12}
              onPageChange={setPageNum}
              previousLabel={t('workbench.table.prev')}
              nextLabel={t('workbench.table.next')}
              aria-label={isZh ? '分页导航' : 'Pagination'}
            />
          </div>
        );

      case 'sliding-glass-tabs':
        return (
          <SlidingGlassTabs
            ariaLabel={t('registry.preview.slidingTabsAria')}
            value={slidingTab}
            onChange={setSlidingTab}
            options={[
              { value: 'liquid', label: t('methodology.kinetics.tabLiquid') },
              { value: 'spatial', label: t('methodology.kinetics.tabSpatial') },
              { value: 'velocity', label: t('methodology.kinetics.tabVelocity') },
            ]}
          />
        );

      case 'dialog':
        return (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Dialog>
              <DialogTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
                {t('registry.preview.sampleDialogBtn')}
              </DialogTrigger>
              <DialogContent closeLabel={t('dialog.close')}>
                <DialogHeader>
                  <DialogTitle>{t('registry.preview.sampleDialogTitle')}</DialogTitle>
                  <DialogDescription>{t('registry.preview.sampleDialogDesc')}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button variant="secondary" size="sm" shape="pill" />}>
                    {t('workbench.confirm.cancel')}
                  </DialogClose>
                  <DialogClose render={<Button variant="primary" size="sm" shape="pill" />}>
                    {t('workbench.confirm.confirm')}
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="danger" size="sm" shape="pill" />}>
                {t('workbench.drawer.archiveBtn')}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('workbench.confirm.archiveTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('workbench.confirm.archiveDesc')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel render={<Button variant="secondary" size="sm" shape="pill" />}>
                    {t('workbench.confirm.cancel')}
                  </AlertDialogCancel>
                  <AlertDialogAction render={<Button variant="danger" size="sm" shape="pill" />}>
                    {t('workbench.confirm.confirm')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );

      case 'drawer':
        return (
          <Drawer>
            <DrawerTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
              {t('registry.preview.sampleDrawerBtn')}
            </DrawerTrigger>
            <DrawerContent size="sm" closeLabel={t('drawer.close')}>
              <DrawerHeader>
                <DrawerTitle>{t('registry.preview.sampleDrawerTitle')}</DrawerTitle>
                <DrawerDescription>{t('registry.preview.sampleDrawerDesc')}</DrawerDescription>
              </DrawerHeader>
              <DrawerBody>
                <p className="text-xs leading-relaxed text-fg-muted">
                  {t('registry.preview.cspReady')}
                </p>
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        );

      case 'menu':
        return (
          <Menu>
            <MenuTrigger render={<Button variant="secondary" size="sm" shape="pill" />}>
              {t('patterns.csp.menuBtn')}
            </MenuTrigger>
            <MenuContent>
              <MenuItem onClick={() => toast(t('patterns.csp.menuTriggered'), { tone: 'success' })}>
                {t('patterns.csp.menuItem1')}
              </MenuItem>
              <MenuItem onClick={() => toast(t('patterns.csp.menuTriggered'), { tone: 'info' })}>
                {t('patterns.csp.menuItem2')}
              </MenuItem>
            </MenuContent>
          </Menu>
        );

      case 'tooltip':
        return (
          <TooltipProvider>
            <SimpleTooltip content={t('patterns.csp.tooltipText')}>
              <Button variant="secondary" size="sm" shape="pill">
                {t('patterns.csp.tooltipBtn')}
              </Button>
            </SimpleTooltip>
          </TooltipProvider>
        );

      case 'toast':
        return (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              onClick={() => toast(t('registry.preview.sampleToast'), { tone: 'success' })}
            >
              {isZh ? '成功通知' : 'Success Toast'}
            </Button>
            <Button
              variant="subtle"
              size="sm"
              shape="pill"
              onClick={() => toast(t('registry.preview.cspReady'), { tone: 'info' })}
            >
              {isZh ? '信息通知' : 'Info Toast'}
            </Button>
          </div>
        );

      case 'command-palette':
        return (
          <>
            <Button variant="secondary" size="sm" shape="pill" onClick={() => setPaletteOpen(true)}>
              {t('registry.preview.paletteBtn')}
            </Button>
            <CommandPalette
              open={paletteOpen}
              onOpenChange={setPaletteOpen}
              items={previewPaletteItems}
              title={t('cmd.title')}
              placeholder={t('cmd.placeholder')}
              emptyText={t('cmd.empty')}
              searchingText={t('cmd.searching')}
              escLabel={t('cmd.esc')}
              navigateLabel={t('cmd.navigate')}
              selectLabel={t('cmd.select')}
            />
          </>
        );

      case 'alert':
        return (
          <div className="w-full max-w-md">
            {alertDismissed ? (
              <div className="flex justify-center">
                <Button
                  size="xs"
                  variant="subtle"
                  shape="pill"
                  onClick={() => setAlertDismissed(false)}
                >
                  {isZh ? '重新显示提示' : 'Restore Alert'}
                </Button>
              </div>
            ) : (
              <Alert
                tone={alertTone}
                variant={alertVariant}
                title={t('patterns.csp.alertTitle')}
                description={t('patterns.csp.alertDesc')}
                onDismiss={() => setAlertDismissed(true)}
                dismissLabel={t('toast.close')}
              />
            )}
          </div>
        );

      case 'skeleton':
        return (
          <div className="ol-bezel-card flex w-full max-w-md flex-col gap-3 rounded-[16px] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-fg-muted">
                {skeletonLoading
                  ? isZh
                    ? '骨架占位中'
                    : 'Skeleton loading'
                  : isZh
                    ? '内容已就绪'
                    : 'Loaded state'}
              </span>
              <Button
                size="xs"
                variant="subtle"
                shape="pill"
                onClick={() => setSkeletonLoading((prev) => !prev)}
              >
                {skeletonLoading
                  ? isZh
                    ? '模拟加载完成'
                    : 'Show Loaded'
                  : isZh
                    ? '切换回骨架'
                    : 'Show Skeleton'}
              </Button>
            </div>
            {skeletonLoading ? (
              <SkeletonRegion label={t('registry.loading')}>
                <div className="flex items-center gap-3 pb-3">
                  <Skeleton variant="circle" />
                  <SkeletonText lines={2} className="flex-1" />
                </div>
                <SkeletonRows rows={2} columns={3} />
              </SkeletonRegion>
            ) : (
              <div className="flex items-center gap-3 py-2">
                <Avatar name="Edge POP" size="md" status="online" />
                <div className="text-xs text-fg">
                  <div className="font-medium">api.edge-cloud.dev</div>
                  <div className="text-fg-muted">24 ms p95 · 99.99% uptime</div>
                </div>
              </div>
            )}
          </div>
        );

      case 'progress':
        return (
          <div className="ol-bezel-card flex w-full max-w-md flex-col gap-4 rounded-[16px] p-4">
            <Progress
              value={progressIndet ? null : progressVal}
              tone={progressTone}
              label={isZh ? '灰度节点同步进度' : 'Canary rollout progress'}
              showValue
            />
            <div className="flex items-center gap-2.5 text-xs text-fg-muted">
              <Spinner size="sm" label={t('registry.loading')} />
              <span>{isZh ? 'Spinner 无障碍状态指示器' : 'Accessible inline Spinner'}</span>
            </div>
          </div>
        );

      case 'card':
        return (
          <Card tone={cardTone} className="w-full max-w-sm">
            <CardHeader>
              <CardTitle>{t('registry.preview.cardTitle')}</CardTitle>
              <CardDescription>{t('registry.preview.cardDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-fg-muted">
              {isZh
                ? '内容层始终保持哑光不透明，保障长时阅读舒适度。'
                : 'Opaque L2 surface with top-lit hardware bevel.'}
            </CardContent>
            <CardFooter className="justify-end">
              <Button size="xs" variant="subtle" shape="pill">
                {t('registry.preview.btnSecondary')}
              </Button>
            </CardFooter>
          </Card>
        );

      case 'data-table':
        return (
          <div className="w-full">
            <DataTable
              rows={PREVIEW_ROWS}
              columns={previewColumns}
              rowKey={(row) => row.id}
              locale={locale}
              empty={t('workbench.table.empty')}
            />
          </div>
        );

      case 'stat-card':
        return (
          <div className="w-full max-w-xs">
            <StatCard
              label={t('registry.preview.edgeUptime')}
              value="99.98%"
              tone="success"
              delta={{ label: '+0.04%', good: true }}
              sparkline={[99.4, 99.6, 99.7, 99.9, 99.95, 99.98]}
              sparklineLabel={t('stat.sparkline')}
            />
          </div>
        );

      case 'heartbeat-bar':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] p-4">
            <HeartbeatBar
              beats={MONITOR_SERVICES[0]?.beats ?? []}
              label={t('registry.preview.heartbeatAria')}
            />
          </div>
        );

      case 'tree':
        return (
          <div className="ol-bezel-card w-full max-w-xs rounded-[16px] p-2">
            <Tree
              nodes={VAULT_TREE}
              selectedId={treeSelected}
              onSelect={(node) => setTreeSelected(node.id)}
              defaultExpandedIds={['prod', 'telemetry-nodes']}
              ariaLabel={t('registry.preview.treeAria')}
            />
          </div>
        );

      case 'chart-bridge':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] p-3">
            <ChartBridge
              labels={['14:15', '14:18', '14:21', '14:24', '14:27']}
              series={previewChartSeries}
              unit="ms"
              ariaLabel={t('registry.preview.chartAria')}
              className="h-44"
            />
          </div>
        );

      case 'empty-state':
        return (
          <div className="w-full max-w-md">
            <EmptyState
              variant={emptyVariant}
              size="sm"
              bordered
              icon={
                emptyVariant === 'cleared' ? (
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                ) : (
                  <Inbox className="size-5" aria-hidden="true" />
                )
              }
              title={
                emptyVariant === 'error'
                  ? isZh
                    ? '无法连接遥测节点'
                    : 'Unable to reach telemetry feed'
                  : emptyVariant === 'cleared'
                    ? isZh
                      ? '所有告警已清空'
                      : 'All advisories cleared'
                    : isZh
                      ? '暂无匹配的监控节点'
                      : 'No monitors match this filter'
              }
              description={
                isZh
                  ? '可清空筛选条件或新建边缘合成拨测任务。'
                  : 'Clear active filters or register a new synthetic edge probe.'
              }
              action={
                <Button size="xs" variant="primary" shape="pill">
                  {t('registry.preview.sampleBtn')}
                </Button>
              }
            />
          </div>
        );

      case 'avatar':
        return (
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Avatar name="Ada Lovelace" size="sm" status="online" />
            <Avatar name="Grace Hopper" size="md" status="busy" />
            <Avatar name="Alan Turing" size="lg" shape="rounded" status="away" />
            <Avatar name="Linus Torvalds" size="lg" status="offline" />
          </div>
        );

      case 'code-block':
        return (
          <div className="flex w-full max-w-md flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-fg-muted">
              <span>
                {isZh ? '行内代码：' : 'Inline: '}
                <InlineCode code="--ol-surface-canvas" />
              </span>
              <Button
                size="xs"
                variant="subtle"
                shape="pill"
                onClick={() => setCodeLineNums((prev) => !prev)}
              >
                {codeLineNums
                  ? isZh
                    ? '隐藏行号'
                    : 'Hide Lines'
                  : isZh
                    ? '显示行号'
                    : 'Show Lines'}
              </Button>
            </div>
            <CodeBlock
              filename="tokens.css"
              showLineNumbers={codeLineNums}
              copyLabel={t('registry.copyCmd')}
              copiedLabel={t('toast.copied')}
              code={`:root {\n  --ol-color-bg: #f6f6f6;\n  --ol-color-surface: #ffffff;\n  --ol-surface-stage: #efefef;\n}`}
            />
          </div>
        );

      case 'description-list':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] p-4">
            <DescriptionList layout={dlLayout} size="sm">
              <DescriptionItem
                term={t('workbench.drawer.endpoint')}
                value="https://api.edge-cloud.dev/v1/health"
                mono
                copyable
                copyLabel={t('registry.copyCmd')}
                copiedLabel={t('toast.copied')}
              />
              <DescriptionItem term={t('workbench.drawer.region')} value="ap-east-1" mono />
              <DescriptionItem term={t('workbench.drawer.uptime')} value="99.99%" mono />
              <DescriptionItem term={t('workbench.drawer.latency')} value="24 ms" mono />
            </DescriptionList>
          </div>
        );

      case 'accordion':
        return (
          <div className="w-full max-w-md">
            <Accordion bordered defaultValue={['csp']}>
              <AccordionItem value="csp">
                <AccordionTrigger>
                  {isZh ? '为什么禁止 JSX 内联样式？' : 'Why are inline styles forbidden?'}
                </AccordionTrigger>
                <AccordionPanel>
                  {isZh
                    ? '严格 CSP 响应头（style-src self）要求零运行时样式注入与零内联样式属性。'
                    : "Strict CSP (style-src 'self') requires zero inline styles and zero runtime style injection."}
                </AccordionPanel>
              </AccordionItem>
              <AccordionItem value="blur">
                <AccordionTrigger>
                  {isZh ? '什么是 9px 高斯模糊测试？' : 'What is the 9px Gaussian Blur Test?'}
                </AccordionTrigger>
                <AccordionPanel>
                  {isZh
                    ? '对截图施加 9px 模糊后，全屏仅保留唯一明确的主操作焦点，中性导航与分段滑块绝不抢戏。'
                    : 'Under a 9px blur, only one unmistakable Primary CTA should stand out while chrome and segmented controls stay calm.'}
                </AccordionPanel>
              </AccordionItem>
            </Accordion>
          </div>
        );

      case 'app-shell':
        return (
          <div className="ol-bezel-card h-60 w-full max-w-lg overflow-hidden rounded-[16px]">
            <RegistryAppShell hosting="embedded" className="h-full">
              <AppShellSidebar
                header={<span className="text-xs font-medium text-fg">OpenLinkOS</span>}
                aria-label={isZh ? '示例侧边栏' : 'Embedded sidebar'}
                className="flex"
              >
                <div className="flex flex-col gap-1 text-xs">
                  <span className="rounded-control bg-fill px-2.5 py-1.5 font-medium text-fg">
                    {t('nav.overview')}
                  </span>
                  <span className="rounded-control px-2.5 py-1.5 text-fg-muted">
                    {t('nav.workbench')}
                  </span>
                  <span className="rounded-control px-2.5 py-1.5 text-fg-muted">
                    {t('nav.registry')}
                  </span>
                </div>
              </AppShellSidebar>
              <AppShellBody>
                <AppShellHeader showMobileMenuButton={false} glass>
                  <span className="text-xs font-medium text-fg">
                    {isZh ? '嵌入式工作区顶栏' : 'Embedded Workspace'}
                  </span>
                </AppShellHeader>
                <div className="flex min-h-0 flex-1">
                  <div className="flex-1 p-3 text-xs text-fg-muted">
                    {isZh
                      ? '可折叠 240px/56px 侧边轨 + 48px 吸顶顶栏 + 详情检查侧栏。'
                      : 'Collapsible 240px/56px rail + 48px sticky header + optional inspector.'}
                  </div>
                  <AppShellInspector
                    title={isZh ? '检查器' : 'Inspector'}
                    className="hidden sm:flex"
                  >
                    <span className="text-xs text-fg-muted">62 items · MIT</span>
                  </AppShellInspector>
                </div>
              </AppShellBody>
            </RegistryAppShell>
          </div>
        );

      case 'use-pointer-light':
        return (
          <div
            data-ol-glass="regular"
            className="ol-glass-regular flex w-full max-w-sm flex-col gap-2 rounded-[16px] p-5"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-fg">
              <Sparkles className="size-4 text-accent-text" aria-hidden="true" />
              <span>{t('registry.preview.pointerTitle')}</span>
            </div>
            <p className="m-0 text-xs leading-relaxed text-fg-muted">
              {t('registry.preview.pointerDesc')}
            </p>
          </div>
        );

      case 'kinetic-slider':
        return (
          <div className="ol-bezel-card w-full max-w-md rounded-[16px] p-5">
            <KineticSlider
              value={sliderVal}
              min={0}
              max={100}
              step={1}
              onChange={setSliderVal}
              label={t('registry.preview.sliderLabel')}
            />
          </div>
        );

      case 'magnetic-dock':
        return (
          <div className="flex justify-center pt-5 pb-2">
            <MagneticDock
              ariaLabel={t('methodology.kinetics.dockAria')}
              activeIndex={dockIndex}
              onSelect={setDockIndex}
              items={previewDockItems}
            />
          </div>
        );

      case 'liquid-glass-lens':
        return (
          <div
            ref={lensStageRef}
            className="ol-optical-backdrop relative flex h-48 w-full max-w-md items-center justify-center rounded-[16px] p-4"
          >
            <span className="pointer-events-none font-mono text-xs uppercase tracking-[0.08em] text-fg-muted select-none">
              Snell SDF · n = 1.52
            </span>
            <LiquidGlassLens
              stageRef={lensStageRef}
              locale={locale}
              idleLabel={t('methodology.material.lensIdle')}
              draggingLabel={t('methodology.material.lensDragging')}
              ariaLabel={t('methodology.material.lensIdle')}
            />
          </div>
        );

      case 'liquid-jewel-orb':
        return (
          <div className="flex flex-col items-center gap-4">
            <LiquidJewelOrb accent={jewelPreview} size="lg" active />
            <div className="flex flex-wrap justify-center gap-1.5">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={jewelPreview === opt.id}
                  data-active={jewelPreview === opt.id ? 'true' : 'false'}
                  onClick={() => {
                    playTactileClick('tick');
                    setJewelPreview(opt.id);
                  }}
                  className="ol-pill-chip inline-flex h-7 items-center justify-center gap-1.5 px-2.5 text-xs font-medium"
                >
                  <LiquidJewelOrb accent={opt.id} size="sm" showPedestal={false} />
                  <span>{t(opt.shortLabelKey)}</span>
                </button>
              ))}
            </div>
            <span className="text-xs text-fg-muted">{t('registry.preview.jewelHint')}</span>
          </div>
        );

      case 'optical-dust-canvas':
        return (
          <div className="ol-obsidian-panel relative flex h-52 w-full max-w-md flex-col items-center justify-center gap-2 rounded-[16px] p-4 text-center">
            <OpticalDustCanvas accent={accent} theme="dark" className="absolute inset-0" />
            <FolderOpen className="relative z-10 size-5 text-white/80" aria-hidden="true" />
            <span className="relative z-10 text-xs font-medium text-white">
              {t('registry.preview.dustLabel')}
            </span>
          </div>
        );

      case 'optical-telemetry-card':
        return (
          <div className="w-full max-w-md">
            <OpticalTelemetryCard
              title={t('methodology.kinetics.telemetryTitle')}
              subtitle={t('methodology.kinetics.telemetrySub')}
              craftMode="liquid"
              statusOk={t('status.up')}
              statusSync={t('methodology.kinetics.statusSync')}
              statusSpec={t('methodology.kinetics.statusSpec')}
            />
          </div>
        );

      default:
        return (
          <Badge tone="neutral" dot>
            {itemName}
          </Badge>
        );
    }
  };

  const showPausePill = PAUSABLE_FX_ITEMS.has(itemName);
  const showReplayPill = itemName === 'image-reveal' || itemName === 'spring-curve';

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Split Studio Row: Left 380px Pure Borderless Matte Stage + Right 380px Floating Inspector */}
      <div className="grid grid-cols-1 gap-3 lg:h-[380px] lg:shrink-0 lg:grid-cols-[minmax(0,1fr)_264px]">
        <div
          data-ol-studio-chamber="true"
          className="ol-stage-matte ol-studio-chamber relative flex min-w-0 flex-col overflow-hidden rounded-[16px]"
        >
          <div className="ol-scroll-stable flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-6">
            {renderStage()}
          </div>

          {showPausePill && (
            <button
              type="button"
              aria-pressed={fxPaused}
              onClick={() => {
                playTactileClick('toggle');
                setFxPaused((prev) => !prev);
              }}
              className="ol-pill-btn absolute bottom-4 left-1/2 z-10 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
            >
              {fxPaused ? (
                <Play className="size-3.5" aria-hidden="true" />
              ) : (
                <Pause className="size-3.5" aria-hidden="true" />
              )}
              <span>{fxPaused ? t('pg.resume') : t('pg.pause')}</span>
            </button>
          )}

          {showReplayPill && (
            <button
              type="button"
              onClick={() => {
                playTactileClick('snap');
                if (itemName === 'image-reveal') {
                  setRevealState('revealing');
                  setRevealKey((k) => k + 1);
                } else {
                  setSpringReplayKey((k) => k + 1);
                }
              }}
              className="ol-pill-btn absolute bottom-4 left-1/2 z-10 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{t('pg.replay')}</span>
            </button>
          )}
        </div>

        {/* Right Floating Pure-Carbon / Ceramic Inspector Panel (ONLY silky pill chips + ScrubSliders) */}
        <div
          data-ol-studio-inspector="true"
          className="ol-inspector-panel ol-studio-inspector flex flex-col overflow-hidden rounded-[16px]"
        >
          <div className="ol-hairline-bottom flex shrink-0 items-center justify-between px-4 py-2.5">
            <span className="text-xs font-medium tracking-[-0.01em] text-fg">
              {t('registry.playgroundControls')}
            </span>
            <span className="font-mono text-[11px] text-fg-subtle">{itemName}</span>
          </div>
          <div className="ol-scroll-stable flex-1 overflow-y-auto p-3.5">
            {renderInspectorControls()}
          </div>
        </div>
      </div>

      {/* Bottom Seamless Borderless Matte Code Block (Fixed 172px height -> 0px vertical jump) */}
      <div className="ol-stage-matte ol-scroll-stable min-h-0 flex-1 overflow-y-auto rounded-[16px] lg:h-[172px] lg:max-h-[172px]">
        <CodeBlock
          filename={`${itemName}.example.tsx`}
          code={usageCode}
          copyLabel={t('registry.copyCmd')}
          copiedLabel={t('toast.copied')}
          className="min-h-full rounded-[16px] shadow-none"
        />
      </div>
    </div>
  );
}
