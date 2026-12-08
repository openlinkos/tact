import type { Locale } from '@/lib/i18n';
import { REGISTRY_CATEGORY_MAP, type RegistryCategory } from './showcase-data';

export interface RegistrySpecMeta {
  specDoc: string;
  summaryEn: string;
  summaryZh: string;
  whenToUseEn: string;
  whenToUseZh: string;
  avoidEn: string;
  avoidZh: string;
  guardrailsEn: readonly string[];
  guardrailsZh: readonly string[];
}

const SPECIFIC_SPECS: Record<string, RegistrySpecMeta> = {
  'thinking-orb': {
    specDoc: 'docs/hig/components/thinking-orb.md',
    summaryEn:
      '100% MIT HiDPI Canvas 2D 9-state generative particle, constellation, radar, Lissajous, and orbital physics engine with cursor gravity and aria-live="polite".',
    summaryZh:
      '100% MIT 开源的 HiDPI Canvas 2D 九态物理粒子与轨道状态引擎，支持指针引力交互与 aria-live="polite" 实时无障碍播报。',
    whenToUseEn:
      'Show AI reasoning phases (idle, listening, thinking, planning, searching, tool-calling, streaming, waiting-approval, done) in agent sidebars, composers, or optical chambers.',
    whenToUseZh:
      '在 AI 侧栏、对话输入栏或光学展台内清晰传达 9 种智能体生命周期形态（待命、聆听、思考、规划、检索、调用工具、流式输出、等待审批、完成）。',
    avoidEn:
      'Never use ThinkingOrb as a generic page loader or spin it inside dense tables; use Spinner or Skeleton instead.',
    avoidZh: '不要把 ThinkingOrb 当作普通表格加载圈，常规加载场景请使用 Spinner 或 Skeleton。',
    guardrailsEn: [
      'Samples jewel tokens live via getComputedStyle (zero hardcoded hex colors) and adapts automatically to darkroom vs. pearl chambers.',
      'Hibernates automatically offscreen via IntersectionObserver, on hidden tabs, and degrades to a crisp static render under prefers-reduced-motion.',
      'Pairs aria-hidden="true" Canvas 2D engine with pre-mounted role="status" aria-live="polite" under Strict CSP.',
    ],
    guardrailsZh: [
      '通过 getComputedStyle 实时采样宝石色令牌（零硬编码颜色），并自动适配暗室与霜珠展台极性。',
      '滚出视口（IntersectionObserver）、隐藏标签页时自动休眠，减弱动态偏好下呈现清晰静态帧。',
      'Canvas 物理引擎标记 aria-hidden="true"，配对预挂载的 role="status" aria-live="polite"，零内联样式。',
    ],
  },
  'border-beam': {
    specDoc: 'docs/hig/components/border-beam.md',
    summaryEn:
      'Dual-layer GPU-composited comet-tail optical edge beam supporting rotate/pulse motion families and glow/dither/mono looks.',
    summaryZh:
      '双层 GPU 合成彗尾光学描边流光容器，支持 rotate/pulse 运动家族与 glow/dither/mono 三种光学外观。',
    whenToUseEn:
      'Highlight at most 1–2 simultaneously active AI composers or streaming task cards so users instantly locate live execution.',
    whenToUseZh:
      '同一视口仅用于标注 1–2 个正在执行的 AI 输入栏或流式任务卡片，让用户一眼定位活跃焦点。',
    avoidEn:
      'Never wrap static marketing cards, passive forms, or more than 2 simultaneous containers per viewport.',
    avoidZh: '禁止给静态营销卡片、普通表单或同屏超过 2 个容器同时叠加光束动画。',
    guardrailsEn: [
      'Separates outer bloom and crisp optical core on pure GPU transform/opacity layers (zero layout thrashing).',
      'Supports family="rotate | pulse", look="glow | dither | mono", semantic tones, and automatic offscreen pause.',
      'Strictly inherits host radius tokens (control / container / overlay / frame / full) under Strict CSP.',
    ],
    guardrailsZh: [
      '外层柔光晕与核心高光环双层分离，纯 GPU transform/opacity 合成，零布局重排。',
      '支持 family="rotate | pulse"、look="glow | dither | mono"、多语义色与离屏自动暂停。',
      '严格匹配宿主圆角 Token（control / container / overlay / frame / full），零内联样式。',
    ],
  },
  'liquid-gooey': {
    specDoc: 'docs/hig/components/liquid-gooey.md',
    summaryEn:
      'Strict-CSP SVG feGaussianBlur + feColorMatrix metaball fusion engine with orbit, dock, and split presets plus interactive pointer droplet attraction.',
    summaryZh:
      '严格 CSP 兼容的 SVG 高斯模糊与颜色矩阵元球融合引擎，内置 orbit、dock、split 三套流体预设与指针吸附液滴。',
    whenToUseEn:
      'Create tactile liquid fusion transitions, AI agent merging metaphors, or hero showcase artifacts inside a bounded OpticalChamber.',
    whenToUseZh:
      '在受控 OpticalChamber 展台内表达液态融合过渡、智能体协作汇聚或高辨识度画廊视觉锚点。',
    avoidEn:
      'Never apply SVG metaball filters to readable text blocks or dense interactive controls where edge blur harms legibility.',
    avoidZh: '禁止对正文阅读区或高密度交互控件施加元球滤镜，避免边缘模糊影响清晰度。',
    guardrailsEn: [
      'Uses useId()-isolated SVG <filter> bound via <g filter="url(#...)"> and SVG geometry attributes (zero JSX inline styles).',
      'Supports subtle/normal/viscous viscosity tiers and hibernates cleanly when offscreen or under prefers-reduced-motion.',
      'Derives all droplet gradients from live --ol-color-jewel-* CSS custom properties.',
    ],
    guardrailsZh: [
      '采用 useId() 隔离的 SVG 滤镜并通过纯 SVG 几何属性驱动，零 JSX 内联样式。',
      '提供 subtle / normal / viscous 三档粘滞度，并在离屏及减弱动态下自动休眠。',
      '所有液滴渐变实时派生自 --ol-color-jewel-* 令牌，无缝响应六大宝石主题。',
    ],
  },
  'metal-ring': {
    specDoc: 'docs/hig/components/metal-ring.md',
    summaryEn:
      'HiDPI Canvas 2D anisotropic brushed liquid-metal specular ring with multi-lobe titanium, chrome, obsidian, and gold angular reflections.',
    summaryZh:
      'HiDPI Canvas 2D 各向异性拉丝液态金属环，实时绘制钛金、镀铬、曜黑与鎏金四档多瓣角向高光与微色散边缘。',
    whenToUseEn:
      'Frame flagship status badges, hardware verification seals, interactive emblems, or tactile circular/pill accents in Light pearl or Dark chambers.',
    whenToUseZh:
      '用于包裹旗舰徽标、硬件安全认证印记、圆形/胶囊光学饰环，在浅色霜珠与深色暗室展台下均保持高质感金属反射。',
    avoidEn:
      'Do not apply animated metallic borders to every card or button on a workbench; reserve for focal identity emblems.',
    avoidZh: '不要给工作台上的常规卡片或普通按钮普遍套用金属动态边框，仅保留给核心焦点徽标。',
    guardrailsEn: [
      'Renders concentric brushed micro-grooves, counter-phased 3D chamfers, and smooth pointer-angle specular sweep.',
      'Adapts seamlessly to circle, pill, and rounded shapes across thin/normal/bold ring weights.',
      'Zero inline styles, automatic offscreen hibernation, and static brushed render under prefers-reduced-motion.',
    ],
    guardrailsZh: [
      '实时绘制同心拉丝微纹、反向 3D 倒角与随指针角度追踪的镜面反射扫光。',
      '支持 circle / pill / rounded 三种形态及 thin / normal / bold 三档环宽。',
      '零内联样式，支持离屏自动休眠与减弱动态下的静态拉丝回退帧。',
    ],
  },
  'voice-wave': {
    specDoc: 'docs/hig/components/voice-wave.md',
    summaryEn:
      'HiDPI Canvas 2D multi-harmonic audio-reactive wave and radial voice ring with Web Audio AnalyserNode support and procedural speech-envelope fallback.',
    summaryZh:
      'HiDPI Canvas 2D 多谐波语音交互光波与环形声纹引擎，支持接入 Web Audio AnalyserNode 并内置零依赖语音包络生成器。',
    whenToUseEn:
      'Visualize live voice assistant listening, speaking intensity, or ambient edge glow during multimodal agent sessions.',
    whenToUseZh:
      '在多模态语音智能体聆听、播报或实时音频交互时，以边缘光波或环形声纹传达语音能量与状态。',
    avoidEn:
      'Avoid keeping active speaking waves running while the microphone is muted or no audio session is active.',
    avoidZh: '麦克风静音或无语音会话时请切至 calm 或关闭 active，避免无关持续动效。',
    guardrailsEn: [
      'Supports edge and ring variants plus calm, listening, and speaking intensity tiers with live jewel token sampling.',
      'Optional analyser prop connects directly to Web Audio API without bundling any external audio libraries.',
      'Pauses rAF automatically when active=false, offscreen, hidden tab, or prefers-reduced-motion.',
    ],
    guardrailsZh: [
      '支持 edge（边缘光波）与 ring（环形声纹）两种形态及 calm / listening / speaking 三档能量强度。',
      '可选 analyser 属性直连 Web Audio API，零额外第三方音频依赖。',
      '在 active=false、离屏、隐藏标签页或减弱动态偏好下自动暂停动画循环。',
    ],
  },
  'image-reveal': {
    specDoc: 'docs/hig/components/image-reveal.md',
    summaryEn:
      'HiDPI Canvas 2D progressive multi-resolution pixel-mosaic-to-sharp generative image reveal with crystallization wavefront and replay.',
    summaryZh:
      'HiDPI Canvas 2D 渐进式多分辨率像素马赛克结晶显影组件，内置生成中、显影波前与清晰定格三态及重播触发器。',
    whenToUseEn:
      'Present AI-generated imagery, media synthesis loading states, and gallery artwork reveals with tactile resolution convergence.',
    whenToUseZh: '适用于 AI 图像生成加载、多分辨率视觉显影过渡与画廊艺术预览场景。',
    avoidEn:
      'Do not delay critical operational thumbnails or small avatars with mosaic animations; reserve for generative or featured media.',
    avoidZh: '普通业务缩略图与用户头像无需叠加马赛克显影，仅用于生成式媒体与焦点画廊。',
    guardrailsEn: [
      'Works with custom image URLs or zero-dependency procedural architectural prism artwork under Strict CSP.',
      'Supports generating, revealing, and revealed states with replayKey and accessible Replay control.',
      'Resolves instantly to sharp crisp image under prefers-reduced-motion with zero layout shift.',
    ],
    guardrailsZh: [
      '支持外部图片地址与零依赖程序化棱镜几何艺术基底，严格符合 CSP。',
      '提供 generating / revealing / revealed 三态切换、replayKey 与无障碍重播按钮。',
      '在 prefers-reduced-motion 下直接呈现清晰成图，零布局跳动。',
    ],
  },
  'optical-chamber': {
    specDoc: 'docs/hig/visual/surface.md',
    summaryEn:
      'Concentric double-bezel showcase frame (.ol-chamber) with locked stage heights (sm 240px / md 340px / lg 420px) and Light-mode Frosted Pearl + Graphite harmony.',
    summaryZh:
      '同心双倒角光学展台容器（.ol-chamber），提供锁高舞台档位（sm 240px / md 340px / lg 420px）与浅色霜珠/石墨和谐基底。',
    whenToUseEn:
      'Frame AI physics engines, interactive playgrounds, and optical artifacts with zero vertical jump and zero color bleed into surrounding matte canvases.',
    whenToUseZh:
      '承载 AI 物理引擎、零跳动交互实验室与光学展品，将高能光效收束在双框内腔中，杜绝浅色模式纯黑断崖。',
    avoidEn:
      'Do not use OpticalChamber for ordinary data cards or CRUD forms; use opaque matte Card instead.',
    avoidZh: '不要用 OpticalChamber 包装普通数据卡片或业务表单，常规内容请使用哑光实体 Card。',
    guardrailsEn: [
      'Enforces R_inner = max(0, R_outer − d) concentric corner math and clips bleed via overflow: clip.',
      'Locked heights (sm 240px / md 340px / lg 420px) guarantee 0px vertical jump across prop or item switches.',
      'Four calibrated tones: auto, pearl (Light Frosted Pearl), darkroom (Light Graphite Stage / Dark #070708), and porcelain.',
    ],
    guardrailsZh: [
      '严格执行 R_inner = max(0, R_outer − d) 同心圆角几何并通过 overflow: clip 收束光晕。',
      '内置 sm 240px / md 340px / lg 420px 锁定舞台高度，切换展品或参数保持 0px 垂直位移。',
      '提供 auto、pearl（浅色霜珠）、darkroom（浅色石墨舞台 / 暗室 #070708）与 porcelain 四档基底。',
    ],
  },
  popover: {
    specDoc: 'docs/hig/behavior/placement.md',
    summaryEn:
      'Spatial-anchoring Popover with Containment Affinity defaults, 12px viewport collision padding, 1px directional PopoverArrow, and compact right-aligned PopoverFooter.',
    summaryZh:
      '遵循空间定位第一性原理的气泡浮层组件，内置 12px 碰撞安全边距、自动翻转平移、1px 方向箭头与紧凑右对齐底栏。',
    whenToUseEn:
      'Display anchored contextual explanations, appearance settings, or lightweight single-step controls tethered directly to a trigger.',
    whenToUseZh:
      '用于展示锚定式上下文说明、外观设置面板或轻量单步控件，并与宿主触发器保持清晰因果系留。',
    avoidEn:
      'Never open side="bottom" align="center" on card-bottom left triggers straddling seams onto footers, and never place full-width Primary CTAs inside informational popovers.',
    avoidZh:
      '严禁在卡片底边左侧触发器上默认向下居中展开导致跨缝压碎页脚，且纯说明气泡内严禁放全宽亮蓝主按钮。',
    guardrailsEn: [
      'Containment Affinity: align="start" for left-third triggers, align="end" for right-third triggers, side="top" near card/viewport bottoms.',
      'Renders 1px hairline PopoverArrow (showArrow=true) + [data-popup-open] trigger highlight + collisionPadding={12} flip/shift.',
      'Action Proportionality: informational popovers use PopoverFooter with compact right-aligned secondary/ghost dismiss (height <= 32px).',
    ],
    guardrailsZh: [
      '容器内聚律：左 1/3 触发器用 align="start"，右 1/3 用 align="end"，卡片底区默认 side="top" 向内展开。',
      '默认渲染 1px 方向箭头（PopoverArrow）与触发器 [data-popup-open] 激活态，强制 collisionPadding={12} 自动翻转避让。',
      '动作比例律：说明型气泡仅在 PopoverFooter 右对齐放置紧凑 secondary/ghost 关闭键（高度 ≤ 32px）。',
    ],
  },
  combobox: {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Searchable Base UI Combobox supporting single-select, multi-select removable chips, grouped options, clearable & loading states, and 12px collision avoidance.',
    summaryZh:
      '基于 Base UI 的可检索组合选择框，支持单选、多选可移除标签芯片（Chips）、分组选项、加载态与 12px 碰撞避让。',
    whenToUseEn:
      'Filter and select one or multiple options from medium-to-large lists such as deployment regions, cluster tags, or service owners.',
    whenToUseZh: '适用于边缘部署区域、集群标签、服务负责人等中大型列表的单选或多选检索场景。',
    avoidEn:
      'For 2–4 static options without search, prefer Select or SegmentedControl to keep interaction lighter.',
    avoidZh: '仅含 2–4 个固定选项且无需检索时，请优先使用 Select 或 SegmentedControl。',
    guardrailsEn: [
      'Multi-select renders accessible ComboboxChips with keyboard-friendly ComboboxChipRemove actions.',
      'Groups options automatically via option.group with sticky group headers and autoHighlight=true.',
      'Enforces collisionPadding={12}, flip/shift avoidance, 16px mobile font floor, and Strict CSP.',
    ],
    guardrailsZh: [
      '多选模式内置无障碍标签芯片与一键移除按钮，键盘操作顺滑。',
      '通过 option.group 自动分组渲染并默认开启首项高亮（autoHighlight=true）。',
      '内置 12px 视口安全边距、自动翻转、移动端 16px 防缩放字号与严格 CSP。',
    ],
  },
  field: {
    specDoc: 'docs/hig/behavior/stability.md',
    summaryEn:
      'Accessible FormField, Input, ClearableInput, PasswordInput, and Textarea with reserveMessageSpace for 0px vertical validation shift.',
    summaryZh:
      '无障碍表单字段与输入控件家族（FormField / Input / ClearableInput / PasswordInput / Textarea），支持 reserveMessageSpace 实现校验态零垂直跳动。',
    whenToUseEn:
      'Build sign-in, configuration, and filter forms where inline validation messages must never bounce submit buttons or sibling rows.',
    whenToUseZh:
      '用于构建登录、配置与运维录入表单，开启 reserveMessageSpace 确保报错提示切换时下方按钮纹丝不动。',
    avoidEn:
      'Never conditionally mount unreserved error paragraphs between fields that jump buttons down by 16–24px on blur.',
    avoidZh: '切忌在字段间无预留地动态插入报错段落，导致失焦校验时下方提交按钮剧烈下移。',
    guardrailsEn: [
      'FormField reserveMessageSpace={true} locks a 16px flex feedback slot so empty, help, and error states produce 0px vertical delta.',
      'Writable surfaces stay crisp on --ol-color-input-bg (#ffffff light / recessed #0b0d12 dark) with >= 3:1 border contrast.',
      'Enforces 16px mobile input font floor and delegated composite focus rings under Strict CSP.',
    ],
    guardrailsZh: [
      'FormField 开启 reserveMessageSpace={true} 锁定 16px 弹性提示槽，空态/说明/错误切换垂直位移严格为 0px。',
      '输入面保持清晰可辨的 --ol-color-input-bg（浅色纯白 / 暗色凹陷深井 #0b0d12）与 ≥ 3:1 边框对比度。',
      '锁定移动端 16px 防缩放字号与复合焦点委派，零内联样式。',
    ],
  },
  'segmented-control': {
    specDoc: 'docs/hig/components/segmented-control.md',
    summaryEn:
      'Accessible 2–5 option mutually exclusive mode toggle (role="radiogroup" + role="radio") with neutral elevated GPU thumb in both Light & Dark modes.',
    summaryZh:
      '2–5 项互斥模式切换控件（role="radiogroup" + role="radio"），在亮/暗双极模式下均采用中性抬升滑块，杜绝与主按钮争抢视线。',
    whenToUseEn:
      'Switch mutually exclusive view modes, time ranges (15m/1h/24h), theme polarity, density, or auth methods (Password / Passkey).',
    whenToUseZh:
      '用于互斥视图切换、时间窗口（15m/1h/24h）、明暗主题、密度或登录方式切换（密码/通行密钥）。',
    avoidEn:
      'Never exceed 5 options, never wrap to 2 rows, never use for route navigation (use NavTabs) or tabpanel disclosure (use Tabs).',
    avoidZh: '严禁超过 5 项或换行折成两行；路由跳转请用 NavTabs，内容面板切换请用 Tabs。',
    guardrailsEn: [
      'Active thumb is ALWAYS neutral elevated surface (never glowing blue) so it passes the 9px Blur Test next to Primary CTAs.',
      'GPU-only transform: translate3d() sliding thumb with zero left/top/width/height CSS transitions.',
      'Roving tabindex + RTL-mirrored ArrowLeft/ArrowRight + constant font-weight: 500 (zero layout jitter).',
    ],
    guardrailsZh: [
      '激活态滑块在亮/暗双极下始终采用中性抬升表面（绝不发蓝光），确保 9px 模糊测试下不与主 CTA 冲突。',
      '纯 GPU transform: translate3d() 滑行，零 left/top/width/height 布局过渡。',
      '支持漫游焦点、RTL 方向键镜像与恒定 font-weight: 500（零文字抖动）。',
    ],
  },
  tabs: {
    specDoc: 'docs/hig/components/tabs.md',
    summaryEn:
      'Underline-only in-page tablist and tabpanel disclosure with optional stabilizeHeight CSS Grid 1/1 height lock (0px vertical jump) and inert inactive isolation.',
    summaryZh:
      '基于 @base-ui/react/tabs 的纯下划线页内标签组件，支持 stabilizeHeight CSS Grid 1/1 同格锁高（0px 垂直位移）与非激活面板 inert 隔离。',
    whenToUseEn:
      'Organize sibling in-page panels (e.g., Vault Details / Rotation Policy or Auth modes via TabsStableStack) without bouncing lower actions or footers.',
    whenToUseZh:
      '用于组织同一上下文下的并列面板（如凭据详情/轮换策略，或通过 TabsStableStack 锁定分屏认证模式），切换零跳动。',
    avoidEn:
      'Do not use Tabs for route navigation (use NavTabs) or compact 2–4 option mode switches (use SegmentedControl); switch to fixed-height scroll when maxH/minH > 2.5.',
    avoidZh:
      '不要用于跨路由导航（请用 NavTabs）或紧凑互斥开关（请用 SegmentedControl）；面板高度差超过 2.5 倍时改用定高局部滚动。',
    guardrailsEn: [
      'stabilizeHeight={true} & TabsStableStack lock row height via CSS Grid 1/1 with inert + aria-hidden + visibility: hidden (0px vertical shift).',
      'Base UI Tabs.Indicator sets renderBeforeHydration={false} to preserve Strict CSP.',
      'Constant font-weight: 500 across active/inactive states prevents horizontal tab-row jitter.',
    ],
    guardrailsZh: [
      'stabilizeHeight={true} 与 TabsStableStack 通过 CSS Grid 1/1 同格占位 + inert + aria-hidden 实现严格 0px 垂直跳动。',
      'Base UI Tabs.Indicator 显式关闭 renderBeforeHydration，满足严格 CSP 要求。',
      '激活态与默认态保持恒定 font-weight: 500，横纵双向零抖动。',
    ],
  },
  'nav-tabs': {
    specDoc: 'docs/hig/components/nav-tabs.md',
    summaryEn:
      'Route-level horizontal navigation bar using native <nav><ul><li><a href aria-current="page"> with Priority+ ResizeObserver overflow menu.',
    summaryZh:
      '路由级横向导航条，使用原生 <nav><ul><li><a href aria-current="page"> 与 Priority+ 自适应折叠溢出菜单。',
    whenToUseEn:
      'Top-level or sub-section route navigation where items are real hyperlinks supporting cmd/middle-click, open-in-new-tab, and browser history.',
    whenToUseZh:
      '适用于一级或二级路由导航，保留原生链接语义（支持新标签页打开、复制链接与浏览器前进后退）。',
    avoidEn:
      'Never use role="tablist" for route links and never use NavTabs for in-page tabpanel switching.',
    avoidZh: '路由导航禁止套用 role="tablist"，页内内容切换请改用 Tabs。',
    guardrailsEn: [
      'Uses native <a> landmarks with aria-current="page" (never fake role="tab" buttons).',
      'ResizeObserver Priority+ mode promotes the active route into view and moves overflow links into an accessible Menu.',
      'Tabular-nums count badges and constant font-weight: 500 keep nav bars calm and jitter-free.',
    ],
    guardrailsZh: [
      '采用原生 <a> 与 aria-current="page" 语义，绝不伪造 role="tab"。',
      'ResizeObserver Priority+ 模式自动提升当前激活路由并将溢出项收入可访问菜单。',
      '计数徽标启用 tabular-nums 且恒定字重，切换路由零横向位移。',
    ],
  },
  button: {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Accessible action button built on @base-ui/react/button with WCAG AA solid accent contrast, secondary, soft, outline, ghost, and danger variants.',
    summaryZh:
      '基于 @base-ui/react/button 的无障碍操作按钮，提供 WCAG AA 实心主色、次要、柔和、描边、幽灵与危险变体及加载态。',
    whenToUseEn:
      'Trigger in-page commands, form submissions, and explicit user actions with a strict 1-Primary-CTA focal hierarchy per section.',
    whenToUseZh: '触发页内操作、表单提交与明确指令；同一视口焦点区严格维持单一主按钮层级。',
    avoidEn:
      'Never stack 3+ equal-weight primary buttons side by side; use 1 primary + 1 secondary/ghost to pass the 9px Blur Test.',
    avoidZh: '切忌并排堆叠多个同等权重主按钮；保持 1 主 + 1 次层级以通过 9px 模糊测试。',
    guardrailsEn: [
      'Solid primary meets WCAG 2.2 AA (>= 4.5:1) across all 6 OKLCH jewels in Light & Dark modes.',
      'Asymmetric optical padding (Px/Py ≈ 1.75) and 24px+ touch target floor (WCAG 2.5.8).',
      'Loading state preserves button width to avoid CLS layout shift.',
    ],
    guardrailsZh: [
      '实心主按钮在 6 款 OKLCH 宝石色及亮/暗模式下全部通过 WCAG 2.2 AA（≥ 4.5:1）。',
      '采用光学非对称留白（Px/Py ≈ 1.75）并满足 WCAG 2.5.8 最小触控目标。',
      '加载态锁定宽度，避免状态切换产生 CLS 位移。',
    ],
  },
  'otp-input': {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Segmented 2FA and passkey verification input built on @base-ui/react/otp-field with full-code paste, auto-advance, and Backspace cascade.',
    summaryZh:
      '基于 @base-ui/react/otp-field 的分段双因素验证码输入组件，支持整码粘贴、自动跳转、退格联动与等宽数字。',
    whenToUseEn:
      '6-digit or 8-digit TOTP authenticator codes, hardware key challenges, and email verification steps.',
    whenToUseZh: '适用于 6 位或 8 位 TOTP 动态口令、硬件密钥挑战与邮箱一次性验证码输入。',
    avoidEn: 'Do not use OtpInput for freeform passwords, API keys, or variable-length tokens.',
    avoidZh: '不要用于普通密码、长 API 密钥或不定长字符串输入。',
    guardrailsEn: [
      'Enforces 16px mobile font floor to prevent iOS Safari focus zoom.',
      'Tabular numerals + optional 3-3 visual separator + invalid aria state.',
      'Strict CSP compliant with zero inline styles.',
    ],
    guardrailsZh: [
      '移动端锁定 16px 字号下限，防止 iOS Safari 聚焦缩放。',
      '启用 tabular-nums 等宽数字，支持 3-3 分隔符与错误校验态。',
      '零内联样式，严格 CSP 合规。',
    ],
  },
  alert: {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Inline Alert and Callout feedback surface with info, success, warning, and danger tones plus semantic status/alert live regions.',
    summaryZh:
      '页内 Alert 与 Callout 反馈容器，内置信息、成功、警告、危险 4 语义色与 status/alert 无障碍动态区域角色。',
    whenToUseEn:
      'Communicate persistent contextual notices, form validation summaries, degraded infrastructure advisories, or CSP guarantees.',
    whenToUseZh: '传达持久上下文提示、表单校验摘要、服务降级公告或安全策略声明。',
    avoidEn:
      'Do not use Alert for transient confirmations after clicking a button; use Toast instead.',
    avoidZh: '按钮操作后的短暂即时反馈请使用 Toast，勿滥用持久 Alert。',
    guardrailsEn: [
      'Uses role="alert" for danger/warning interruptions and role="status" for info/success notices.',
      'Always pairs icon + semantic border + text so meaning never relies on color alone.',
      'Opaque matte L2 surface with zero backdrop-filter.',
    ],
    guardrailsZh: [
      'danger/warning 自动使用 role="alert"，info/success 使用 role="status"。',
      '图标、边框与语义文本协同表达，不单靠色彩传递信息。',
      '哑光不透明 L2 表面，零背景模糊污染。',
    ],
  },
  dialog: {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Modal Dialog, destructive AlertDialog (role="alertdialog"), and async-safe useConfirm() hook on L4 Thick Glass.',
    summaryZh:
      '基于 L4 厚玻璃的模态 Dialog、高危确认 AlertDialog（role="alertdialog"）及异步安全 useConfirm() 钩子。',
    whenToUseEn:
      'Interruptive confirmations, destructive guardrails (Archive/Revoke/Restart), and focused short creation forms.',
    whenToUseZh: '用于阻断式高危二次确认（归档/吊销/重启）与聚焦型短表单录入。',
    avoidEn:
      'Avoid stacking dialogs on top of dialogs; use Drawer for deep detail inspection alongside tables.',
    avoidZh: '避免多层弹窗嵌套；列表侧边详查请优先使用 Drawer。',
    guardrailsEn: [
      'Destructive confirmations use AlertDialog (role="alertdialog") with Cancel focused safely and Escape/backdrop lock.',
      'L4 Thick Glass (40px blur) cleanly steps above L3 Chrome and collapses cleanly under prefers-reduced-transparency.',
      'Runs cleanly under <OpenLinkOSCSPProvider disableStyleElements>.',
    ],
    guardrailsZh: [
      '高危确认采用 AlertDialog（role="alertdialog"）并默认隔离误触。',
      'L4 厚玻璃（40px 模糊）清晰高于 L3 导航层，并在降透明模式下回退为高不透明实体表面。',
      '在 <OpenLinkOSCSPProvider disableStyleElements> 下零 <style> 注入运行。',
    ],
  },
  'code-block': {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Strict-CSP monospace code container with filename bar, tabular line numbers, BiDi isolation, and local in-place copy checkmark.',
    summaryZh:
      '严格 CSP 等宽代码展示容器，内置文件名顶栏、等宽行号、BiDi 双向文本隔离与原地对勾复制反馈。',
    whenToUseEn:
      'Display CLI install snippets, JSX playground output, token tables, and audit payloads.',
    whenToUseZh: '用于展示 CLI 安装命令、Playground 实时 JSX 代码、Token 片段与审计载荷。',
    avoidEn:
      'Do not trigger a global toast for every local copy click when in-place checkmark feedback already confirms success.',
    avoidZh: '原地对勾已提供即时反馈时，不必每次复制都堆叠全局 Toast 干扰视线。',
    guardrailsEn: [
      'Uses dir="ltr" unicode-bidi: isolate so code stays readable inside RTL layouts.',
      'Tabular-nums line numbers + Geist Mono font stack with zero external font requests.',
      'Zero inline style attributes; safe under style-src self.',
    ],
    guardrailsZh: [
      '内置 dir="ltr" 与双向文本隔离，在 RTL 布局中仍保持代码方向正确。',
      '采用自托管 Geist Mono 与等宽行号，零外部字体请求。',
      '零内联样式，完全符合 style-src self。',
    ],
  },
  slider: {
    specDoc: 'docs/hig/components/slider.md',
    summaryEn:
      'Hardware-grade 32px filled scrub-bar slider (ScrubSlider) and minimal track slider driven by Strict-CSP SVG geometry with subtle ticks and tabular-nums readout.',
    summaryZh:
      '硬件级 32px 一体填充条滑块（ScrubSlider）与极简轨道滑块，基于严格 CSP SVG 几何属性驱动，内置微刻度线与等宽数字实时读数。',
    whenToUseEn:
      'Tune continuous physics, timing, opacity, gain, or studio inspector parameters where tactile hardware feedback outperforms a thin range input.',
    whenToUseZh:
      '用于调节弹簧物理、动画时长、增益、不透明度或工作室属性检查器中的连续数值参数，提供专业音视频硬件般的跟手阻尼感。',
    avoidEn:
      'Do not use Slider for 2–5 discrete named options (use SegmentedControl or Pill Chips) or exact multi-digit text entry (use NumberField).',
    avoidZh:
      '2–5 项离散命名切换请改用分段控制器或胶囊芯片，需要键盘精确录入数值时请使用 NumberField。',
    guardrailsEn: [
      'Drives SVG <rect> width and grip x directly via DOM attributes (0 JSX inline styles, 0 runtime <style> elements).',
      'Defaults to calm monochrome carbon/ceramic polarity so studio inspectors stay noise-free under the 2% accent law.',
      'Supports pointer capture 1:1 dragging plus full WAI-ARIA Arrow, PageUp/PageDown, Home, and End keyboard controls.',
    ],
    guardrailsZh: [
      '通过 SVG <rect> 几何属性实时驱动填充宽度与抓手坐标（零 JSX 内联样式，零运行时 <style> 注入）。',
      '默认采用克制单色纯碳/纯瓷极性，遵循 2% 强调色克制法则，不抢夺主舞台焦点。',
      '支持指针捕获 1:1 拖拽与完整 WAI-ARIA 方向键、翻页键与首尾键导航。',
    ],
  },
  'spring-curve': {
    specDoc: 'docs/hig/components/spring-curve.md',
    summaryEn:
      'DialKit-inspired Strict-CSP analytical SVG damped harmonic spring trajectory visualizer supporting Time (duration/bounce) and Physics (stiffness/damping/mass) modes.',
    summaryZh:
      '对标 DialKit 的严格 CSP 解析式阻尼弹簧轨迹可视化组件，支持 Time（时长/回弹）与 Physics（刚度/阻尼/质量）双模式实时交互绘图。',
    whenToUseEn:
      'Inspect and tune micro-interaction spring physics, overshoot percentages, and settling durations inside design studios or developer tools.',
    whenToUseZh:
      '用于在设计工作室、动效调参器或开发面板中直观调试弹簧物理曲线、过冲百分比与稳定时间。',
    avoidEn:
      'Avoid mounting live interactive spring plotters inside end-user forms or static marketing banners where motion metrics add cognitive load.',
    avoidZh: '常规业务表单与静态阅读卡片中无需展示物理曲线图，仅用于专业动效调试与参数工作室。',
    guardrailsEn: [
      'Computes exact analytical underdamped, critically damped, and overdamped spring step responses in pure SVG <path> geometry.',
      'Exports evaluateSpring, springDurationBounceToPhysics, and springPhysicsToDurationBounce for synchronized motion previews.',
      'Zero JSX inline styles, monochrome default polarity, and full prefers-contrast / forced-colors SVG stroke adaptation.',
    ],
    guardrailsZh: [
      '采用纯解析阻尼谐振方程实时绘制欠阻尼、临界阻尼与过阻尼阶跃响应路径。',
      '导出 evaluateSpring 及双模式参数互转函数，支持与实时动效预览精准联动。',
      '零内联样式，默认纯单色渲染并原生适配高对比与强制色彩轮廓。',
    ],
  },
  'description-list': {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Container-query responsive key-value DescriptionList & DescriptionItem for operational drawers, inspectors, and metadata grids.',
    summaryZh:
      '基于容器查询的响应式键值详情列表（DescriptionList / DescriptionItem），专为运维抽屉、凭据检查器与元数据面板设计。',
    whenToUseEn:
      'Present structured metadata (endpoints, regions, fingerprints, rotation windows, SLA numbers) with one-click copy support.',
    whenToUseZh:
      '展示结构化运维元数据（探测端点、部署区域、密钥指纹、轮换周期、可用率）并支持单字段原地复制。',
    avoidEn: 'Do not use DescriptionList for multi-row comparable datasets; use DataTable instead.',
    avoidZh: '多记录横向对比请使用 DataTable，而非堆叠多个 DescriptionList。',
    guardrailsEn: [
      'Semantic <dl>/<dt>/<dd> markup with tabular-nums and optional monospace + local copy button.',
      'Adapts gracefully from stacked to horizontal/grid via @container queries.',
      'Maintains >= 4.5:1 AA ink contrast on opaque L2 surfaces.',
    ],
    guardrailsZh: [
      '标准 <dl>/<dt>/<dd> 语义结构，内置 tabular-nums、等宽字体与原地复制。',
      '通过 @container 容器查询在窄抽屉与宽屏间自适应切换布局。',
      '在哑光 L2 表面上稳定保持 ≥ 4.5:1 AA 对比度。',
    ],
  },
};

