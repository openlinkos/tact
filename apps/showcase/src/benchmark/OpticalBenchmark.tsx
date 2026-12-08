import './benchmark.css';
import {
  Activity,
  ArrowUpRight,
  Compass,
  Droplets,
  Globe,
  Layers,
  Moon,
  Pause,
  Play,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Sun,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import {
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from '@/lib/router';
import {
  KineticSlider,
  MagneticDock,
  type MagneticDockItem,
  MicroSwitchChip,
  SlidingGlassTabs,
} from './KineticControls';
import { LiquidGlassLens } from './LiquidGlassLens';
import { LiquidJewelOrb } from './LiquidJewelOrb';
import { type OpticalAccentId, OpticalDustCanvas } from './OpticalDustCanvas';
import { OpticalTelemetryCard } from './OpticalTelemetryCard';
import { usePointerLightField } from './usePointerLight';

function spawnOpticalRipple(e: ReactMouseEvent<HTMLElement>) {
  if (
    typeof window === 'undefined' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = e.clientX > 0 ? e.clientX - rect.left : rect.width / 2;
  const y = e.clientY > 0 ? e.clientY - rect.top : rect.height / 2;
  const wave = document.createElement('span');
  wave.className = 'bm-touch-ripple';
  wave.style.left = `${x}px`;
  wave.style.top = `${y}px`;
  el.appendChild(wave);
  window.setTimeout(() => wave.remove(), 560);
}

type BmTheme = 'dark' | 'light';
type BmLocale = 'zh' | 'en';
type BmAccent = OpticalAccentId;
type LightAngle = '135deg' | '180deg' | '225deg';
type CraftMode = 'liquid' | 'spatial' | 'velocity';

interface AccentSpec {
  id: BmAccent;
  nameEn: string;
  nameZh: string;
  hex: string;
  oklch: string;
  moodEn: string;
  moodZh: string;
  rgb: readonly [number, number, number];
  dockGrad: [string, string, string, string];
}

const ACCENTS: readonly AccentSpec[] = [
  {
    id: 'cobalt',
    nameEn: 'Cosmic Cobalt',
    nameZh: '深空钴蓝',
    hex: '#1F74FF',
    oklch: '0.58 0.22 259°',
    moodEn: 'Harmonic flagship blue inspired by high-altitude twilight refraction.',
    moodZh: '源自高空暮色折射的旗舰钴蓝，纯净通透且极具空间理性。',
    rgb: [94, 178, 255],
    dockGrad: ['#5ec2ff', '#1f74ff', '#093496', 'rgba(31, 116, 255, 0.58)'],
  },
  {
    id: 'iris',
    nameEn: 'Twilight Iris',
    nameZh: '暮光鸢尾',
    hex: '#5B63F6',
    oklch: '0.56 0.21 274°',
    moodEn: 'Electric indigo balancing spatial precision with serene creative depth.',
    moodZh: '介于钴蓝与紫罗兰之间的高雅靛光，兼具精准感与创作张力。',
    rgb: [154, 160, 255],
    dockGrad: ['#a5b4fc', '#5b63f6', '#2c2b96', 'rgba(91, 99, 246, 0.58)'],
  },
  {
    id: 'amethyst',
    nameEn: 'Prism Amethyst',
    nameZh: '棱镜紫晶',
    hex: '#8B5CF6',
    oklch: '0.59 0.22 293°',
    moodEn: 'Luminous spectral violet engineered for AI & spatial creative surfaces.',
    moodZh: '面向智能体与空间创作场景的灵动紫晶光谱，暗亮皆润泽。',
    rgb: [196, 152, 255],
    dockGrad: ['#d8b4fe', '#8b5cf6', '#4c1d95', 'rgba(139, 92, 246, 0.58)'],
  },
  {
    id: 'cerulean',
    nameEn: 'Glacier Cerulean',
    nameZh: '冰川天青',
    hex: '#0891B2',
    oklch: '0.60 0.14 214°',
    moodEn: 'Crisp arctic cyan with tranquil water-glass clarity across bright mist.',
    moodZh: '清冽如冰川水镜的天青色，在亮色云雾玻璃下尤为晶莹。',
    rgb: [79, 218, 244],
    dockGrad: ['#67e8f9', '#0891b2', '#064e63', 'rgba(8, 145, 178, 0.58)'],
  },
  {
    id: 'solar',
    nameEn: 'Solar Copper',
    nameZh: '曜金赤铜',
    hex: '#E05A14',
    oklch: '0.61 0.19 42°',
    moodEn: 'Warm kinetic ember offering bold tactile warmth without muddiness.',
    moodZh: '温润而富有动能的曜金暖橙，在深空玻璃边缘折射出高级金属感。',
    rgb: [255, 166, 92],
    dockGrad: ['#fdba74', '#e05a14', '#852904', 'rgba(224, 90, 20, 0.58)'],
  },
  {
    id: 'crimson',
    nameEn: 'Optical Crimson',
    nameZh: '光学绯红',
    hex: '#E11D64',
    oklch: '0.56 0.22 3°',
    moodEn: 'Ruby prism rose tuned for expressive editorial accents and media glass.',
    moodZh: '如红宝石棱镜折射的绯红玫瑰，适合表达力极强的媒体与前沿界面。',
    rgb: [255, 120, 168],
    dockGrad: ['#fda4af', '#e11d64', '#7f0a34', 'rgba(225, 29, 100, 0.58)'],
  },
];

const COPY = {
  zh: {
    eyebrow: 'OpenLinkOS Optical · 顶级光影与物理交互标杆',
    navOptics: '液态折射',
    navGeometry: '同心几何',
    navChromatics: '流体宝石',
    navComponents: '物理组件',
    legacyLink: '对比旧版',
    heroTitle: '光影有形，触手生韵。',
    heroLead:
      '融合 macOS 液态玻璃真实折射、HarmonyOS 空间微尘光照与弹簧物理阻尼，将零瑕疵同心圆几何、流体水晶宝石色域与可拖拽光学透镜凝练为独立开源设计语言。',
    ctaPrimary: '拖拽体验液态折射',
    ctaSecondary: '同心圆数学实证',
    stat1Val: 'L0–L4',
    stat1Label: '五阶物理空间景深',
    stat2Val: 'R − d',
    stat2Label: '零错位同心曲率',
    stat3Val: '60fps',
    stat3Label: '光学微尘 + 折射物理',
    pillLive: '光学微尘与实时折射引擎已激活',
    ccTitle: '空间控制中心',
    ccSub: '橡皮筋阻尼滑块 · 拖至尽头可感受物理过拖回弹',
    tileMesh: '空间极光',
    tileDust: '光学微尘',
    tileRim: '菲涅尔边',
    tileTone: '切换宝石',
    sliderLight: '环境光照强度',
    sliderBlur: '液态玻璃模糊度',
    mediaTag: '空间声场 · L4 倾角厚玻璃',
    mediaTitle: 'Harmonic Field · 04',
    mediaArtist: 'OpenLinkOS Spatial Acoustics',
    act2Eyebrow: 'ACT II · LIVE LIQUID REFRACTION & DIRECTIONAL LIGHTING',
    act2Title: '不仅模糊，更可亲手“拖拽折射光线”',
    act2Lead:
      '直接按住舞台中央的液态玻璃折射镜四处拖动——基于实时 SVG 位移折射与边缘色散，下方的标定网格、彩色光带与文字将呈现真实凸面厚玻璃的弯曲放大质感。',
    angleLeft: '左上主光 135°',
    angleTop: '顶棚漫射 180°',
    angleRight: '右上主光 225°',
    reducedToggle: '减弱透明降级',
    tierWellName: 'L1 · 凹陷光学槽',
    tierWellMeta: '内阴影压痕 · 承托滑块与轨道',
    tierClearName: 'Clear · 晶莹透镜',
    tierClearMeta: '16px 模糊 · 215% 饱和度提亮',
    tierRegName: 'L3 · 常规液态玻璃',
    tierRegMeta: '26px 模糊 · 浮窗与控制中心',
    tierThickName: 'L4 · 空间厚玻璃',
    tierThickMeta: '40px 模糊 · 模态层与重景深',
    act3Eyebrow: 'ACT III · ZERO-DEFECT MATHEMATICAL CONCENTRICITY',
    act3Title: '零错位同心圆角，数学级曲率严丝合缝',
    act3Lead:
      '卡片本体、发光菲涅尔描边与内嵌层严格共享同一曲率圆心 O(R, R)——彻底杜绝圆角重影与黑边外溢。尝试拖动下方物理滑块，直观感受对角线误差归零的秩序美感。',
    modeConcentric: '同心曲率 (R − d)',
    modeNaive: '传统等圆角 (失真对比)',
    caliperToggle: '显示曲率标尺',
    rOuterLabel: '外框圆角 R_outer',
    insetLabel: '光学内边距 d',
    rInnerLabel: '派生内圆角 R_inner',
    pinchLabel: '对角光学误差 Δ_diag',
    formulaNote:
      '严格遵循 Apple ConcentricRectangle 与 HarmonyOS 4px 和谐基准，内嵌玻璃卡片与操作胶囊自动继承父级曲率方程，彻底消除“角部发厚、黑边错位或挤尖”的廉价感。',
    act4Eyebrow: 'ACT IV · MULTI-LAYER LIQUID CRYSTAL CHROMATICS',
    act4Title: '多层通透流体水晶，重塑六大宝石光学色域',
    act4Lead:
      '告别死实的塑料渐变圆球。每颗宝石内嵌双层逆向流动光谱核心、底部二次透射亮月牙与底座焦散光斑——点击即可驱动全页极光、星尘粒子与玻璃边缘同步变色。',
    act5Eyebrow: 'ACT V · KINETIC COMPONENT CRAFT & WAVE DOCK',
    act5Title: '把弹簧阻尼与光学工艺落回高频组件',
    act5Lead:
      '弹性滑行液态胶囊分段器、高光体积按钮、凹槽聚焦搜索栏、流体遥测玻璃卡，以及遵循连续余弦波曲线放大的 macOS 物理悬浮 Dock。',
    btnPrimary: '发布光学构建',
    btnGlass: '玻璃次要操作',
    btnSoft: '柔和染色',
    searchPlaceholder: '搜索组件、材质层级或光学 Token…',
    telTitle: '边缘光学遥测',
    telSub: '实值 CSS 变量驱动平滑曲线与彩色底部辉光',
    statusOk: '运行流畅',
    statusSync: '微尘同步',
    statusSpec: '菲涅尔 L3',
    dockTip: '横向划过图标，感受真实余弦波邻近放大曲线与浮空玻璃提示',
    footerNote:
      'OpenLinkOS Optical Design System · 光学与物理交互标杆切片（支持局部微尘扰动、液态折射镜与鸿蒙全效滑块）',
  },
  en: {
    eyebrow: 'OpenLinkOS Optical · Spatial Optics & Kinetic Craft',
    navOptics: 'Refraction',
    navGeometry: 'Geometry',
    navChromatics: 'Jewels',
    navComponents: 'Controls',
    legacyLink: 'Compare Legacy',
    heroTitle: 'Light you can bend, physics you can feel.',
    heroLead:
      'Uniting macOS live liquid-glass refraction, HarmonyOS atmospheric dust illumination, elastic rubber-band controls, zero-defect concentric geometry, and translucent crystal jewels.',
    ctaPrimary: 'Drag Liquid Lens',
    ctaSecondary: 'Concentricity Proof',
    stat1Val: 'L0–L4',
    stat1Label: 'Physical Depth Tiers',
    stat2Val: 'R − d',
    stat2Label: 'Zero-Defect Curvature',
    stat3Val: '60fps',
    stat3Label: 'Optical Motes & Physics',
    pillLive: 'Optical Dust Field & Live Refraction Active',
    ccTitle: 'Spatial Control Center',
    ccSub: 'Rubber-band kinetic sliders · Pull past ends to feel elastic stretch',
    tileMesh: 'Aurora Field',
    tileDust: 'Optical Motes',
    tileRim: 'Fresnel Rim',
    tileTone: 'Cycle Jewel',
    sliderLight: 'Ambient Illumination',
    sliderBlur: 'Liquid Glass Blur',
    mediaTag: 'Spatial Audio · L4 Tilted Glass',
    mediaTitle: 'Harmonic Field · 04',
    mediaArtist: 'OpenLinkOS Spatial Acoustics',
    act2Eyebrow: 'ACT II · LIVE LIQUID REFRACTION & DIRECTIONAL LIGHTING',
    act2Title: 'Don’t just blur—grab and refract live light.',
    act2Lead:
      'Grab the floating Liquid Glass Lens and glide it across the calibration grid, chromatic prism ribbon, and glass tiers to witness real-time SVG displacement refraction and chromatic rim sheen.',
    angleLeft: 'Top-Left 135°',
    angleTop: 'Overhead 180°',
    angleRight: 'Top-Right 225°',
    reducedToggle: 'Reduced Transparency',
    tierWellName: 'L1 · Recessed Well',
    tierWellMeta: 'Carved optical trough for tracks & fields',
    tierClearName: 'Clear · Crystal Lens',
    tierClearMeta: '16px blur · 215% chroma vibrancy',
    tierRegName: 'L3 · Regular Glass',
    tierRegMeta: '26px blur · Floating tiles & toolbars',
    tierThickName: 'L4 · Thick Spatial Glass',
    tierThickMeta: '40px blur · Modals & heavy elevation',
    act3Eyebrow: 'ACT III · ZERO-DEFECT MATHEMATICAL CONCENTRICITY',
    act3Title: 'Pixel-locked concentric corners, zero rim drift.',
    act3Lead:
      'Card fill, Fresnel gradient rim, and nested panes share the exact curvature center O(R, R)—eliminating corner bleeding or pinching. Drag the kinetic sliders below to verify Δ_diag = 0.00px.',
    modeConcentric: 'Concentric (R − d)',
    modeNaive: 'Naive Fixed (Pinched)',
    caliperToggle: 'Blueprint Calipers',
    rOuterLabel: 'Outer Radius R_outer',
    insetLabel: 'Optical Inset d',
    rInnerLabel: 'Derived Inner R_inner',
    pinchLabel: 'Diagonal Error Δ_diag',
    formulaNote:
      'Grounded in Apple ConcentricRectangle and the HarmonyOS 4px harmonic grid, nested glass panels and controls strictly share curvature centers with zero silhouette mismatch.',
    act4Eyebrow: 'ACT IV · MULTI-LAYER LIQUID CRYSTAL CHROMATICS',
    act4Title: 'Six translucent liquid-crystal jewels.',
    act4Lead:
      'Zero opaque plastic gradients. Each crystal encloses counter-rotating spectral fluid cores, a bottom transmitted caustic crescent, and a focused caustic glow pool on the glass stage below.',
    act5Eyebrow: 'ACT V · KINETIC COMPONENT CRAFT & WAVE DOCK',
    act5Title: 'Spring physics engineered for everyday velocity.',
    act5Lead:
      'Morphing sliding glass pills, luminous specular buttons, carved spotlight search, live telemetry splines, and a true continuous cosine-wave magnification macOS Dock.',
    btnPrimary: 'Deploy Optical Build',
    btnGlass: 'Frosted Action',
    btnSoft: 'Soft Tinted',
    searchPlaceholder: 'Search components, glass tiers, or tokens…',
    telTitle: 'Edge Optical Telemetry',
    telSub: 'Smooth spline curves with colored chromatic underglow',
    statusOk: 'Operational',
    statusSync: 'Motes Synced',
    statusSpec: 'Fresnel L3',
    dockTip: 'Glide pointer across icons to feel continuous cosine-wave neighbor magnification',
    footerNote:
      'OpenLinkOS Optical Design System · Spatial Optics & Kinetic Benchmark (localized air-wake, liquid lens & particle sliders)',
  },
} as const;

export function OpticalBenchmark() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const orbFieldRef = useRef<HTMLDivElement | null>(null);
  const heroStackRef = useRef<HTMLDivElement | null>(null);
  const materialStageRef = useRef<HTMLDivElement | null>(null);
  const accentMenuRef = useRef<HTMLDivElement | null>(null);
  usePointerLightField(rootRef);

  const [theme, setTheme] = useState<BmTheme>(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (root.getAttribute('data-theme') === 'light' || root.classList.contains('light')) {
        return 'light';
      }
    }
    return 'dark';
  });
  const [locale, setLocale] = useState<BmLocale>('zh');
  const [accent, setAccent] = useState<BmAccent>('cobalt');
  const [accentMenuOpen, setAccentMenuOpen] = useState(false);

  // Dismiss navbar accent popover cleanly on outside pointerdown or Escape key
  useEffect(() => {
    if (!accentMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (accentMenuRef.current && !accentMenuRef.current.contains(e.target as Node)) {
        setAccentMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccentMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accentMenuOpen]);

  // Live optical physics state controlled by Hero Control Center
  const [lightIntensity, setLightIntensity] = useState(1.05);
  const [blurScale, setBlurScale] = useState(1.0);
  const [lightAngle, setLightAngle] = useState<LightAngle>('135deg');
  const [reducedTrans, setReducedTrans] = useState(false);

  // Control center interactive toggles
  const [meshOn, setMeshOn] = useState(true);
  const [particlesOn, setParticlesOn] = useState(true);
  const [rimOn, setRimOn] = useState(true);
  const [playing, setPlaying] = useState(true);

  // Act III Concentric Geometry Lab state
  const [rOuter, setROuter] = useState(32);
  const [insetD, setInsetD] = useState(12);
  const [concentricMode, setConcentricMode] = useState<'concentric' | 'naive'>('concentric');
  const [showCalipers, setShowCalipers] = useState(true);

  // Act V Component Gallery interactive state
  const [searchVal, setSearchVal] = useState('');
  const [activeDock, setActiveDock] = useState(0);
  const [spatialToggle, setSpatialToggle] = useState(true);
  const [craftMode, setCraftMode] = useState<CraftMode>('liquid');

  const t = COPY[locale];
  const currentAccent = useMemo(() => ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0], [accent]);

  const rInner = concentricMode === 'concentric' ? Math.max(0, rOuter - insetD) : rOuter;
  const rInnerPill = concentricMode === 'concentric' ? Math.max(6, rInner - 8) : rOuter;
  const diagError =
    concentricMode === 'concentric'
      ? Math.max(0, insetD - rOuter) * (Math.SQRT2 - 1)
      : -insetD * (Math.SQRT2 - 1);

  const cycleAccent = () => {
    const idx = ACCENTS.findIndex((a) => a.id === accent);
    const next = ACCENTS[(idx + 1) % ACCENTS.length];
    if (next) {
      setAccent(next.id);
      setActiveDock((idx + 1) % ACCENTS.length);
    }
  };

  const rootStyle = {
    '--bm-light-intensity': meshOn ? String(lightIntensity) : '0.18',
    '--bm-blur-scale': String(blurScale),
    '--bm-light-angle': lightAngle,
    ...(rimOn
      ? {}
      : {
          '--bm-rim-hi': 'rgba(255,255,255,0.12)',
          '--bm-pointer-rim': 'rgba(255,255,255,0.16)',
        }),
  } as CSSProperties;

  const dockItems: readonly MagneticDockItem[] = useMemo(() => {
    const icons = [Compass, Layers, Sparkles, Droplets, Activity, Sliders];
    const labelsZh = ['深空探索', '空间景深', '棱镜光学', '液态折射', '遥测能量', '绯红控制'];
    const labelsEn = ['Explore', 'Depth', 'Prism', 'Refract', 'Telemetry', 'Controls'];
    return ACCENTS.map((acc, idx) => ({
      id: acc.id,
      icon: icons[idx] ?? Sparkles,
      label: locale === 'zh' ? labelsZh[idx] : labelsEn[idx],
      gradFrom: acc.dockGrad[0],
      gradVia: acc.dockGrad[1],
      gradTo: acc.dockGrad[2],
      glow: acc.dockGrad[3],
    }));
  }, [locale]);

  const angleOptions = useMemo(
    () =>
      [
        { value: '135deg', label: t.angleLeft },
        { value: '180deg', label: t.angleTop },
        { value: '225deg', label: t.angleRight },
      ] as const,
    [t.angleLeft, t.angleTop, t.angleRight],
  );

  const concentricOptions = useMemo(
    () =>
      [
        { value: 'concentric', label: t.modeConcentric, tone: 'accent' as const },
        { value: 'naive', label: t.modeNaive, tone: 'danger' as const },
      ] as const,
    [t.modeConcentric, t.modeNaive],
  );

  const craftModeOptions = useMemo(
    () =>
      [
        { value: 'liquid', label: locale === 'zh' ? '液态玻璃' : 'Liquid Glass' },
        { value: 'spatial', label: locale === 'zh' ? '空间光照' : 'Spatial Light' },
        { value: 'velocity', label: locale === 'zh' ? '极速阻尼' : 'Kinetic Crisp' },
      ] as const,
    [locale],
  );

  return (
    <div
      ref={rootRef}
      data-bm-theme={theme}
      data-bm-accent={accent}
      style={rootStyle}
      className="bm-root font-sans selection:bg-[color-mix(in_srgb,var(--bm-accent)_32%,transparent)]"
    >
      {/* Living Volumetric Aurora / Alpine Mist World Behind All Glass */}
      <div className="bm-atmosphere" aria-hidden="true">
        <div
          ref={orbFieldRef}
          className="bm-orb-field"
          style={{ opacity: meshOn ? Math.min(1, 0.75 * lightIntensity) : 0.14 }}
        >
          <div className="bm-vol-orb bm-vol-orb-1" />
          <div className="bm-vol-orb bm-vol-orb-2" />
          <div className="bm-vol-orb bm-vol-orb-3" />
        </div>
      </div>

      {/* Museum-Grade HiDPI Optical Light Motes & Depth-of-Field Bokeh Particle Layer */}
      <OpticalDustCanvas
        accent={accent}
        theme={theme}
        intensity={lightIntensity}
        enabled={particlesOn}
      />

      <div className="bm-grain" aria-hidden="true" />

      {/* ===================================================================
          FLOATING LIQUID GLASS ISLAND NAVBAR (macOS Tahoe / Dynamic Island)
         =================================================================== */}
      <header className="sticky top-4 z-50 mx-auto max-w-5xl px-4">
        <div
          data-bm-glass
          className="bm-glass-island flex h-13 items-center justify-between gap-3 rounded-full px-3 sm:px-4"
        >
          {/* Left Emblem */}
          <a
            href="#top"
            className="relative z-10 flex shrink-0 items-center gap-2.5 pl-1 whitespace-nowrap"
          >
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-full"
              style={{
                background:
                  'linear-gradient(145deg, color-mix(in srgb, var(--bm-accent-bright) 88%, white 12%), var(--bm-accent-deep))',
                boxShadow:
                  '0 4px 14px -2px color-mix(in srgb, var(--bm-accent) 68%, transparent), inset 0 1px 0 rgba(255,255,255,0.55)',
              }}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden="true">
                <circle
                  cx="12"
                  cy="12"
                  r="7.5"
                  stroke="#fff"
                  strokeWidth="2.1"
                  strokeOpacity="0.92"
                />
                <circle cx="12" cy="12" r="3" fill="#fff" />
              </svg>
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.02em]">OpenLinkOS</span>
            <span className="hidden rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase text-[var(--bm-fg-muted)] lg:inline">
              Optical v4
            </span>
          </a>

          {/* Center Minimal Navigation */}
          <nav
            className="relative z-10 hidden items-center gap-1 md:flex"
            aria-label="Benchmark sections"
          >
            {[
              { href: '#optics', label: t.navOptics },
              { href: '#geometry', label: t.navGeometry },
              { href: '#chromatics', label: t.navChromatics },
              { href: '#components', label: t.navComponents },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium text-[var(--bm-fg-muted)] transition-colors hover:bg-white/10 hover:text-[var(--bm-fg)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Serene 3-Control Cluster */}
          <div className="relative z-10 flex shrink-0 items-center gap-1.5">
            {/* Glowing Liquid Crystal Accent Popover Trigger */}
            <div ref={accentMenuRef} className="relative">
              <button
                type="button"
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse') e.preventDefault();
                }}
                onClick={() => setAccentMenuOpen((v) => !v)}
                className="flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.08] px-2.5 text-xs font-medium text-[var(--bm-fg)] transition-all hover:bg-white/[0.14] cursor-pointer"
                aria-expanded={accentMenuOpen}
                aria-label="Choose optical accent"
              >
                <LiquidJewelOrb accent={currentAccent.id} size="sm" showPedestal={false} />
                <span className="hidden sm:inline">
                  {locale === 'zh' ? currentAccent.nameZh : currentAccent.nameEn}
                </span>
              </button>

              {accentMenuOpen && (
                <div
                  data-bm-glass
                  className="bm-glass-thick absolute right-0 mt-3 w-60 rounded-[22px] p-2.5"
                >
                  <div className="relative z-10 flex flex-col gap-1">
                    {ACCENTS.map((item, idx) => {
                      const active = item.id === accent;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAccent(item.id);
                            setActiveDock(idx);
                            setAccentMenuOpen(false);
                          }}
                          className={`flex items-center justify-between rounded-[13px] px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                            active
                              ? 'bg-white/15 font-semibold text-[var(--bm-fg)] shadow-xs'
                              : 'text-[var(--bm-fg-muted)] hover:bg-white/8 hover:text-[var(--bm-fg)]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <LiquidJewelOrb accent={item.id} size="md" showPedestal={false} />
                            <span>{locale === 'zh' ? item.nameZh : item.nameEn}</span>
                          </span>
                          <span className="font-mono text-[10px] opacity-65">{item.hex}</span>
                        </button>
                      );
                    })}
                    <div className="mt-1 border-t border-white/10 pt-1.5">
                      <Link
                        to="/"
                        className="flex items-center justify-between rounded-[11px] px-2.5 py-1.5 text-[11px] text-[var(--bm-fg-muted)] hover:bg-white/8 hover:text-[var(--bm-fg)]"
                      >
                        <span>{t.legacyLink}</span>
                        <ArrowUpRight className="size-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bilingual Toggle (CSS Grid Overlap => 0px width shift between EN & 中文) */}
            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'zh' ? 'en' : 'zh'))}
              className="flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/12 bg-white/[0.08] px-2.5 text-xs font-medium text-[var(--bm-fg)] transition-all hover:bg-white/[0.14] cursor-pointer"
              aria-label="Toggle language"
            >
              <Globe className="size-3.5 opacity-75" />
              <span className="inline-grid place-items-center">
                <span
                  className={`[grid-area:1/1] ${locale === 'zh' ? '' : 'invisible'}`}
                  aria-hidden={locale !== 'zh'}
                >
                  EN
                </span>
                <span
                  className={`[grid-area:1/1] ${locale === 'en' ? '' : 'invisible'}`}
                  aria-hidden={locale !== 'en'}
                >
                  中文
                </span>
              </span>
            </button>

            {/* Light / Dark Toggle */}
            <button
              type="button"
              onClick={() => setTheme((m) => (m === 'dark' ? 'light' : 'dark'))}
              className="flex size-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.08] text-[var(--bm-fg)] transition-all hover:bg-white/[0.14] cursor-pointer"
              aria-label="Toggle light and dark theme"
            >
              {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="relative z-10 mx-auto flex max-w-6xl flex-col gap-28 px-4 pt-14 pb-28 sm:px-6 lg:px-8"
      >
        {/* =================================================================
            ACT I — SHOWSTOPPING HERO + LIVE 3D-TILT SPATIAL CONTROL SCULPTURE
           ================================================================= */}
        <section className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.02fr_1.08fr] lg:gap-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col items-start gap-6">
            <div
              data-bm-glass
              className="bm-glass-clear inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--bm-fg)]"
            >
              <LiquidJewelOrb accent={currentAccent.id} size="sm" showPedestal={false} />
              <span className="relative z-10">{t.eyebrow}</span>
            </div>

            <h1 className="bm-headline-grad text-balance text-4xl font-semibold tracking-[-0.04em] leading-[1.06] sm:text-5xl xl:text-[3.65rem]">
              {t.heroTitle}
            </h1>

            <p className="max-w-lg text-[15px] leading-[1.75] text-[var(--bm-fg-muted)] sm:text-base">
              {t.heroLead}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#optics"
                className="bm-btn-luminous inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13.5px] font-medium tracking-[-0.01em]"
              >
                <Sparkles className="relative z-10 size-3.5 stroke-[1.9] opacity-90" />
                <span className="relative z-10">{t.ctaPrimary}</span>
              </a>
              <a
                href="#geometry"
                className="bm-btn-glass inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13.5px] font-medium tracking-[-0.01em]"
              >
                <span>{t.ctaSecondary}</span>
                <ArrowUpRight className="size-3.5 opacity-75" />
              </a>
            </div>

            {/* Quiet Whisper Optical Pillars */}
            <div className="mt-4 grid w-full max-w-md grid-cols-3 gap-5 border-t border-white/10 pt-6">
              <div>
                <div className="font-mono text-lg font-semibold tracking-tight text-[var(--bm-fg)]">
                  {t.stat1Val}
                </div>
                <div className="mt-0.5 text-xs text-[var(--bm-fg-subtle)]">{t.stat1Label}</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold tracking-tight text-[var(--bm-fg)]">
                  {t.stat2Val}
                </div>
                <div className="mt-0.5 text-xs text-[var(--bm-fg-subtle)]">{t.stat2Label}</div>
              </div>
              <div>
                <div className="font-mono text-lg font-semibold tracking-tight text-[var(--bm-fg)]">
                  {t.stat3Val}
                </div>
                <div className="mt-0.5 text-xs text-[var(--bm-fg-subtle)]">{t.stat3Label}</div>
              </div>
            </div>
          </div>

          {/* Right Live macOS × HarmonyOS Interactive Spatial Glass Sculpture */}
          <div className="relative flex min-h-[520px] items-center justify-center py-6">
            {/* Sculpted Luminous Geometric Light Field Passing DIRECTLY Behind the Glass */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div
                className="absolute -top-4 right-4 size-72 rounded-full opacity-90 blur-2xl transition-all duration-500"
                style={{
                  background:
                    'radial-gradient(circle at 40% 40%, var(--bm-aurora-a), color-mix(in srgb, var(--bm-aurora-b) 75%, transparent) 55%, transparent 75%)',
                  transform: `scale(${particlesOn ? 1.06 : 0.88})`,
                }}
              />
              <div
                className="absolute bottom-2 left-2 size-64 rounded-full opacity-80 blur-2xl transition-all duration-500"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, var(--bm-aurora-c), color-mix(in srgb, var(--bm-aurora-a) 55%, transparent) 60%, transparent 78%)',
                }}
              />
              {/* Crisp glowing concentric architectural rings behind the glass */}
              <svg
                viewBox="0 0 460 460"
                className="h-[430px] w-[430px] max-w-full opacity-70"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="bm-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--bm-accent-bright)" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="var(--bm-aurora-b)" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="var(--bm-aurora-c)" stopOpacity="0.9" />
                  </linearGradient>
                </defs>
                <circle
                  cx="230"
                  cy="230"
                  r="204"
                  fill="none"
                  stroke="url(#bm-ring-grad)"
                  strokeWidth="2.5"
                  strokeOpacity="0.45"
                />
                <circle
                  cx="230"
                  cy="230"
                  r="158"
                  fill="none"
                  stroke="url(#bm-ring-grad)"
                  strokeWidth="14"
                  strokeOpacity="0.32"
                />
                <circle
                  cx="230"
                  cy="230"
                  r="110"
                  fill="none"
                  stroke="url(#bm-ring-grad)"
                  strokeWidth="26"
                  strokeOpacity="0.28"
                />
                <path
                  d="M 40 310 Q 170 110 420 175"
                  fill="none"
                  stroke="url(#bm-ring-grad)"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeOpacity="0.55"
                />
              </svg>
            </div>

            {/* Layered Floating Spatial Stack (scoped blur variable container during live scrub) */}
            <div
              ref={heroStackRef}
              className="relative z-10 flex w-full max-w-[468px] flex-col gap-4"
            >
              {/* Top Floating Clear-Lens Pill */}
              <div className="flex justify-start pl-2">
                <div
                  data-bm-glass
                  className="bm-glass-clear inline-flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium"
                >
                  <span className="relative z-10 flex size-2">
                    <span
                      className="bm-live-dot inline-flex size-2 rounded-full"
                      style={{
                        backgroundColor: 'var(--bm-accent-bright)',
                        boxShadow: '0 0 8px var(--bm-accent-bright)',
                      }}
                    />
                  </span>
                  <span className="relative z-10 text-[var(--bm-fg)]">{t.pillLive}</span>
                </div>
              </div>

              {/* Main Concentric Control Center Deck (R_outer=28px, inset=12px -> R_inner=16px) */}
              <div data-bm-glass className="bm-glass rounded-[28px] p-3">
                <div className="relative z-10 flex flex-col gap-3">
                  {/* Header */}
                  <div className="flex items-center justify-between px-2 pt-1">
                    <div>
                      <div className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--bm-fg)]">
                        {t.ccTitle}
                      </div>
                      <div className="text-[11px] text-[var(--bm-fg-muted)]">{t.ccSub}</div>
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-[var(--bm-fg-muted)]">
                      28 → 16px
                    </span>
                  </div>

                  {/* 2x2 Concentric Quick Toggle Tiles (exact R_inner = 16px) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      {
                        icon: Wifi,
                        label: t.tileMesh,
                        sub: meshOn ? 'Aurora On' : 'Dimmed',
                        active: meshOn,
                        onClick: () => setMeshOn((v) => !v),
                      },
                      {
                        icon: Radio,
                        label: t.tileDust,
                        sub: particlesOn ? '44 Bokeh Motes' : 'Paused',
                        active: particlesOn,
                        onClick: () => setParticlesOn((v) => !v),
                      },
                      {
                        icon: Sparkles,
                        label: t.tileRim,
                        sub: rimOn ? `Fresnel ${lightAngle}` : 'Soft',
                        active: rimOn,
                        onClick: () => setRimOn((v) => !v),
                      },
                      {
                        icon: Droplets,
                        label: t.tileTone,
                        sub: locale === 'zh' ? currentAccent.nameZh : currentAccent.nameEn,
                        active: true,
                        onClick: cycleAccent,
                      },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <button
                          key={tile.label}
                          type="button"
                          onPointerDown={(e) => {
                            if (e.pointerType === 'mouse') e.preventDefault();
                          }}
                          onClick={(e) => {
                            spawnOpticalRipple(e);
                            tile.onClick();
                          }}
                          className="relative flex items-center gap-3 overflow-hidden rounded-[16px] p-3 text-left transition-all duration-200 cursor-pointer active:scale-[0.97]"
                          style={{
                            backgroundColor: tile.active
                              ? 'color-mix(in srgb, var(--bm-accent) 18%, var(--bm-glass-bg))'
                              : 'var(--bm-glass-well-bg)',
                            boxShadow: tile.active
                              ? 'inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 20px -8px color-mix(in srgb, var(--bm-accent) 45%, transparent)'
                              : 'inset 0 1px 2px rgba(0,0,0,0.2)',
                          }}
                        >
                          <span
                            className="flex size-9 shrink-0 items-center justify-center rounded-full transition-all duration-300"
                            style={{
                              background: tile.active
                                ? 'linear-gradient(180deg, var(--bm-accent-bright), var(--bm-accent))'
                                : 'rgba(255,255,255,0.1)',
                              color: tile.active ? '#ffffff' : 'var(--bm-fg-muted)',
                              boxShadow: tile.active
                                ? '0 6px 16px -3px color-mix(in srgb, var(--bm-accent) 75%, transparent), inset 0 1px 0 rgba(255,255,255,0.55)'
                                : 'none',
                            }}
                          >
                            <Icon className="size-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-[var(--bm-fg)]">
                              {tile.label}
                            </span>
                            <span className="block truncate text-[11px] text-[var(--bm-fg-muted)]">
                              {tile.sub}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 0-Layout GPU HarmonyOS Particle-Wake Sliders (single-node scrub, 0 root recalc) */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="bm-well rounded-[16px] p-3">
                      <KineticSlider
                        label={t.sliderLight}
                        value={lightIntensity}
                        min={0.3}
                        max={1.4}
                        step={0.01}
                        onChange={setLightIntensity}
                        onScrub={(v) => {
                          if (meshOn && orbFieldRef.current) {
                            orbFieldRef.current.style.opacity = Math.min(1, 0.75 * v).toFixed(3);
                          }
                        }}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        icon={<Sun className="size-3.5" />}
                        gradient="linear-gradient(90deg, var(--bm-accent), var(--bm-accent-bright))"
                        glowColor="var(--bm-accent)"
                        particleRgb={currentAccent.rgb}
                        effectsEnabled={particlesOn}
                        detents={4}
                      />
                    </div>
                    <div className="bm-well rounded-[16px] p-3">
                      <KineticSlider
                        label={t.sliderBlur}
                        value={blurScale}
                        min={0.35}
                        max={1.5}
                        step={0.01}
                        onChange={(v) => {
                          heroStackRef.current?.style.removeProperty('--bm-blur-scale');
                          setBlurScale(v);
                        }}
                        onScrub={(v) => {
                          heroStackRef.current?.style.setProperty('--bm-blur-scale', v.toFixed(3));
                        }}
                        formatValue={(v) => `${Math.round(26 * v)}px`}
                        icon={<Droplets className="size-3.5" />}
                        gradient="linear-gradient(90deg, var(--bm-aurora-b), var(--bm-accent-bright))"
                        glowColor="var(--bm-aurora-b)"
                        particleRgb={currentAccent.rgb}
                        effectsEnabled={particlesOn}
                        detents={4}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Floating Spatial Audio Card (L4 Thick Glass) */}
              <div className="flex justify-end pr-1">
                <div
                  data-bm-glass
                  className="bm-glass-thick flex w-full max-w-[384px] items-center justify-between gap-3 rounded-[24px] p-3"
                >
                  <div className="relative z-10 flex min-w-0 items-center gap-3">
                    <div
                      className="flex size-12 shrink-0 items-center justify-center rounded-[14px]"
                      style={{
                        background:
                          'linear-gradient(135deg, var(--bm-aurora-a), var(--bm-aurora-b) 55%, var(--bm-aurora-c))',
                        boxShadow:
                          '0 8px 20px -4px color-mix(in srgb, var(--bm-accent) 62%, transparent), inset 0 1px 0 rgba(255,255,255,0.55)',
                      }}
                    >
                      <div className="flex h-5 items-end gap-[3px]">
                        <span
                          className={`w-[3px] rounded-full bg-white ${playing ? 'bm-eq-bar h-4' : 'h-1.5'}`}
                        />
                        <span
                          className={`w-[3px] rounded-full bg-white ${playing ? 'bm-eq-bar bm-eq-bar-2 h-5' : 'h-2.5'}`}
                        />
                        <span
                          className={`w-[3px] rounded-full bg-white ${playing ? 'bm-eq-bar bm-eq-bar-3 h-3.5' : 'h-2'}`}
                        />
                        <span
                          className={`w-[3px] rounded-full bg-white ${playing ? 'bm-eq-bar bm-eq-bar-4 h-4.5' : 'h-1.5'}`}
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--bm-accent-ink)]">
                        <Volume2 className="size-3" />
                        <span>{t.mediaTag}</span>
                      </div>
                      <div className="truncate text-[13px] font-semibold text-[var(--bm-fg)]">
                        {t.mediaTitle}
                      </div>
                      <div className="truncate text-[11px] text-[var(--bm-fg-muted)]">
                        {t.mediaArtist}
                      </div>
                    </div>
                  </div>

                  {/* Tactile Glass Media Controls */}
                  <div className="relative z-10 flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={cycleAccent}
                      className="flex size-8 items-center justify-center rounded-full text-[var(--bm-fg-muted)] transition-colors hover:bg-white/10 hover:text-[var(--bm-fg)] cursor-pointer"
                      aria-label="Previous"
                    >
                      <SkipBack className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="bm-btn-luminous flex size-9 items-center justify-center rounded-full cursor-pointer"
                      aria-label={playing ? 'Pause' : 'Play'}
                    >
                      {playing ? (
                        <Pause className="size-4" />
                      ) : (
                        <Play className="size-4 translate-x-[1px]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={cycleAccent}
                      className="flex size-8 items-center justify-center rounded-full text-[var(--bm-fg-muted)] transition-colors hover:bg-white/10 hover:text-[var(--bm-fg)] cursor-pointer"
                      aria-label="Next"
                    >
                      <SkipForward className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT II — CINEMATIC MATERIAL OPTICS + DRAGGABLE LIQUID GLASS LENS
           ================================================================= */}
        <section id="optics" className="bm-section-auto flex flex-col gap-7 scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--bm-accent-ink)]">
                {t.act2Eyebrow}
              </span>
              <h2 className="bm-headline-grad text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
                {t.act2Title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--bm-fg-muted)] sm:text-[15px]">
                {t.act2Lead}
              </p>
            </div>

            {/* Elastic Sliding Light Angle Pill & Zero-Shift Reduced Transparency Switch */}
            <div className="flex flex-wrap items-center gap-2.5">
              <SlidingGlassTabs
                options={angleOptions}
                value={lightAngle}
                onChange={setLightAngle}
                ariaLabel="Directional light angle"
              />

              <MicroSwitchChip
                label={t.reducedToggle}
                checked={reducedTrans}
                onChange={setReducedTrans}
              />
            </div>
          </div>

          {/* Full-Bleed Chromatic Prism Stage + Calibration Grid + Draggable Liquid Lens */}
          <div
            ref={materialStageRef}
            className={`bm-stage-prism relative rounded-[32px] border border-white/12 p-6 sm:p-10 ${
              reducedTrans ? 'bm-reduced-transparency' : ''
            }`}
          >
            {/* Precision Optical Calibration Grid so SVG Displacement Distortion Shines */}
            <div
              className="bm-optical-grid pointer-events-none absolute inset-0 opacity-85"
              aria-hidden="true"
            />

            {/* High-Contrast Chromatic Ribbon, Spectrum Lines & Typography Behind All Glass */}
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden select-none"
              aria-hidden="true"
            >
              <div
                className="h-32 w-[125%] -rotate-6 rounded-full opacity-92 blur-lg"
                style={{
                  background:
                    'linear-gradient(90deg, var(--bm-aurora-c), var(--bm-aurora-a) 35%, var(--bm-aurora-b) 72%, var(--bm-accent-deep) 100%)',
                }}
              />
              {/* Crisp hairline spectrum ray for razor-sharp meniscus refraction verification */}
              <div
                className="absolute h-[2px] w-[118%] -rotate-6 opacity-85"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, #67e8f9 25%, #ffffff 50%, #f472b6 75%, transparent 100%)',
                }}
              />
              <span
                className="absolute font-mono text-[56px] font-bold tracking-[0.22em] sm:text-[96px]"
                style={{ color: 'var(--bm-watermark)' }}
              >
                REFRACTION
              </span>
            </div>

            {/* 4 Ascending Z-Depth Glass Planes */}
            <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {/* L1 Well */}
              <div className="bm-well flex min-h-[224px] flex-col justify-between rounded-[22px] p-5 transition-transform duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                    L1
                  </span>
                  <span className="font-mono text-[10px] text-[var(--bm-fg-subtle)]">Z = −1</span>
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-[var(--bm-fg)]">
                    {t.tierWellName}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--bm-fg-muted)]">
                    {t.tierWellMeta}
                  </p>
                </div>
              </div>

              {/* Clear Lens */}
              <div
                data-bm-glass
                className="bm-glass-clear flex min-h-[224px] flex-col justify-between rounded-[22px] p-5 hover:-translate-y-1.5"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full bg-white/16 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                    Clear
                  </span>
                  <span className="font-mono text-[10px] text-[var(--bm-fg-muted)]">blur 16px</span>
                </div>
                <div className="relative z-10">
                  <div className="text-[15px] font-semibold text-[var(--bm-fg)]">
                    {t.tierClearName}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--bm-fg-muted)]">
                    {t.tierClearMeta}
                  </p>
                </div>
              </div>

              {/* L3 Regular Glass */}
              <div
                data-bm-glass
                className="bm-glass flex min-h-[224px] flex-col justify-between rounded-[22px] p-5 hover:-translate-y-2"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full bg-white/16 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                    L3
                  </span>
                  <span className="font-mono text-[10px] text-[var(--bm-fg-muted)]">blur 26px</span>
                </div>
                <div className="relative z-10">
                  <div className="text-[15px] font-semibold text-[var(--bm-fg)]">
                    {t.tierRegName}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--bm-fg-muted)]">
                    {t.tierRegMeta}
                  </p>
                </div>
              </div>

              {/* L4 Thick Modal Glass */}
              <div
                data-bm-glass
                className="bm-glass-thick flex min-h-[224px] flex-col justify-between rounded-[22px] p-5 hover:-translate-y-2.5"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full bg-white/16 px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                    L4
                  </span>
                  <span className="font-mono text-[10px] text-[var(--bm-fg-muted)]">blur 40px</span>
                </div>
                <div className="relative z-10">
                  <div className="text-[15px] font-semibold text-[var(--bm-fg)]">
                    {t.tierThickName}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--bm-fg-muted)]">
                    {t.tierThickMeta}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Real-Time Draggable Liquid Glass Optical Refraction Lens */}
            <LiquidGlassLens stageRef={materialStageRef} locale={locale} disabled={reducedTrans} />
          </div>
        </section>

        {/* =================================================================
            ACT III — ZERO-DEFECT MATHEMATICAL CONCENTRIC GEOMETRY BLUEPRINT
           ================================================================= */}
        <section id="geometry" className="bm-section-auto flex flex-col gap-7 scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-2xl flex-col gap-2">
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--bm-accent-ink)]">
                {t.act3Eyebrow}
              </span>
              <h2 className="bm-headline-grad text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
                {t.act3Title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--bm-fg-muted)] sm:text-[15px]">
                {t.act3Lead}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <SlidingGlassTabs
                options={concentricOptions}
                value={concentricMode}
                onChange={setConcentricMode}
                ariaLabel="Corner geometry mode"
              />

              <MicroSwitchChip
                label={t.caliperToggle}
                checked={showCalipers}
                onChange={setShowCalipers}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left: Live 3-Layer Nested Liquid Glass Concentric Sculpture */}
            <div
              data-bm-glass
              className="bm-glass relative flex min-h-[388px] items-center justify-center rounded-[32px] p-8 sm:p-12"
            >
              {/* Luminous backdrop glow inside geometry frame */}
              <div
                className="pointer-events-none absolute -top-12 -left-12 size-80 rounded-full opacity-50 blur-3xl"
                style={{
                  background:
                    concentricMode === 'concentric'
                      ? 'radial-gradient(circle, var(--bm-aurora-a), transparent 70%)'
                      : 'radial-gradient(circle, #f43f5e, transparent 70%)',
                }}
              />

              {/* Real Nested Glass Concentric Object (100% flush contour with zero corner bleed) */}
              <div className="relative z-10 w-full max-w-[440px]">
                <div
                  data-bm-glass
                  className="bm-glass-thick relative transition-all duration-300"
                  style={{
                    borderRadius: `${rOuter}px`,
                    padding: `${insetD}px`,
                  }}
                >
                  {/* Precision Geometric Caliper Overlay on Top-Left Corner */}
                  {showCalipers && (
                    <svg
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute top-0 left-0 z-20 size-28 overflow-visible"
                      aria-hidden="true"
                    >
                      <line
                        x1="0"
                        y1="0"
                        x2={rOuter * 1.45}
                        y2={rOuter * 1.45}
                        stroke={
                          concentricMode === 'concentric'
                            ? 'var(--bm-accent-ink)'
                            : 'var(--bm-danger-ink)'
                        }
                        strokeWidth="1.25"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={rOuter}
                        cy={rOuter}
                        r="3.5"
                        fill={
                          concentricMode === 'concentric'
                            ? 'var(--bm-accent-ink)'
                            : 'var(--bm-danger-ink)'
                        }
                      />
                      <circle
                        cx={rOuter}
                        cy={rOuter}
                        r="8"
                        fill="none"
                        stroke={
                          concentricMode === 'concentric'
                            ? 'var(--bm-accent-ink)'
                            : 'var(--bm-danger-ink)'
                        }
                        strokeWidth="1.1"
                        strokeOpacity="0.65"
                      />
                      <text
                        x={rOuter + 11}
                        y={rOuter + 4}
                        fill={
                          concentricMode === 'concentric'
                            ? 'var(--bm-accent-ink)'
                            : 'var(--bm-danger-ink)'
                        }
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="var(--ol-font-family-mono)"
                      >
                        O({rOuter},{rOuter})
                      </text>
                    </svg>
                  )}

                  {/* Inner Concentric Glass Layer */}
                  <div
                    className="relative z-10 flex min-h-[216px] flex-col justify-between p-5 transition-all duration-300"
                    style={{
                      borderRadius: `${rInner}px`,
                      backgroundColor:
                        concentricMode === 'concentric'
                          ? 'color-mix(in srgb, var(--bm-accent) 16%, var(--bm-glass-bg))'
                          : 'rgba(244, 63, 94, 0.14)',
                      boxShadow:
                        concentricMode === 'concentric'
                          ? 'inset 0 1px 0 rgba(255,255,255,0.4), 0 0 0 1px color-mix(in srgb, var(--bm-accent-bright) 48%, transparent)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.3), 0 0 0 1.5px rgba(251, 113, 133, 0.72)',
                    }}
                  >
                    <div className="flex items-center justify-between pt-4 pl-10">
                      <span className="font-mono text-xs font-semibold text-[var(--bm-fg)]">
                        R_inner = {rInner}px
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                        style={{
                          backgroundColor:
                            concentricMode === 'concentric'
                              ? 'var(--bm-success-bg)'
                              : 'var(--bm-danger-bg)',
                          color:
                            concentricMode === 'concentric'
                              ? 'var(--bm-success-ink)'
                              : 'var(--bm-danger-ink)',
                        }}
                      >
                        Δ {diagError.toFixed(2)}px
                      </span>
                    </div>

                    {/* 3rd-level Concentric Inner Control Bar */}
                    <div
                      className="bm-well flex items-center justify-between px-4 py-3 transition-all duration-300"
                      style={{ borderRadius: `${rInnerPill}px` }}
                    >
                      <span className="text-xs font-medium text-[var(--bm-fg)]">
                        {locale === 'zh' ? '三层嵌套操作条' : 'Level-3 Nested Action'}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--bm-fg-muted)]">
                        {rOuter} → {rInner} → {rInnerPill}px
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Formula & Kinetic Precision Sliders */}
            <div
              data-bm-glass
              className="bm-glass flex flex-col justify-between gap-6 rounded-[32px] p-6 sm:p-8"
            >
              <div className="relative z-10 flex flex-col gap-5">
                <div className="bm-well rounded-[20px] px-5 py-4 text-center">
                  <div className="font-mono text-lg font-semibold tracking-tight text-[var(--bm-fg)] sm:text-xl">
                    R<sub className="text-xs opacity-75">inner</sub> = max(0, R
                    <sub className="text-xs opacity-75">outer</sub> − d)
                  </div>
                </div>

                {/* Kinetic Rubber-Band Sliders for R_outer & Inset d */}
                <div className="flex flex-col gap-4">
                  <KineticSlider
                    label={t.rOuterLabel}
                    value={rOuter}
                    min={16}
                    max={40}
                    step={2}
                    onChange={setROuter}
                    formatValue={(v) => `${v} px`}
                    gradient="linear-gradient(90deg, var(--bm-accent), var(--bm-accent-bright))"
                    glowColor="var(--bm-accent)"
                    particleRgb={currentAccent.rgb}
                    effectsEnabled={particlesOn}
                    detents={7}
                    variant="precision"
                  />

                  <KineticSlider
                    label={t.insetLabel}
                    value={insetD}
                    min={4}
                    max={24}
                    step={2}
                    onChange={setInsetD}
                    formatValue={(v) => `${v} px`}
                    gradient="linear-gradient(90deg, var(--bm-aurora-b), var(--bm-accent-bright))"
                    glowColor="var(--bm-aurora-b)"
                    particleRgb={currentAccent.rgb}
                    effectsEnabled={particlesOn}
                    detents={6}
                    variant="precision"
                  />
                </div>

                {/* Live Computed Numeric Readouts */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bm-well rounded-[16px] p-3.5">
                    <div className="text-[11px] text-[var(--bm-fg-muted)]">{t.rInnerLabel}</div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--bm-fg)]">
                      {rInner} px
                    </div>
                  </div>
                  <div className="bm-well rounded-[16px] p-3.5">
                    <div className="text-[11px] text-[var(--bm-fg-muted)]">{t.pinchLabel}</div>
                    <div
                      className="mt-1 font-mono text-2xl font-semibold tabular-nums"
                      style={{
                        color:
                          Math.abs(diagError) < 0.01
                            ? 'var(--bm-success-ink)'
                            : 'var(--bm-danger-ink)',
                      }}
                    >
                      {diagError.toFixed(2)} px
                    </div>
                  </div>
                </div>
              </div>

              <p className="relative z-10 text-xs leading-relaxed text-[var(--bm-fg-muted)]">
                {t.formulaNote}
              </p>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT IV — 6 MULTI-LAYER TRANSLUCENT LIQUID CRYSTAL JEWELS
           ================================================================= */}
        <section id="chromatics" className="bm-section-auto flex flex-col gap-7 scroll-mt-28">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--bm-accent-ink)]">
              {t.act4Eyebrow}
            </span>
            <h2 className="bm-headline-grad text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {t.act4Title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--bm-fg-muted)] sm:text-[15px]">
              {t.act4Lead}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {ACCENTS.map((item, idx) => {
              const active = item.id === accent;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-bm-glass
                  aria-pressed={active}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse') e.preventDefault();
                  }}
                  onClick={(e) => {
                    spawnOpticalRipple(e);
                    setAccent(item.id);
                    setActiveDock(idx);
                  }}
                  className={`bm-glass group flex flex-col items-center gap-3 rounded-[26px] px-4 pt-5 pb-5 text-center cursor-pointer ${
                    active ? 'bm-glass-selected -translate-y-1.5' : 'hover:-translate-y-1'
                  }`}
                >
                  <div className="relative z-10">
                    <LiquidJewelOrb accent={item.id} size="lg" active={active} showPedestal />
                  </div>
                  <div className="relative z-10 flex flex-col items-center gap-1">
                    <span className="text-[13px] font-semibold text-[var(--bm-fg)]">
                      {locale === 'zh' ? item.nameZh : item.nameEn}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--bm-fg-muted)]">
                      {item.oklch}
                    </span>
                    <span
                      className="mt-0.5 h-1 w-6 rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: active ? 'var(--bm-accent-bright)' : 'transparent',
                        boxShadow: active ? '0 0 10px var(--bm-accent-bright)' : 'none',
                        opacity: active ? 1 : 0,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curated Gemstone Optical Spec Strip */}
          <div
            data-bm-glass
            className="bm-glass-clear flex flex-wrap items-center justify-between gap-4 rounded-[22px] px-5 py-3.5"
          >
            <div className="relative z-10 flex items-center gap-3">
              <LiquidJewelOrb accent={currentAccent.id} size="md" showPedestal={false} />
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-xs font-semibold text-[var(--bm-fg)]">
                  {locale === 'zh' ? currentAccent.nameZh : currentAccent.nameEn}
                </span>
                <span className="text-xs text-[var(--bm-fg-muted)]">
                  {locale === 'zh' ? currentAccent.moodZh : currentAccent.moodEn}
                </span>
              </div>
            </div>
            <div className="relative z-10 flex items-center gap-2 font-mono text-[11px] text-[var(--bm-fg-muted)]">
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--bm-chip-bg)',
                  border: '1px solid var(--bm-chip-border)',
                }}
              >
                OKLCH {currentAccent.oklch}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  backgroundColor: 'var(--bm-chip-bg)',
                  border: '1px solid var(--bm-chip-border)',
                }}
              >
                {currentAccent.hex}
              </span>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT V — NEXT-GEN COMPONENT CRAFT GALLERY + MAGNETIC WAVE DOCK
           ================================================================= */}
        <section id="components" className="bm-section-auto flex flex-col gap-7 scroll-mt-28">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--bm-accent-ink)]">
              {t.act5Eyebrow}
            </span>
            <h2 className="bm-headline-grad text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {t.act5Title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--bm-fg-muted)] sm:text-[15px]">
              {t.act5Lead}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Tactile Buttons + Elastic Sliding Segmented Control + Carved Spotlight Input */}
            <div
              data-bm-glass
              className="bm-glass flex flex-col justify-between gap-6 rounded-[28px] p-6 sm:p-7"
            >
              <div className="relative z-10 flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SlidingGlassTabs
                    options={craftModeOptions}
                    value={craftMode}
                    onChange={setCraftMode}
                    ariaLabel="Component physics preview mode"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--bm-fg-subtle)]">
                    Spring · 0.22, 1.24
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse') e.preventDefault();
                    }}
                    onClick={spawnOpticalRipple}
                    className="bm-btn-luminous inline-flex h-10 items-center justify-center rounded-full px-5 text-[13.5px] leading-none font-medium cursor-pointer"
                  >
                    <span className="relative z-10">{t.btnPrimary}</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse') e.preventDefault();
                    }}
                    className="bm-btn-glass inline-flex h-10 items-center justify-center rounded-full px-5 text-[13.5px] leading-none font-medium cursor-pointer"
                  >
                    {t.btnGlass}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse') e.preventDefault();
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-full px-4 text-[13.5px] leading-none font-medium transition-all hover:brightness-110 active:scale-[0.97] cursor-pointer"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--bm-accent) 16%, transparent)',
                      color: 'var(--bm-accent-ink)',
                      boxShadow:
                        'inset 0 0 0 1px color-mix(in srgb, var(--bm-accent) 34%, transparent)',
                    }}
                  >
                    {t.btnSoft}
                  </button>
                </div>

                {/* Carved Recessed Optical Spotlight Input (Composite Focus Delegation) */}
                <div className="bm-well bm-search-well flex h-12 items-center gap-3 rounded-[16px] px-4">
                  <Search className="bm-search-icon size-4 shrink-0 text-[var(--bm-fg-muted)] transition-all duration-200" />
                  <input
                    type="search"
                    data-bm-focus-delegated
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full bg-transparent text-sm text-[var(--bm-fg)] placeholder:text-[var(--bm-fg-subtle)]"
                  />
                  {searchVal.length > 0 ? (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (e.pointerType === 'mouse') e.preventDefault();
                      }}
                      onClick={() => setSearchVal('')}
                      aria-label={locale === 'zh' ? '清空搜索' : 'Clear search'}
                      className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/12 text-[var(--bm-fg-muted)] transition-colors hover:bg-white/20 hover:text-[var(--bm-fg)] cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  ) : (
                    <kbd
                      className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--bm-fg)]"
                      style={{
                        backgroundColor: 'var(--bm-chip-bg)',
                        border: '1px solid var(--bm-chip-border)',
                      }}
                    >
                      ⌘K
                    </kbd>
                  )}
                </div>
              </div>

              {/* Liquid Toggle Row */}
              <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5">
                <div>
                  <div className="text-xs font-semibold text-[var(--bm-fg)]">
                    {locale === 'zh' ? '实时菲涅尔与微尘引擎' : 'Live Fresnel & Optical Dust'}
                  </div>
                  <div className="text-[11px] text-[var(--bm-fg-muted)]">
                    {locale === 'zh'
                      ? '弹簧阻尼微交互 · 减弱动态自动静止'
                      : 'Spring tactile feedback · respects reduced-motion'}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={spatialToggle}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse') e.preventDefault();
                  }}
                  onClick={() => {
                    const next = !spatialToggle;
                    setSpatialToggle(next);
                    setParticlesOn(next);
                  }}
                  className="group relative flex h-7 w-12 items-center rounded-full p-1 transition-all duration-300 cursor-pointer"
                  style={{
                    background: spatialToggle
                      ? 'linear-gradient(90deg, var(--bm-accent), var(--bm-accent-bright))'
                      : 'var(--bm-glass-well-bg)',
                    boxShadow: spatialToggle
                      ? '0 4px 16px -2px color-mix(in srgb, var(--bm-accent) 65%, transparent), inset 0 1px 0 rgba(255,255,255,0.4)'
                      : 'inset 0 2px 4px rgba(0,0,0,0.35)',
                  }}
                >
                  <span
                    className={`size-5 rounded-full bg-white shadow-md transition-transform duration-300 group-active:scale-x-115 ${
                      spatialToggle ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Interactive Scrubbable Luminous Telemetry Card */}
            <OpticalTelemetryCard
              title={t.telTitle}
              subtitle={t.telSub}
              craftMode={craftMode}
              statusOk={t.statusOk}
              statusSync={t.statusSync}
              statusSpec={t.statusSpec}
            />
          </div>

          {/* Floating True Cosine-Wave Physics macOS × HarmonyOS Spatial Dock */}
          <div className="flex flex-col items-center gap-3 pt-6">
            <MagneticDock
              items={dockItems}
              activeIndex={activeDock}
              onSelect={(idx) => {
                setActiveDock(idx);
                const targetAccent = ACCENTS[idx];
                if (targetAccent) setAccent(targetAccent.id);
              }}
            />
            <span className="text-xs text-[var(--bm-fg-subtle)]">{t.dockTip}</span>
          </div>
        </section>

        {/* Minimal Colophon */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-8 text-xs text-[var(--bm-fg-subtle)]">
          <span>{t.footerNote}</span>
          <Link to="/" className="inline-flex items-center gap-1 hover:text-[var(--bm-fg)]">
            <span>{t.legacyLink}</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </footer>
      </main>
    </div>
  );
}