const CATEGORY_DEFAULT_SPECS: Record<Exclude<RegistryCategory, 'all'>, RegistrySpecMeta> = {
  foundations: {
    specDoc: 'docs/hig/visual/surface.md',
    summaryEn:
      'Core design-system foundation primitive enforcing concrete DTCG tokens, Strict CSP, and semantic visual contracts.',
    summaryZh: '核心设计系统底座原语，强制执行 DTCG 实值 Token、严格 CSP 与基础视觉语义契约。',
    whenToUseEn:
      'Bootstrap application root providers, semantic metadata pills, keyboard hints, and structural hairlines.',
    whenToUseZh: '用于初始化应用根容器、语义状态徽标、快捷键帽与结构化发丝分隔线。',
    avoidEn:
      'Avoid overriding semantic CSS custom properties with raw hex colors or inline style attributes.',
    avoidZh: '切勿使用硬编码十六进制色值或 JSX 内联 style 覆盖语义 CSS 变量。',
    guardrailsEn: [
      'Zero light-dark() and zero runtime <style> injection (Strict CSP style-src self).',
      'Full dual-polarity support across Pure Ceramic (#f6f6f6) and Pure Carbon (#121212).',
      'Respects prefers-contrast: more, prefers-reduced-motion, and forced-colors: active.',
    ],
    guardrailsZh: [
      '零 light-dark()、零运行时 <style> 注入（严格遵循 style-src self）。',
      '完整适配纯瓷浅灰（#f6f6f6）与纯碳暗黑（#121212）零色偏双极主题。',
      '原生响应高对比度、减弱动态与系统强制色彩媒体查询。',
    ],
  },
  forms: {
    specDoc: 'docs/hig/components/inventory.md',
    summaryEn:
      'Accessible form control built on Base UI primitives with WCAG 2.2 AA contrast, clear focus rings, and zero-shift validation.',
    summaryZh:
      '基于 Base UI 原语构建的无障碍表单控件，满足 WCAG 2.2 AA 对比度、清晰焦点环与零位移校验。',
    whenToUseEn:
      'Collect structured operator input, filters, configuration flags, and verified credentials.',
    whenToUseZh: '适用于结构化运维录入、筛选条件、配置开关与认证凭据表单。',
    avoidEn:
      'Never wrap opaque form fields in translucent Liquid Glass; keep writable inputs crisp on --ol-color-input-bg.',
    avoidZh:
      '可编辑表单输入框禁止叠放液态玻璃模糊，请始终保持清晰的 --ol-color-input-bg 实体基底。',
    guardrailsEn: [
      'WCAG 2.5.8 touch target floor (>= 24px desktop, 44px coarse pointer hit expansion where needed).',
      '16px mobile input floor prevents Safari auto-zoom; clean keyboard focus-visible rings.',
      'Semantic aria-invalid, aria-describedby, and Strict CSP compliance.',
    ],
    guardrailsZh: [
      '满足 WCAG 2.5.8 最小触控尺寸规范，触控设备自动扩展命中区。',
      '移动端输入框字号不低于 16px，避免 Safari 自动缩放；焦点环清晰可见。',
      '完备的 aria-invalid / aria-describedby 关联与严格 CSP 合规。',
    ],
  },
  navigation: {
    specDoc: 'docs/hig/components/tabs.md',
    summaryEn:
      'Wayfinding and mode-switching control following the strict 3-way split: NavTabs (routes), Tabs (panels), SegmentedControl (modes).',
    summaryZh:
      '严格遵循三分法语义边界的导航与模式切换控件：NavTabs（路由）、Tabs（页内面板）、SegmentedControl（互斥模式）。',
    whenToUseEn:
      'Guide users across application routes, sibling detail panels, hierarchical breadcrumbs, and paginated collections.',
    whenToUseZh: '用于路由切换、同级详情面板、层级面包屑与分页集合浏览。',
    avoidEn:
      'Never blur route hyperlinks with in-page tablists or style active navigation pills with glowing blue shadows.',
    avoidZh: '禁止混淆路由链接与页内标签语义，也不要给导航项添加发光蓝底阴影。',
    guardrailsEn: [
      'Constant font-weight: 500 across states guarantees zero horizontal CLS jitter.',
      'Full keyboard navigation (roving tabindex / arrow keys) with RTL directional mirroring.',
      'Neutral elevated/underline active chrome preserves 9px Blur Test hierarchy.',
    ],
    guardrailsZh: [
      '默认态与激活态保持恒定 font-weight: 500，彻底消除横向文字抖动。',
      '完整键盘导航支持，并在 RTL 环境下自动镜像方向键与箭头。',
      '中性激活视觉不与主操作按钮争抢 9px 模糊测试焦点。',
    ],
  },
  overlays: {
    specDoc: 'docs/hig/visual/material.md',
    summaryEn:
      'Strict-CSP Base UI portal overlay or feedback surface elevating transiently above opaque L2 content.',
    summaryZh: '严格 CSP 兼容的 Base UI 浮层或反馈组件，瞬态浮于哑光 L2 内容层之上。',
    whenToUseEn:
      'Present anchored popovers, action menus, contextual tooltips, command palettes, slide-over drawers, and async progress.',
    whenToUseZh: '用于锚定气泡、操作菜单、上下文提示、命令面板、侧滑抽屉与异步进度反馈。',
    avoidEn:
      'Never stack translucent glass overlays arbitrarily; collapse to opaque surfaces under prefers-reduced-transparency.',
    avoidZh: '禁止多层半透明玻璃随意叠放；在降透明偏好下必须自动退化为不透明实体层。',
    guardrailsEn: [
      'Runs under <OpenLinkOSCSPProvider disableStyleElements> with zero runtime <style> elements.',
      'Proper WAI-ARIA roles, focus return on dismiss, and Escape key dismissal.',
      'L3 Regular Glass for popovers/menus; L4 Thick Glass for modals & command palettes.',
    ],
    guardrailsZh: [
      '运行于 <OpenLinkOSCSPProvider disableStyleElements>，零运行时 <style> 注入。',
      '完整的 WAI-ARIA 角色、关闭焦点归还与 Escape 键退出契约。',
      '气泡与菜单采用 L3 常规玻璃，模态对话框与命令面板升级为 L4 厚玻璃。',
    ],
  },
  data: {
    specDoc: 'docs/hig/visual/surface.md',
    summaryEn:
      'Opaque matte L2 content surface or structural layout container engineered for high signal-to-noise data reading.',
    summaryZh: '面向高信噪比信息阅读打造的哑光实体 L2 内容表面或应用级布局框架。',
    whenToUseEn:
      'Display sortable tables, telemetry charts, KPI metrics, hierarchical trees, structured metadata, and application shells.',
    whenToUseZh: '用于展示可排序数据表、遥测图表、KPI 指标卡、层级目录树、结构化详情与工作区壳层。',
    avoidEn:
      'Never add backdrop-filter glass blur to content cards, data tables, or reading panels.',
    avoidZh: '严禁给内容卡片、数据表格或正文阅读面板添加 backdrop-filter 玻璃模糊。',
    guardrailsEn: [
      'Strictly opaque L2 hardware bezel surface (#ffffff light / #181818 dark) for crisp readability.',
      'Tabular numerals (font-variant-numeric: tabular-nums) across metrics, timestamps, and columns.',
      'Container-query and mobile-responsive layouts with zero horizontal overflow.',
    ],
    guardrailsZh: [
      '严格哑光实体 L2 硬件倒角表面（浅色 #ffffff / 深色 #181818），保障长时阅读舒适度。',
      '指标、时间戳与数值列统一启用 tabular-nums 等宽数字对齐。',
      '容器查询与移动端卡片化自适应，零横向溢出。',
    ],
  },
  optical: {
    specDoc: 'docs/hig/compositions/showcase-gallery.md',
    summaryEn:
      'GPU-composited AI-native or kinetic optical primitive built for 120Hz zero-lag feedback inside scoped .ol-chamber frames.',
    summaryZh:
      '面向 120Hz 零延迟操控体验的 GPU 合成 AI 原生或光学动效原语，严格收束于 .ol-chamber 展台内呈现。',
    whenToUseEn:
      'Deliver tactile 1:1 direct manipulation, refraction lenses, telemetry scrubbers, and AI status indicators in scoped stages.',
    whenToUseZh: '用于在受控展台内提供 1:1 跟手操控、斯涅尔折射镜、遥测曲线擦洗与 AI 状态反馈。',
    avoidEn:
      'Never spread full-screen ambient glow or continuous rAF loops over calm reading surfaces; scope inside .ol-chamber.',
    avoidZh: '切忌将发光特效或持续 rAF 循环铺满全屏阅读界面，请严格收束在 .ol-chamber 展台内。',
    guardrailsEn: [
      'Compositor-only GPU transforms with rAF hibernation when idle, offscreen, or under prefers-reduced-motion.',
      'Zero React useState churn during high-frequency pointer gestures (Axiom 9).',
      'Strict CSP compliant with zero JSX inline style={{}} attributes.',
    ],
    guardrailsZh: [
      '纯 GPU 合成层变换，在空闲、离屏及减弱动态偏好下自动休眠 rAF 循环。',
      '高频拖拽/擦洗过程零 React useState 重渲染（公理九）。',
      '严格 CSP 合规，零 JSX 内联 style={{}} 属性。',
    ],
  },
};

export function getRegistrySpecMeta(itemName: string): RegistrySpecMeta {
  const specific = SPECIFIC_SPECS[itemName];
  if (specific) return specific;
  const category = REGISTRY_CATEGORY_MAP[itemName] ?? 'foundations';
  return CATEGORY_DEFAULT_SPECS[category];
}

export function buildAgentPrompt(params: {
  name: string;
  title: string;
  description: string;
  installCmd: string;
  usageCode: string;
  locale: Locale;
}): string {
  const spec = getRegistrySpecMeta(params.name);
  const isZh = params.locale === 'zh-CN';
  const guardrails = isZh ? spec.guardrailsZh : spec.guardrailsEn;

  if (isZh) {
    return [
      `# 使用 Tact 组件：${params.title} (${params.name})`,
      '',
      `> ${params.description}`,
      '',
      '## 1. 安装命令 (shadcn Registry)',
      '```bash',
      params.installCmd,
      '```',
      '',
      '## 2. 推荐用法 (实时 Playground 配置)',
      '```tsx',
      params.usageCode.trim(),
      '```',
      '',
      `## 3. HIG 架构约束与规范 (${spec.specDoc} · DESIGN.md)`,
      `- **适用场景**: ${spec.whenToUseZh}`,
      `- **避免反模式**: ${spec.avoidZh}`,
      ...guardrails.map((g) => `- ${g}`),
      '- **严格 CSP 与 Token 护栏**: 零 JSX `style={{}}`、零 `light-dark()`、零硬编码颜色；仅使用 `@openlinkos/tact-tokens` 语义变量。',
    ].join('\n');
  }

  return [
    `# Implement Tact component: ${params.title} (${params.name})`,
    '',
    `> ${params.description}`,
    '',
    '## 1. Install via shadcn Registry',
    '```bash',
    params.installCmd,
    '```',
    '',
    '## 2. Usage (synced from live Playground)',
    '```tsx',
    params.usageCode.trim(),
    '```',
    '',
    `## 3. HIG Guardrails & Reference (${spec.specDoc} · DESIGN.md)`,
    `- **When to use**: ${spec.whenToUseEn}`,
    `- **Avoid**: ${spec.avoidEn}`,
    ...guardrails.map((g) => `- ${g}`),
    '- **Strict CSP & Token Contract**: Zero JSX `style={{}}`, zero `light-dark()`, zero raw hex colors; use `@openlinkos/tact-tokens` semantic variables only.',
  ].join('\n');
}
