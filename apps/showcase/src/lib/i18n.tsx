import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type Locale = 'en' | 'zh-CN';

const LANG_STORAGE_KEY = 'ol.showcase.lang';

const EN_MESSAGES = {
  'app.name': 'Tact',
  'app.tagline': 'Pure-Carbon Hardware & Agentic Optical Design System',
  'app.skip': 'Skip to main content',
  'app.footer.note':
    'Tact · 100% MIT Open-Source · 62 Components · 294 DTCG Tokens · 47 Atomic HIG Specs · Strict CSP.',
  'app.footer.freeService':
    'Self-hosted Geist · Pure Carbon & Pure Ceramic · Zero runtime style injection.',

  'nav.primary': 'Primary navigation',
  'nav.menu': 'Open navigation menu',
  'nav.menuTitle': 'Navigation',
  'nav.overview': 'Overview',
  'nav.methodology': 'Methodology',
  'nav.workbench': 'Workbench',
  'nav.patterns': 'Patterns',
  'nav.registry': 'Registry',
  'nav.benchmark': '120Hz Benchmark',
  'nav.mitBadge': '62 MIT',

  'dock.aria': 'Quick utility dock',
  'dock.sound': 'Sound',
  'dock.soundOn': 'Sound On',
  'dock.soundOff': 'Sound Off',
  'dock.themeToggle': 'Toggle light and dark theme',
  'dock.langToggle': 'Switch language',
  'dock.accentCycle': 'Cycle UI jewel accent',
  'dock.search': 'Search',

  'cmd.trigger': 'Search / Command Palette (⌘K)',
  'cmd.short': 'Search',
  'cmd.title': 'Command Palette',
  'cmd.placeholder': 'Jump to a page, 62-item registry, physics FX, spring curve, or action...',
  'cmd.empty': 'No matching commands.',
  'cmd.searching': 'Searching...',
  'cmd.esc': 'ESC',
  'cmd.navigate': 'Navigate',
  'cmd.select': 'Select',
  'cmd.group.routes': 'Pages',
  'cmd.group.actions': 'Quick Actions',
  'cmd.route.overview.desc':
    'Pure-carbon floating specimens, playable physics gallery & live token telemetry',
  'cmd.route.methodology.desc':
    '47 Atomic HIG specs, 5-layer bezels, Placement & Stability laws & 5 interactive labs',
  'cmd.route.workbench.desc':
    'Opaque pure-carbon telemetry console, CTM scrubber, zero-jump table & triage drawer',
  'cmd.route.patterns.desc':
    'Zero-jump split-screen auth, stabilized 3-column vault & smart-placement Strict CSP overlays',
  'cmd.route.registry.desc':
    'Borderless Split Studio for all 62 /r/*.json components, ScrubSlider, SpringCurve & Copy prompt',
  'cmd.route.benchmark.desc': '120Hz Gold Reference Slice (32 automated Metal & zero-lag gates)',
  'cmd.action.cobaltAccent': 'Switch Jewel to Surgical Cobalt',
  'cmd.action.cobaltAccent.desc':
    'Apply surgical cobalt (#006bfc) over Pure Carbon & Pure Ceramic substrates',
  'cmd.action.toggleTheme': 'Toggle Light / Dark Mode',
  'cmd.action.toggleLang': 'Switch Language (EN / 简体中文)',
  'cmd.action.toggleDensity': 'Toggle Density (Compact / Comfortable)',

  'controls.appearance': 'Appearance',
  'controls.appearanceDesc': 'Dual-polarity theme, 6 OKLCH jewels, density & language.',
  'controls.language': 'Language',
  'controls.theme': 'Theme',
  'controls.accent': 'UI Accent',
  'controls.density': 'Density',

  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',
  'density.compact': 'Compact',
  'density.comfortable': 'Comfortable',

  'status.up': 'Operational',
  'status.degraded': 'Degraded',
  'status.down': 'Down',
  'status.maintenance': 'Maintenance',
  'status.pending': 'Pending',
  'status.paused': 'Paused',
  'status.unknown': 'Unknown',

  'layer.surface': 'Surface',
  'layer.ink': 'Ink',
  'layer.border': 'Border',
  'layer.material': 'Material',
  'layer.geometry': 'Geometry',
  'layer.accent': 'Accent',
  'layer.status': 'Status',

  'accent.cobalt': 'Cosmic Cobalt',
  'accent.iris': 'Twilight Iris',
  'accent.amethyst': 'Prism Amethyst',
  'accent.cerulean': 'Glacier Cerulean',
  'accent.solar': 'Solar Copper',
  'accent.crimson': 'Optical Crimson',

  'accent.short.cobalt': 'Cobalt',
  'accent.short.iris': 'Iris',
  'accent.short.amethyst': 'Amethyst',
  'accent.short.cerulean': 'Cerulean',
  'accent.short.solar': 'Solar',
  'accent.short.crimson': 'Crimson',

  'accent.desc.cobalt': 'Surgical cobalt default · OKLCH L=0.562 C=0.219 H=258.5° (AA #006bfc)',
  'accent.desc.iris': 'Deep periwinkle violet jewel · OKLCH L=0.560 C=0.210 H=274° (AA #4656de)',
  'accent.desc.amethyst':
    'High-clarity spectral purple · OKLCH L=0.590 C=0.220 H=293° (AA #7143d4)',
  'accent.desc.cerulean':
    'Cool glacial cyan-blue jewel · OKLCH L=0.600 C=0.140 H=214° (AA #007a9f)',
  'accent.desc.solar': 'Warm high-contrast copper · OKLCH L=0.610 C=0.190 H=42° (AA #b84400)',
  'accent.desc.crimson': 'Crisp optical crimson jewel · OKLCH L=0.560 C=0.220 H=3° (AA #c31851)',

  'toast.close': 'Dismiss notification',
  'toast.viewport': 'Notifications',
  'toast.copied': 'Copied to clipboard',
  'toast.copyFailed': 'Clipboard unavailable — please copy manually',
  'dialog.close': 'Close dialog',
  'drawer.close': 'Close drawer',
  'stat.sparkline': 'Trend sparkline',

  // Overview page (/)
  'overview.eyebrow': 'v5 · 62 Open Components · 100% MIT',
  'overview.h1Line1': 'Calm hardware craft.',
  'overview.h1Line2': 'Next-gen agent UI.',
  'overview.h1': 'Calm hardware craft. Next-gen agent UI.',
  'overview.lead': 'Strict-CSP React components and real physics optics, ready for your agents.',
  'overview.cta.browse': 'Browse 62',
  'overview.cta.studio': 'Open Studio',
  'overview.cta.registry': 'Explore 62 Components',
  'overview.cta.workbench': 'Open Workbench',
  'overview.cta.methodology': 'Read 47 Atomic HIG Specs',
  'overview.cta.benchmark': '120Hz Benchmark',
  'overview.badge.strictCsp': 'Strict CSP · 0 inline styles',
  'overview.badge.concrete': '0 light-dark() · Concrete RGB/Hex',

  'overview.hero.tile.orb': 'Thinking Orb',
  'overview.hero.tile.orbSub': '9-state 3D dot-matrix sphere',
  'overview.hero.tile.metal': 'Metal Ring',
  'overview.hero.tile.metalSub': 'Hair-thin brushed titanium',
  'overview.hero.tile.gooey': 'Liquid Gooey',
  'overview.hero.tile.gooeySub': 'Monochrome SVG metaballs',
  'overview.hero.tile.beam': 'Border Beam',
  'overview.hero.tile.beamSub': '1px optical silver comet',
  'overview.hero.tile.reveal': 'Image Reveal',
  'overview.hero.tile.revealSub': 'Monochrome pixel matrix',

  'overview.gallery.eyebrow': 'Interactive Specimen Gallery',
  'overview.gallery.leadStrong': 'Library',
  'overview.gallery.leadMuted': 'includes 62 crafted primitives, ready to drop into your agents.',
  'overview.gallery.title': 'Interactive pure-carbon specimens.',
  'overview.gallery.subtitle':
    'Trigger each physics engine and tactile primitive in place, or open its borderless Studio.',
  'overview.bento.filterLabel': 'Filter showcase gallery',
  'overview.bento.filterAll': 'All',
  'overview.bento.filterFx': 'Physics FX',
  'overview.bento.filterMotion': 'Hardware & Motion',
  'overview.bento.filterCore': 'UI Primitives',
  'overview.bento.browseAll': 'Browse all',
  'overview.bento.openStudio': 'Open in Studio',
  'overview.bento.triggerAnimate': 'Animate',
  'overview.bento.triggerState': 'Next State',
  'overview.bento.triggerFinish': 'Finish',
  'overview.bento.triggerReplay': 'Replay',
  'overview.bento.orbDesc': 'Pure-white 3D Fibonacci dot sphere with 9 agent states.',
  'overview.bento.beamDesc': 'Delicate 1px pearl comet gliding around matte carbon cards.',
  'overview.bento.gooeyDesc': 'Sculptural obsidian-silver SVG metaballs with pointer pull.',
  'overview.bento.metalDesc': 'Hair-thin brushed titanium, chrome, obsidian and gold ring.',
  'overview.bento.voiceDesc': 'Achromatic acoustic waveform and polar radial audio ring.',
  'overview.bento.revealDesc': 'High-contrast monochrome pixel-matrix crystallization.',
  'overview.bento.springTitle': 'Spring & Scrub',
  'overview.bento.springDesc': 'Live damped spring SVG plotter paired with filled scrub bar.',
  'overview.bento.tabsTitle': 'Tabs · Zero-Jump',
  'overview.bento.tabsDesc': 'CSS Grid 1/1 height lock keeps panel switching at 0px shift.',
  'overview.bento.popoverTitle': 'Popover · Top-Start',
  'overview.bento.popoverDesc': 'Containment-affinity anchoring with 1px arrow and quiet dismiss.',
  'overview.bento.comboboxTitle': 'Combobox · Multi-Select',
  'overview.bento.comboboxDesc':
    'Grouped searchable options with removable chips and collision guard.',

  'overview.chamber.orbTitle': 'ThinkingOrb · 9-State Agentic Chamber',
  'overview.chamber.orbBadge': 'Canvas 2D',
  'overview.chamber.orbFooter':
    'Auto-hibernates offscreen & in hidden tabs. 100% MIT, zero paywall.',
  'overview.chamber.beamTitle': 'BorderBeam · Active AI Composer',
  'overview.chamber.beamBadge': 'GPU Comet',
  'overview.chamber.beamPromptPlaceholder':
    'Ask OpenLinkOS agent to audit contrast, placement, or Strict CSP…',
  'overview.chamber.beamPromptRun': 'Run Audit',
  'overview.chamber.beamLookGlow': 'Glow',
  'overview.chamber.beamLookDither': 'Dither',
  'overview.chamber.beamLookMono': 'Mono',
  'overview.chamber.beamActiveLabel': 'Active Beam',
  'overview.chamber.beamFooter':
    'Dual-layer bloom + optical core; collapses cleanly under reduced motion.',
  'overview.chamber.tabsTitle': '3-Way Navigation Split · Neutral Thumb',
  'overview.chamber.tabsBadge': '0px Jump',
  'overview.chamber.tabsSegLabel': 'Preview mode',
  'overview.chamber.tabsModeCanvas': 'Canvas',
  'overview.chamber.tabsModeCode': 'Code',
  'overview.chamber.tabsModeTokens': 'Tokens',
  'overview.chamber.tabsNote':
    'Neutral elevated thumb never competes with Primary CTAs; stabilizeHeight locks panel height.',
  'overview.chamber.tabsFooter':
    'SegmentedControl (radiogroup) · Tabs (0px Grid lock) · NavTabs (<a>)',
  'overview.chamber.jewelTitle': '6-Jewel OKLCH & Snell Refraction Studio',
  'overview.chamber.jewelBadge': 'AA ≥ 4.5:1',
  'overview.chamber.jewelFooter': 'Semantic status colors remain invariant across all 6 jewels.',

  'overview.hero.statusIsolatedTitle': 'Isolated Semantic Status (Invariant to Jewel)',
  'overview.hero.accentStripLabel': '6 Flagship OKLCH Liquid Jewels',
  'overview.hero.resetAccent': 'Reset',
  'overview.hero.resetAccentAria': 'Reset UI accent to Cosmic Cobalt',
  'overview.hero.resolvedFallback': 'Resolved',

  'overview.section.tokensEyebrow': 'Computed CSS Bridge',
  'overview.inspector.title': 'Live Token & Material Matrix',
  'overview.inspector.subtitle':
    'Read directly from documentElement via getComputedStyle on every theme, jewel, or density switch.',
  'overview.inspector.tokenCol': 'CSS Variable',
  'overview.inspector.valueCol': 'Resolved Value',
  'overview.inspector.groupCol': 'Layer',
  'overview.inspector.contrastTitle': 'Optical Contrast & Density',
  'overview.inspector.fgOnBg': 'Primary Ink / Canvas',
  'overview.inspector.accentOnSolid': 'Solid Primary Action',
  'overview.inspector.controlHeight': 'Control Height (--ol-size-control-md)',
  'overview.inspector.passAA': 'AA ≥ 4.5:1',
  'overview.inspector.failAA': 'AA < 4.5:1',

  'overview.section.cvdEyebrow': 'Perceptual Telemetry Safety',
  'overview.cvd.title': 'Machado CVD 8-Series Palette',
  'overview.cvd.subtitle':
    'Series 1 follows the active OKLCH jewel. When Cerulean, Solar, or Crimson approaches an existing slot within OKLab ΔE < 15, affected slots automatically swap to reserve candidates.',
  'overview.cvd.modeLabel': 'Vision Simulation',
  'overview.cvd.normal': 'Trichromacy',
  'overview.cvd.protanopia': 'Protanopia',
  'overview.cvd.deuteranopia': 'Deuteranopia',
  'overview.cvd.tritanopia': 'Tritanopia',
  'overview.cvd.reserveCerulean':
    'Cerulean collision guard active: series-3 → Indigo (#4f46e5), series-4 → Rose (#a61b5b)',
  'overview.cvd.reserveSolar':
    'Solar collision guard active: series-2 → Cobalt Reserve, series-8 → Teal Reserve',
  'overview.cvd.reserveCrimson':
    'Crimson collision guard active: series-4 → Cobalt Reserve, series-8 → Teal Reserve',
  'overview.cvd.reserveIdle': 'Standard 8-series cadence active (ΔE ≥ 15 across all pairs)',

  'overview.section.typeEyebrow': 'Self-Hosted Font Stack',
  'overview.type.title': 'Geist · Geist Mono · Geist ZH',
  'overview.type.subtitle':
    'Zero external font requests. Full-width CJK punctuation is excluded from Geist ZH unicode-range so Chinese quotes and dashes retain native typographic rhythm.',
  'overview.type.latinTitle': 'Geist Sans · Interface',
  'overview.type.latinSample':
    'Ephemeral workload certificates issued in 14 ms across 6 edge POPs.',
  'overview.type.monoTitle': 'Geist Mono · Tabular Telemetry',
  'overview.type.monoSample': '99.984% uptime · p95 41.8 ms · 1,284,920 req/min',
  'overview.type.zhTitle': 'Geist ZH · Mixed CJK Punctuation',
  'overview.type.zhSample': '“设计系统——边界、省略号……与间隔号·排版” · 开源光学几何节点',

  // Methodology page (/methodology)
  'methodology.eyebrow': 'v5 · 47 Atomic HIG Specs · 294 DTCG Tokens · Pure-Carbon Craft',
  'methodology.h1': '4-Layer Atomic HIG & Pure-Carbon Methodology',
  'methodology.lead':
    'A single-responsibility 4-layer Human Interface Guideline (47 atomic specs in docs/hig/ + DESIGN.md) uniting zero-chroma Pure-Carbon & Pure-Ceramic bezels, 2% surgical accent restraint, Spatial Anchoring Theory, Vertical Spatial Stability, and 5 interactive verification labs.',
  'methodology.jump.hig': '00 4-Layer HIG (47)',
  'methodology.jump.spatial': '01 Placement & Stability',
  'methodology.jump.axioms': '02 10-Axiom Matrix',
  'methodology.jump.concentric': '03 Concentricity Lab',
  'methodology.jump.material': '04 Material & Lens',
  'methodology.jump.typography': '05 Typography Lab',
  'methodology.jump.color': '06 Color Optics',
  'methodology.jump.kinetics': '07 Kinetic & Telemetry Lab',

  'methodology.hig.eyebrow': 'Single-Responsibility Architecture (47 Atomic Specs · docs/hig/)',
  'methodology.hig.title': '4-Layer Atomic Human Interface Guideline & 9px Blur Test',
  'methodology.hig.subtitle':
    'Every visual atom, behavior contract, hardware bezel token, and component micro-spec lives in a single canonical file so humans and coding agents never reconcile contradictory rules.',
  'methodology.hig.layer1Title': 'Layer 1 · 5 Orthogonal Context Axes',
  'methodology.hig.layer1Desc':
    'Hosting (standalone vs. embedded), Polarity (Pure-Ceramic Light / Pure-Carbon Dark), Density (compact/comfortable), Viewport & Input (375–1440px, pointer/coarse), and Accessibility/Locale (zh-CN, RTL, reduced motion/transparency).',
  'methodology.hig.layer2Title': 'Layer 2 · 9 Visual + 11 Behavior Atoms',
  'methodology.hig.layer2Desc':
    'Surface (zero-chroma L0–L4 bezels & matte stages), Material, Color, Typography (Medium 500 craft), Spacing, Elevation, Shape, Iconography, Imagery paired with Placement Theory, Vertical Stability Law, Selection, Disclosure, Focus, Motion, Feedback, Shortcuts, Responsive, A11y & BiDi.',
  'methodology.hig.layer3Title': 'Layer 3 · 17 Component Micro-Specs & DESIGN.md',
  'methodology.hig.layer3Desc':
    '62 registry primitives governed by strict contracts—including all 6 monochrome HiDPI Canvas 2D / SVG physics engines, filled ScrubSlider, live SpringCurve, and the 3-way Tab split—plus a linted DESIGN.md root contract.',
  'methodology.hig.layer4Title': 'Layer 4 · 4 Compositions & 9px Gaussian Blur Test',
  'methodology.hig.layer4Desc':
    'Blur any screenshot by 9px: exactly ONE primary focal CTA must remain unmistakable—no glowing blue chrome switches, no double glass stacking, no card-seam popover collisions, and zero vertical layout earthquakes.',

  'methodology.spatial.eyebrow': 'v4 Behavioral First Principles (placement.md · stability.md)',
  'methodology.spatial.title': 'Formal Overlay Placement Theory & Vertical Stability Law',
  'methodology.spatial.subtitle':
    'Two deterministic engineering contracts that eliminate guesswork popover anchoring and vertical page jumping across every view switch.',
  'methodology.spatial.placementTitle': 'Spatial Anchoring & Placement Theory',
  'methodology.spatial.placementDoc': 'docs/hig/behavior/placement.md',
  'methodology.spatial.placement1':
    'Containment Affinity: Left-1/3 triggers align start and right-1/3 triggers align end so popovers expand inward along Gestalt Common Region boundaries with 0px gutter overhang.',
  'methodology.spatial.placement2':
    'Clearance & Seam Avoidance: Triggers in the lower 35% of a card or viewport default to side top with 12px collisionPadding and flip/shift guards so overlays never crush footers.',
  'methodology.spatial.placement3':
    'Visual Tether & Action Proportionality: Informational popovers always render a 1px PopoverArrow, trigger [data-popup-open] state, and compact right-aligned secondary dismiss controls (never full-width primary CTAs).',
  'methodology.spatial.stabilityTitle': 'Vertical Spatial Stability Law (|ΔY| ≤ 1px)',
  'methodology.spatial.stabilityDoc': 'docs/hig/behavior/stability.md',
  'methodology.spatial.stability1':
    'Tier A · Locked Optical Stages: OpticalChamber locks fixed heights (sm 240px / md 340px / lg 420px) beside fixed-height Split Studio control rails so switching items or props never shifts controls.',
  'methodology.spatial.stability2':
    'Tier B · CSS Grid 1/1 Height Reservation: Tabs stabilizeHeight and TabsStableStack stack peer panels in grid-area 1/1 with inert + aria-hidden + visibility: hidden so Auth and Tab switches yield exact 0px height delta.',
  'methodology.spatial.stability3':
    'Tier C · Reserved Validation Slots & Scoped Scroll: FormField reserveMessageSpace locks a 16px feedback slot, and multi-mode Studio tabs scroll internally with scrollbar-gutter: stable.',

  'methodology.synth.eyebrow': 'Authoritative Design Research Synthesis',
  'methodology.synth.title': 'Two Optical Foundations, Ten Strict-CSP Axioms',
  'methodology.synth.appleTitle': 'Apple macOS (HIG & Liquid Glass)',
  'methodology.synth.apple1':
    'Strict Chrome vs. Content separation: translucent Liquid Glass floats ONLY on Chrome & Overlays while L2 reading cards remain strictly opaque.',
  'methodology.synth.apple2':
    'Directional grazing Fresnel rims (1px masked ::before + ::after dome sheen) and NSVisualEffectView roles mapped to L0–L4 tokens.',
  'methodology.synth.apple3':
    'SwiftUI ConcentricRectangle nesting (R_outer = R_inner + d) and Geometric Contour Lock preventing corner-shape crescent leaks.',
  'methodology.synth.huaweiTitle': 'Huawei HarmonyOS Design (Spatial, Optical & Tactile)',
  'methodology.synth.huawei1':
    'Spatial Illumination Physics: 135° directional key light with ambient occlusion replacing flat borders.',
  'methodology.synth.huawei2':
    'Material Optics (BlurStyle THIN/REGULAR/THICK), 4dp Harmonic Grid (--ol-space-1 = 4px), and Alpine Porcelain / Matte Darkroom (#78859c) cool neutrals.',
  'methodology.synth.huawei3':
    'Fluid Jewel Optics (Cosmic Cobalt anchor) and Dual-Gravity tactile spring curves paired with scoped optical chambers.',

  // 10-Axiom Matrix
  'methodology.axioms.eyebrow': 'Specification v3 · Axioms 1–10',
  'methodology.axioms.title': 'The 10 Optical, Kinetic & Dual-Polarity Axioms',
  'methodology.axioms.subtitle':
    'Every surface, radius, OKLCH jewel, Metal compositor layer, pointer gesture, and Light/Dark polarity choice in Tact derives from these ten verified engineering laws.',
  'methodology.axiom.1.title': 'Axiom 1 · Strict Chrome vs. Content & 5-Layer Bezels',
  'methodology.axiom.1.desc':
    'L0 canvas (#121212 pure carbon / #f6f6f6 pure ceramic) and L2 hardware bezel cards stay strictly opaque matte with 5-layer top-lit inset shadows (border: 0), reserving translucent blur exclusively for floating docks and overlays.',
  'methodology.axiom.2.title': 'Axiom 2 · Mathematical Concentricity & Rigid-Body Coupling',
  'methodology.axiom.2.desc':
    'Enforces R_inner = max(0, R_outer − d) eliminating the 41.4% Δ_diag pinch, couples orb reticles at O(50,50), and enforces Geometric Contour Lock across host, blur, and rim.',
  'methodology.axiom.3.title': 'Axiom 3 · Jewel OKLCH Chromatics & Multi-Layer Crystal',
  'methodology.axiom.3.desc':
    'Six flagship jewels (Cobalt, Iris, Amethyst, Cerulean, Solar, Crimson) pair WCAG 2.2 AA solids with bright/deep/aurora OKLCH harmonics, Machado CVD safety, and scoped darkroom crystal optics.',
  'methodology.axiom.4.title': 'Axiom 4 · Optical vs. Geometric Alignment',
  'methodology.axiom.4.desc':
    'Locks a 9-step 4px baseline scale (11–48px) with :lang(zh) Geist ZH 0em tracking, symmetric .ol-well-segmented inset shadows, −2px icon trim, and +0.08em Play centroid shift.',
  'methodology.axiom.5.title': 'Axiom 5 · State Zero-Shift Invariance',
  'methodology.axiom.5.desc':
    'State, mode, and locale switches keep CLS ≤ 0.005 via constant font-weight: 500 tabs/navs, fixed h-10 MicroSwitchChip tracks, and GPU translate3d-only thumbs and sliders.',
  'methodology.axiom.6.title': 'Axiom 6 · Boundary Extremes & Collision-Free Clearance',
  'methodology.axiom.6.desc':
    'Preserves a minCapPx = 32 safe cap at 0% with gripOpacity fading cleanly before icon collision, 0%/100% boundary shockwaves, contain: strict readouts, and composite focus delegation.',
  'methodology.axiom.7.title': 'Axiom 7 · Physical Fidelity & 60/120Hz Decoupling',
  'methodology.axiom.7.desc':
    'Computes a Snell’s Law 96×40 capsule SDF displacement map (flat (128,128) interior + C¹ smoothstep meniscus bevel) for LiquidGlassLens, pre-baked sprites with rAF hibernation, and onScrub/onChange decoupling.',
  'methodology.axiom.8.title': 'Axiom 8 · Compositor Budget, Local Field & Metal Rules',
  'methodology.axiom.8.desc':
    'IntersectionObserver hibernation, zero left/top/width/height CSS transitions, content-visibility: auto, scoped 1x particle chambers, pure-GPU .ol-live-dot, and 5 Chromium Metal compositor rules.',
  'methodology.axiom.9.title': 'Axiom 9 · Zero-Lag Direct Manipulation Law',
  'methodology.axiom.9.desc':
    'Locks grabbed/scrubbed pointers 1:1 synchronously: zero-lerp LiquidGlassLens drag, envelope-separated cos² MagneticDock wave, 1:1 concentric slider cap, cached getScreenCTM() + 18-step Bezier inversion.',
  'methodology.axiom.10.title': 'Axiom 10 · 2% Surgical Accent & 9px Blur Discipline',
  'methodology.axiom.10.desc':
    'Both Pure Carbon (#121212) and Pure Ceramic (#f6f6f6) keep 98% of chrome, scrub sliders, studio inspectors, and default physics engines achromatic so a single surgical cobalt CTA (#006bfc) remains unmistakable under a 9px Gaussian blur.',

  // Playground 1: Concentricity Lab
  'methodology.concentric.eyebrow': 'Axiom 2 · Concentric Corner Geometry',
  'methodology.concentric.title': 'Interactive Concentricity & Diagonal Pinch Lab',
  'methodology.concentric.subtitle':
    'Shared curvature centers require R_inner = max(0, R_outer − d). Equal fixed radii produce a 41.4% corner pinch along the 45° diagonal bisector.',
  'methodology.concentric.rOuterLabel': 'Outer Radius R_outer',
  'methodology.concentric.insetLabel': 'Inset Padding d',
  'methodology.concentric.modeLabel': 'Concentricity clamping mode',
  'methodology.concentric.modeStrict': 'Strict Concentric',
  'methodology.concentric.modeFloored': 'Floored Control (min 4px)',
  'methodology.concentric.rInnerLabel': 'Inner Radius R_inner',
  'methodology.concentric.pinchLabel': 'Diagonal Pinch Δ_diag',
  'methodology.concentric.naivePinchLabel': 'Naive Fixed Pinch',
  'methodology.concentric.collapsedBadge': 'Collapsed to 0px (d ≥ R_outer)',
  'methodology.concentric.validBadge': 'Exact Concentric Match (0.00 px pinch)',
  'methodology.concentric.flooredBadge': 'Floored to 4px control minimum',
  'methodology.concentric.domProofTitle': 'Live CSS Hook Preview (.ol-concentric-parent)',
  'methodology.concentric.concentricCard': 'Concentric Child',
  'methodology.concentric.naiveCard': 'Naive Fixed Radius',
  'methodology.concentric.svgProofTitle': '4× Corner Bisector Geometric Proof',
  'methodology.concentric.squircleNote':
    'Geometric Contour Lock: host box, backdrop-filter, ::before Fresnel mask, ::after dome sheen, and focus halos share identical border-radius geometry—never mixing un-inherited squircle overrides.',

  // Playground 2: Material & Lighting Inspector
  'methodology.material.eyebrow': 'Axioms 1 & 7 · Chrome Glass vs. Opaque Content',
  'methodology.material.title': 'L0–L4 Material, Fresnel & Snell Refraction Inspector',
  'methodology.material.subtitle':
    'Inspect every elevation plane over a contained optical backdrop, drag the 1:1 Snell’s Law LiquidGlassLens loupe, toggle reduced transparency, and verify opaque L2 content vs. L3/L4 Chrome glass.',
  'methodology.material.reducedToggle': 'Simulate Reduced Transparency',
  'methodology.material.stageCaption': 'Contained Aurora Substrate + Draggable Snell Loupe',
  'methodology.material.lensIdle': 'Drag Liquid Lens',
  'methodology.material.lensDragging': 'n = 1.52 · 1:1',
  'methodology.material.lensHint': 'Snell SDF (flat center, C¹ meniscus)',
  'methodology.material.alwaysVisibleTitle': 'Live Chrome & Overlay Glass Tiers (Always Mounted)',
  'methodology.material.lightingTitle': 'Directional Fresnel Key Light (135°)',
  'methodology.material.svgKeyLight': '135° Key Light',
  'methodology.material.svgSpecularRim': '1px Fresnel rim',
  'methodology.material.antiDoubleBlur':
    'Strict Chrome vs. Content Rule: Reading cards and tables stay opaque L2 matte; translucent glass is reserved strictly for floating Chrome & Overlays.',
  'methodology.material.tier.L0': 'L0 Base Canvas',
  'methodology.material.tier.L1': 'L1 Recessed Well',
  'methodology.material.tier.L2': 'L2 Opaque Content',
  'methodology.material.tier.L3': 'L3 Regular Glass',
  'methodology.material.tier.L4': 'L4 Thick Modal',
  'methodology.material.tier.Clear': 'Clear Utility',
  'methodology.material.desc.L0':
    'Zero-chroma matte substrate (#f6f6f6 Pure Ceramic light / #121212 Pure Carbon dark) with zero blue-slate tint.',
  'methodology.material.desc.L1':
    'Recessed optical well (#f0f0f0 / #101010) and matte stage (#efefef / #171717) with subtle inset separation.',
  'methodology.material.desc.L2':
    'Strictly opaque hardware bezel cards & tables (#ffffff light / #181818 dark) with 5-layer top-lit inset shadow and zero backdrop-filter.',
  'methodology.material.desc.L3':
    'Floating Chrome headers, islands, menus & popovers with 26px blur and 195% saturation.',
  'methodology.material.desc.L4':
    'High-opacity modal & command palette glass (40px blur, 210% saturation).',
  'methodology.material.desc.Clear':
    'High-transparency utility chips & dock skins (16px blur, 195% saturation) for media overlays—never dense prose.',

  // Playground 3: Typography & Proportions Lab
  'methodology.type.eyebrow': 'Axiom 4 · Optical Alignment & Typography',
  'methodology.type.title': '4px-Baseline Scale & Optical Proportion Lab',
  'methodology.type.subtitle':
    'Every line height locks to the 4px grid. Toggle :lang(zh) tracking, asymmetric Px/Py padding, 2px icon-leading trim, and 0.08em centroid offset.',
  'methodology.type.langLabel': 'Typography tracking language',
  'methodology.type.langToggleEn': 'Latin (en · −0.011em)',
  'methodology.type.langToggleZh': '中文 (:lang(zh) · 0em)',
  'methodology.type.sampleHeadingEn': 'Precision Spatial Illumination & Concentricity',
  'methodology.type.sampleBodyEn':
    'Display headlines opt into tight negative tracking (−0.011em) while body prose uses 1.75 line-height for effortless scanning.',
  'methodology.type.sampleHeadingZh': '空间光感秩序与同心圆角几何系统',
  'methodology.type.sampleBodyZh':
    '中文环境下自动切换 Geist ZH 字体栈，并将 --ol-tracking-tight 归零至 0em，避免汉字横向挤压；长文行高锁定 1.75。',
  'methodology.type.paddingTitle': 'Asymmetric Control Padding (Px / Py ∈ [1.6, 2.0])',
  'methodology.type.symmetricBtn': 'Equal 8px Padding',
  'methodology.type.asymmetricBtn': 'Optical 14px × 8px',
  'methodology.type.trimToggle': 'Enable 2px Icon-Leading Optical Trim',
  'methodology.type.playTitle': '0.08em Triangular Centroid Offset',
  'methodology.type.playRaw': 'Geometric Box Center',
  'methodology.type.playOptical': 'Optical .ol-optical-play',
  'methodology.type.targetFloor': 'WCAG 2.5.8 Target Floor: 24px (--ol-size-target-min)',
  'methodology.type.colStep': 'Step',
  'methodology.type.colSizeLeading': 'Size / Leading',
  'methodology.type.colRatio': 'Ratio',
  'methodology.type.colSpecimen': 'Specimen',
  'methodology.type.specimenText': 'Optical 4px Grid',

  // Playground 4: Color Optics & WCAG Matrix
  'methodology.color.eyebrow': 'Axiom 3 · Pure Carbon, Pure Ceramic & 6-Jewel OKLCH',
  'methodology.color.title': 'Zero-Chroma Neutral Ramp, 6 Jewels & WCAG AA Matrix',
  'methodology.color.subtitle':
    'Zero-chroma neutral scale (#808080, OKLCH C = 0) pairs Pure Ceramic (#f6f6f6) and Pure Carbon (#121212) with 6 OKLCH jewels (2% surgical restraint), verified for WCAG 2.2 AA contrast and Machado CVD separation.',
  'methodology.color.slateTitle': 'Pure Ceramic & Pure Carbon 12-Step Achromatic Scale',
  'methodology.color.accentsTitle': 'Select Active 6-Jewel OKLCH Accent',
  'methodology.color.contrastTitle': 'Live Token Contrast Audit',
  'methodology.color.cvdTitle': 'Machado CVD 8-Series Chart Verification',

  // Playground 5: Kinetic & Zero-Lag Telemetry Lab (Axioms 5-9)
  'methodology.kinetics.eyebrow': 'Axioms 5–9 · Zero-Shift, Zero-Lag & Metal-Safe Controls',
  'methodology.kinetics.title': 'Kinetic Optics, Telemetry Scrubber & Magnetic Dock Lab',
  'methodology.kinetics.subtitle':
    'Test zero-lag 1:1 capsule scrubbing with 0%/100% safe-cap clearance, neutral SegmentedControl thumbs, CTM-locked SVG telemetry, and envelope-separated cos² dock magnification.',
  'methodology.kinetics.sliderLabel': 'Fresnel Specular Gain (Capsule Safe-Cap 32px)',
  'methodology.kinetics.tabsLabel': 'Craft mode selector',
  'methodology.kinetics.tabLiquid': 'Liquid',
  'methodology.kinetics.tabSpatial': 'Spatial',
  'methodology.kinetics.tabVelocity': 'Velocity',
  'methodology.kinetics.wakeToggle': 'Touch-Born Starlight Wake',
  'methodology.kinetics.telemetryTitle': 'CTM-Locked Optical Telemetry',
  'methodology.kinetics.telemetrySub': '18-step cubic Bezier solver · 0 LayoutSVG mutations',
  'methodology.kinetics.statusSync': '120Hz Synced',
  'methodology.kinetics.statusSpec': 'CTM Inverted',
  'methodology.kinetics.dockAria': 'Optical craft workspace dock',
  'methodology.kinetics.dockLabel': 'Zero-Phase-Lag cos² Magnetic Dock (Active: {name})',
  'methodology.kinetics.dockItem.optics': 'Optics',
  'methodology.kinetics.dockItem.concentric': 'Geometry',
  'methodology.kinetics.dockItem.telemetry': 'Telemetry',
  'methodology.kinetics.dockItem.kinetics': 'Kinetics',
  'methodology.kinetics.dockItem.csp': 'Strict CSP',

  // Accessibility Media Matrix
  'methodology.a11y.eyebrow': 'Tactile Motion & Pure-CSS Accessibility Matrix',
  'methodology.a11y.title': 'Zero-Style-Injection Accessibility Contracts + rAF Hibernation',
  'methodology.a11y.reducedTransparency':
    'prefers-reduced-transparency: Collapses L3/L4 & Clear glass tiers to opaque surfaces with strong borders and backdrop-filter: none.',
  'methodology.a11y.reducedMotion':
    'prefers-reduced-motion: Collapses transitions/animations to 0.01ms, suppresses overshoots, and hibernates rAF dust, orb & beam loops.',
  'methodology.a11y.contrastMore':
    'prefers-contrast: more: Promotes border widths to 2px and strengthens hairline dividers to input-border contrast.',
  'methodology.a11y.forcedColors':
    'forced-colors: active: Strips specular box-shadows and glass filters, applying crisp CanvasText / Highlight system outlines.',

  // Workbench page (/workbench)
  'workbench.eyebrow': 'Opaque L2 Telemetry & Operations Console',
  'workbench.h1': 'Operations Workbench',
  'workbench.lead':
    'High signal-to-noise operations console built strictly on opaque L2 matte surfaces: live HiDPI Canvas telemetry, CTM-locked scrubber, keyboard heartbeat strips, sortable DataTable, and slide-over incident triage.',
  'workbench.kpi.servicesUp': 'Services Operational',
  'workbench.kpi.servicesUpHint': 'Across 4 global POP regions',
  'workbench.kpi.incidents': 'Degraded / Maintenance',
  'workbench.kpi.incidentsHint': '2 active advisories under watch',
  'workbench.kpi.p95': 'Global P95 Latency',
  'workbench.kpi.p95Hint': 'Target SLO < 65 ms',
  'workbench.kpi.certs': 'Workload Certs Issued (24h)',
  'workbench.kpi.certsHint': '5-min ephemeral workload CA',

  'workbench.chart.title': 'Edge Latency Telemetry',
  'workbench.chart.subtitle':
    'HiDPI Canvas bridged via getComputedStyle; redraws smoothly on theme or jewel switch.',
  'workbench.chart.aria': 'Edge telemetry line chart',
  'workbench.chart.rangeLabel': 'Telemetry window',
  'workbench.chart.range.15m': '15m',
  'workbench.chart.range.1h': '1h',
  'workbench.chart.range.24h': '24h',
  'workbench.chart.series.gateway': 'Gateway P95',
  'workbench.chart.series.probe': 'Probe RTT',
  'workbench.chart.series.signer': 'CA Sign Time',
  'workbench.telemetry.title': '120Hz Optical Frame Budget & P95 Scrubber',
  'workbench.telemetry.subtitle':
    'Hover or drag to scrub exact spline coordinates with zero Blink LayoutSVG churn.',
  'workbench.telemetry.statusSync': 'Synced',
  'workbench.telemetry.statusSpec': 'L2 Matte',

  'workbench.hb.title': 'Regional Heartbeat',
  'workbench.hb.subtitle': 'Focus any strip and press ← / → to inspect probe intervals.',
  'workbench.hb.uptimeLabel': 'Uptime',

  'workbench.table.title': 'Monitored Services',
  'workbench.table.stableBadge': '0px Footer Shift',
  'workbench.table.search': 'Filter services or regions...',
  'workbench.table.bulkToggle': 'Bulk Select',
  'workbench.table.filterLabel': 'Filter by service status',
  'workbench.table.filter.all': 'All',
  'workbench.table.filter.up': 'Operational',
  'workbench.table.filter.degraded': 'Degraded',
  'workbench.table.filter.down': 'Down',
  'workbench.table.filter.maintenance': 'Maintenance',
  'workbench.table.col.service': 'Service',
  'workbench.table.col.status': 'Status',
  'workbench.table.col.region': 'Region',
  'workbench.table.col.uptime': 'Uptime',
  'workbench.table.col.latency': 'P95 Latency',
  'workbench.table.col.lastCheck': 'Last Check',
  'workbench.table.empty': 'No monitors match the active filter.',
  'workbench.table.selected': 'selected',
  'workbench.table.bulkRestart': 'Restart Selected Probes',
  'workbench.table.bulkRestartDone': 'Scheduled probe restart for selected monitors.',
  'workbench.table.selectAll': 'Select all visible monitors',
  'workbench.table.selectRow': 'Select',
  'workbench.table.sortBy': 'Sort by',
  'workbench.table.sortAsc': 'Asc',
  'workbench.table.sortDesc': 'Desc',
  'workbench.table.sortDirection': 'Toggle sort direction',
  'workbench.table.prev': 'Prev',
  'workbench.table.next': 'Next',

  'workbench.drawer.title': 'Monitor Inspector',
  'workbench.drawer.close': 'Close monitor inspector',
  'workbench.drawer.endpoint': 'Endpoint',
  'workbench.drawer.region': 'Region',
  'workbench.drawer.uptime': '30d Uptime',
  'workbench.drawer.latency': 'P95 Latency',
  'workbench.drawer.history': 'Recent Probe Beats',
  'workbench.drawer.incidents': 'Recent Events',
  'workbench.drawer.restartBtn': 'Restart Probe',
  'workbench.drawer.archiveBtn': 'Archive Monitor',
  'workbench.confirm.restartTitle': 'Restart synthetic probe?',
  'workbench.confirm.restartDesc':
    'This immediately resets the edge probe worker and clears transient backoff counters.',
  'workbench.confirm.archiveTitle': 'Archive this monitor?',
  'workbench.confirm.archiveDesc':
    'Historical telemetry remains preserved, while active alerting pauses until restored.',
  'workbench.confirm.confirm': 'Confirm',
  'workbench.confirm.cancel': 'Cancel',
  'workbench.toast.restarted': 'Probe worker restarted successfully',
  'workbench.toast.archived': 'Monitor moved to archived state',

  // Patterns page (/patterns)
  'patterns.badge.strictCsp': "Strict CSP · style-src 'self'",
  'patterns.h1': 'Access, Vault & Overlay Patterns',
  'patterns.lead':
    'Production-ready application surfaces: split-screen auth with neutral SegmentedControl and OtpInput, a three-column vault using DescriptionList and underline Tabs, and zero-inline-style Base UI portals.',

  'patterns.auth.sectionTitle': 'Split-Screen Auth & 2FA Verification',
  'patterns.auth.stableNote':
    'CSS Grid 1/1 height lock + reserved message slot · 0px vertical shift',
  'patterns.auth.badge': 'Zero-Trust Access',
  'patterns.auth.panelTitle': 'Unified edge observability & ephemeral workload access',
  'patterns.auth.panelDesc':
    'Scoped darkroom brand panel paired with a calm matte sign-in form where Sign In remains the sole Primary CTA.',
  'patterns.auth.feat1': 'Multi-location synthetic probing with 10s resolution',
  'patterns.auth.feat2': '5-minute ephemeral SSH certificates & hardware passkeys',
  'patterns.auth.feat3': 'Native MCP + OAuth 2.1 scoped service tokens',
  'patterns.auth.docsAction': 'Inspect CSP Policy',
  'patterns.auth.docsToast': 'Strict CSP enforced: style-src self, script-src self',
  'patterns.auth.formTitle': 'Sign in to workspace',
  'patterns.auth.formSub': 'Use organization SSO credentials or 6-digit 2FA verification.',
  'patterns.auth.modeLabel': 'Authentication method',
  'patterns.auth.tabPassword': 'Password',
  'patterns.auth.tabPasskey': 'Passkey & 2FA',
  'patterns.auth.emailLabel': 'Work Email or Handle',
  'patterns.auth.emailPlaceholder': 'operator@example.dev',
  'patterns.auth.passwordLabel': 'Password',
  'patterns.auth.otpLabel': '6-Digit Authenticator Code',
  'patterns.auth.otpNoticeTitle': 'Hardware passkey & TOTP ready',
  'patterns.auth.otpNoticeDesc':
    'Paste a 6-digit code directly into the first slot or verify with your enrolled YubiKey.',
  'patterns.auth.remember': 'Trust this device for 12 hours',
  'patterns.auth.submit': 'Sign In',
  'patterns.auth.errRequired': 'Please enter your handle and verification secret.',
  'patterns.auth.errOtpLength': 'Enter all 6 digits of your verification code.',
  'patterns.auth.toastSuccess': 'Authenticated session verified (demo mode)',

  'patterns.vault.sectionTitle': 'Three-Column Vault Workspace',
  'patterns.vault.stableNote': 'stabilizeHeight tabs · 0px panel jump',
  'patterns.vault.searchPlaceholder': 'Search folders & secrets...',
  'patterns.vault.treeAria': 'Vault folder hierarchy',
  'patterns.vault.emptyTree': 'No matching vault folders.',
  'patterns.vault.itemsHeading': 'Credentials',
  'patterns.vault.emptyItems': 'No credentials match this query.',
  'patterns.vault.emptyInspector':
    'Select a credential or adjust your search query to inspect its details.',
  'patterns.vault.detailHeading': 'Credential Inspector',
  'patterns.vault.tabDetails': 'Details',
  'patterns.vault.tabPolicy': 'Rotation & Audit',
  'patterns.vault.field.folder': 'Collection',
  'patterns.vault.field.host': 'Target Host',
  'patterns.vault.field.fingerprint': 'Fingerprint',
  'patterns.vault.field.rotated': 'Last Rotated',
  'patterns.vault.field.rotationWindow': 'Rotation Policy',
  'patterns.vault.field.secret': 'Secret Value',
  'patterns.vault.policyTitle': 'Automated Zero-Downtime Rotation',
  'patterns.vault.policyDesc':
    'Dual-key overlap keeps edge workers authenticated for 15 minutes while stale leaf credentials expire automatically.',
  'patterns.vault.reveal': 'Reveal',
  'patterns.vault.hide': 'Hide',
  'patterns.vault.copySecret': 'Copy Secret',
  'patterns.vault.copiedSecret': 'Secret copied (auto-clears in 30s)',

  'patterns.csp.sectionTitle': 'Strict-CSP Overlay Sandbox',
  'patterns.csp.subtitle':
    'Every Base UI portal runs inside <OpenLinkOSCSPProvider disableStyleElements> with zero <style> injection.',
  'patterns.csp.alertTitle': "Active CSP Contract: style-src 'self'; script-src 'self'",
  'patterns.csp.alertDesc':
    'All portals, floating menus, tooltips, and animations rely exclusively on static CSS classes and data-* hooks.',
  'patterns.csp.cliTitle': 'Install Registry Primitives',
  'patterns.csp.copyCli': 'Copy CLI',
  'patterns.csp.copiedCli': 'Copied shadcn install command',
  'patterns.csp.popoverBtn': 'Open Popover',
  'patterns.csp.popoverTitle': 'CSP Header Verification',
  'patterns.csp.popoverDesc':
    'Content-Security-Policy forbids unsafe-inline styles and scripts across every route.',
  'patterns.csp.popoverClose': 'Dismiss',
  'patterns.csp.placementRationale':
    'Placement rationale (placement.md): anchored top-start with 1px directional arrow & 12px collision padding—expands inward inside the card boundary and clears the page footer with a restrained secondary dismiss action.',
  'patterns.csp.menuBtn': 'Actions Menu',
  'patterns.csp.menuGroup': 'Workspace',
  'patterns.csp.menuItem1': 'Rotate API Key',
  'patterns.csp.menuItem2': 'Export Audit Log',
  'patterns.csp.menuDanger': 'Revoke Session',
  'patterns.csp.menuTriggered': 'Executed menu action',
  'patterns.csp.tooltipBtn': 'Hover / Focus Tooltip',
  'patterns.csp.tooltipText': 'Positioned cleanly via CSSOM without injecting <style>',
  'patterns.csp.switchLabel': 'Enforce Strict CSP Telemetry',

  // Registry page (/registry)
  'registry.eyebrow': 'v5 Borderless Studio · 62 Open-Source Components · 0px Vertical Jump',
  'registry.h1': 'Component Studio',
  'registry.lead':
    'All 62 shadcn-compatible source recipes served live from /r/registry.json with hardware scrub controls and 0px vertical jump.',
  'registry.searchPlaceholder': 'Filter 62 components...',
  'registry.cat.all': 'All (62)',
  'registry.cat.foundations': 'Foundations',
  'registry.cat.forms': 'Forms',
  'registry.cat.navigation': 'Navigation',
  'registry.cat.overlays': 'Overlays',
  'registry.cat.data': 'Data & Shell',
  'registry.cat.optical': 'AI & Physics FX',
  'registry.itemsLoaded': '{count} components',
  'registry.empty': 'No matching components.',
  'registry.copyPrompt': 'Copy prompt',
  'registry.copiedPrompt': 'Copied',
  'registry.copiedPromptToast':
    'Copied Agent prompt (install command + synced JSX + docs/hig guardrails)',
  'registry.installLabel': 'Install via shadcn CLI',
  'registry.copyCmd': 'Copy',
  'registry.copiedCmd': 'Copied install command',
  'registry.deps': 'NPM Dependencies',
  'registry.regDeps': 'Registry Dependencies',
  'registry.noDeps': 'None',
  'registry.tabPreview': 'Preview',
  'registry.tabInstall': 'Install',
  'registry.tabSource': 'Source',
  'registry.tabSpec': 'Spec',
  'registry.sourceViewCode': 'Source Recipe',
  'registry.sourceViewManifest': 'Manifest JSON',
  'registry.playgroundControls': 'Inspector',
  'registry.playgroundInspector': 'Inspector',
  'registry.playgroundStageTone': 'Stage Polarity',
  'registry.playgroundDirectHint':
    'Interact directly with the specimen on the matte stage. Stage height stays locked at 380px for 0px vertical shift.',
  'registry.syncedJsx': 'Usage',
  'registry.specDocLabel': 'Canonical HIG Document',
  'registry.specWhenToUse': 'When to Use',
  'registry.specAvoid': 'Avoid / Guardrails',
  'registry.specContracts': 'Engineering Invariants',
  'registry.filePath': 'Source Path',
  'registry.fileTarget': 'Install Target',
  'registry.fileSize': 'Size',
  'registry.lines': 'lines',
  'registry.loading': 'Fetching live registry manifest...',
  'registry.loadingSource': 'Loading /r/*.json recipe source...',
  'registry.loadingManifest': 'Loading /r/*.json manifest...',
  'registry.error': 'Unable to load registry manifest.',
  'registry.unavailable': 'Registry unavailable',
  'registry.detailError': 'Unable to load component recipe details.',
  'registry.preview.sampleBtn': 'Deploy Canary',
  'registry.preview.btnSecondary': 'Secondary',
  'registry.preview.btnSoft': 'Soft',
  'registry.preview.btnOutline': 'Outline',
  'registry.preview.btnDanger': 'Danger',
  'registry.preview.badgeLive': 'Live',
  'registry.preview.edgeUptime': 'Edge Uptime',
  'registry.preview.selectAria': 'Preview Region',
  'registry.preview.heartbeatAria': 'Registry preview heartbeat',
  'registry.preview.treeAria': 'Preview tree',
  'registry.preview.chartAria': 'Registry chart preview',
  'registry.preview.sampleToast': 'Registry preview toast triggered!',
  'registry.preview.sampleDialogBtn': 'Open Confirmation',
  'registry.preview.sampleDialogTitle': 'Confirm canary rollout?',
  'registry.preview.sampleDialogDesc': 'Routes 10% of edge traffic to the preview cluster.',
  'registry.preview.sampleDrawerBtn': 'Open Slide-Over Drawer',
  'registry.preview.sampleDrawerTitle': 'Edge Node Diagnostics',
  'registry.preview.sampleDrawerDesc': 'Live preview rendered inside OpenLinkOSCSPProvider.',
  'registry.preview.sampleInputLabel': 'Cluster Identifier',
  'registry.preview.cardTitle': 'Opaque Matte L2 Card',
  'registry.preview.cardDesc': 'Hairline structural border + zero backdrop-filter for crisp SNR.',
  'registry.preview.tabA': 'Overview',
  'registry.preview.tabB': 'Metrics',
  'registry.preview.tabC': 'Tokens',
  'registry.preview.paletteBtn': 'Open Command Palette',
  'registry.preview.styleWell': 'L1 Well',
  'registry.preview.styleCard': 'L2 Matte Card',
  'registry.preview.styleGlass': 'L3 Chrome Glass',
  'registry.preview.cspReady': 'disableStyleElements = true · 0 runtime <style>',
  'registry.preview.pointerTitle': '96px Local Fresnel Field',
  'registry.preview.pointerDesc': 'Move cursor across the surface to illuminate --px / --py.',
  'registry.preview.sliderLabel': 'Optical Specular Intensity',
  'registry.preview.slidingTabsAria': 'Sliding glass craft tabs',
  'registry.preview.microSwitch': 'Zero-Shift Hardware Sync',
  'registry.preview.dustLabel': 'Scoped Darkroom Atmospheric Dust Field (40 motes)',
  'registry.preview.jewelHint': 'Click any Liquid Jewel Orb to activate',

  // Playground control labels
  'pg.state': 'State',
  'pg.size': 'Size',
  'pg.jewel': 'Jewel',
  'pg.chamber': 'Chamber',
  'pg.cursorGravity': 'Cursor Gravity',
  'pg.family': 'Family',
  'pg.look': 'Look',
  'pg.speed': 'Speed',
  'pg.tone': 'Tone',
  'pg.active': 'Active',
  'pg.variant': 'Variant',
  'pg.loading': 'Loading',
  'pg.shape': 'Shape',
  'pg.thickness': 'Thickness',
  'pg.preset': 'Preset',
  'pg.intensity': 'Intensity',
  'pg.interactive': 'Interactive',
  'pg.replay': 'Replay',
  'pg.side': 'Side',
  'pg.align': 'Align',
  'pg.showArrow': 'Arrow Tether',
  'pg.stabilizeHeight': 'Stabilize Height (0px)',
  'pg.multiple': 'Multi-Select Chips',
  'pg.clearable': 'Clearable',
  'pg.reserveSpace': 'Reserve Message Slot',
  'pg.simulateError': 'Trigger Error',
  'pg.height': 'Locked Height',
  'pg.equalWidth': 'Equal Width',
  'pg.indeterminate': 'Indeterminate',
  'pg.digits': 'Digits',
  'pg.separator': 'Separator',
  'pg.on': 'On',
  'pg.off': 'Off',
  'pg.pause': 'Pause',
  'pg.resume': 'Resume',
  'pg.monochrome': 'Mono',
  'pg.accent': 'Accent',
  'pg.mode': 'Mode',
  'pg.modeTime': 'Time',
  'pg.modePhysics': 'Physics',
  'pg.bounce': 'Bounce',
  'pg.duration': 'Duration',
  'pg.stiffness': 'Stiffness',
  'pg.damping': 'Damping',
  'pg.mass': 'Mass',
  'pg.ticks': 'Ticks',
  'pg.step': 'Step',
  'pg.disabled': 'Disabled',
  'pg.showGrid': 'Grid',
  'pg.presets': 'Presets',
  'pg.presetSnappy': 'Snappy',
  'pg.presetBouncy': 'Bouncy',
  'pg.presetSmooth': 'Smooth',
  'pg.orb.idle': 'Idle',
  'pg.orb.listening': 'Listening',
  'pg.orb.thinking': 'Thinking',
  'pg.orb.planning': 'Planning',
  'pg.orb.searching': 'Searching',
  'pg.orb.tool-calling': 'Tool',
  'pg.orb.streaming': 'Streaming',
  'pg.orb.waiting-approval': 'Approval',
  'pg.orb.done': 'Done',
} as const;

export type MessageKey = keyof typeof EN_MESSAGES;

const ZH_MESSAGES: Record<MessageKey, string> = {
  'app.name': 'Tact',
  'app.tagline': '纯碳硬件工艺与智能体光学设计系统',
  'app.skip': '跳到正文内容',
  'app.footer.note':
    'Tact · 100% MIT 开源 · 62 项组件 · 294 DTCG Token · 47 篇原子 HIG · 严格 CSP。',
  'app.footer.freeService': '自托管 Geist 字体 · 纯碳暗黑与纯瓷浅灰 · 零运行时样式注入。',

  'nav.primary': '主导航',
  'nav.menu': '打开导航菜单',
  'nav.menuTitle': '页面导航',
  'nav.overview': '概览',
  'nav.methodology': '设计方法论',
  'nav.workbench': '工作台',
  'nav.patterns': '设计模式',
  'nav.registry': '组件工作室',
  'nav.benchmark': '120Hz 黄金基准',
  'nav.mitBadge': '62 MIT',

  'dock.aria': '快捷工具 Dock',
  'dock.sound': '音效',
  'dock.soundOn': '音效开',
  'dock.soundOff': '音效关',
  'dock.themeToggle': '切换明暗主题',
  'dock.langToggle': '切换界面语言',
  'dock.accentCycle': '切换主色宝石',
  'dock.search': '搜索',

  'cmd.trigger': '搜索 / 命令面板 (⌘K)',
  'cmd.short': '搜索',
  'cmd.title': '命令面板',
  'cmd.placeholder': '搜索页面、62 项组件配方、物理引擎、弹簧曲线或快捷操作...',
  'cmd.empty': '未找到匹配的命令。',
  'cmd.searching': '搜索中...',
  'cmd.esc': 'ESC',
  'cmd.navigate': '导航',
  'cmd.select': '选择',
  'cmd.group.routes': '页面路由',
  'cmd.group.actions': '快捷操作',
  'cmd.route.overview.desc': '纯碳双倒角悬浮标本、可交互物理画廊与实时 Token 遥测',
  'cmd.route.methodology.desc': '47 篇原子 HIG、5 层硬件倒角、空间定位律、零跳动定律与 5 大实验室',
  'cmd.route.workbench.desc':
    '纯碳实体 L2 遥测控制台、CTM 锁定曲线擦洗器、零跳动服务表与抽屉处置流',
  'cmd.route.patterns.desc': '零跳动分屏认证、高度锁定三栏凭据库与智能锚定严格 CSP 浮层沙盒',
  'cmd.route.registry.desc':
    '无边框分栏工作室：全部 62 项 /r/*.json 组件、硬件填充滑块、弹簧曲线与复制提示词',
  'cmd.route.benchmark.desc': '120Hz 黄金基准切片（32 项自动化 Metal 合成与零延迟跟手门禁）',
  'cmd.action.cobaltAccent': '切换主色为外科钴蓝',
  'cmd.action.cobaltAccent.desc': '在纯碳与纯瓷基底上应用默认外科钴蓝 (#006bfc)',
  'cmd.action.toggleTheme': '切换亮色 / 暗色模式',
  'cmd.action.toggleLang': '切换语言 (EN / 简体中文)',
  'cmd.action.toggleDensity': '切换控件密度 (紧凑 / 舒适)',

  'controls.appearance': '外观',
  'controls.appearanceDesc': '统一调节暗亮双极、6 大 OKLCH 宝石主色、密度与语言。',
  'controls.language': '语言',
  'controls.theme': '主题',
  'controls.accent': '主色',
  'controls.density': '密度',

  'theme.light': '亮色',
  'theme.dark': '暗色',
  'theme.system': '跟随系统',
  'density.compact': '紧凑',
  'density.comfortable': '舒适',

  'status.up': '正常',
  'status.degraded': '降级',
  'status.down': '故障',
  'status.maintenance': '维护中',
  'status.pending': '待确认',
  'status.paused': '已暂停',
  'status.unknown': '未知',

  'layer.surface': '表面',
  'layer.ink': '文字',
  'layer.border': '边框',
  'layer.material': '材质',
  'layer.geometry': '几何',
  'layer.accent': '主色',
  'layer.status': '状态',

  'accent.cobalt': '深空钴蓝 (Cobalt)',
  'accent.iris': '暮光鸢尾 (Iris)',
  'accent.amethyst': '棱镜紫晶 (Amethyst)',
  'accent.cerulean': '冰川天青 (Cerulean)',
  'accent.solar': '曜金赤铜 (Solar)',
  'accent.crimson': '光学绯红 (Crimson)',

  'accent.short.cobalt': '钴蓝',
  'accent.short.iris': '鸢尾',
  'accent.short.amethyst': '紫晶',
  'accent.short.cerulean': '天青',
  'accent.short.solar': '赤铜',
  'accent.short.crimson': '绯红',

  'accent.desc.cobalt': '默认外科钴蓝 · OKLCH L=0.562 C=0.219 H=258.5°（AA 实色 #006bfc）',
  'accent.desc.iris': '深邃暮光鸢尾宝石 · OKLCH L=0.560 C=0.210 H=274°（AA 实色 #4656de）',
  'accent.desc.amethyst': '高透棱镜紫晶宝石 · OKLCH L=0.590 C=0.220 H=293°（AA 实色 #7143d4）',
  'accent.desc.cerulean': '冷调冰川天青宝石 · OKLCH L=0.600 C=0.140 H=214°（AA 实色 #007a9f）',
  'accent.desc.solar': '暖调曜金赤铜宝石 · OKLCH L=0.610 C=0.190 H=42°（AA 实色 #b84400）',
  'accent.desc.crimson': '明晰光学绯红宝石 · OKLCH L=0.560 C=0.220 H=3°（AA 实色 #c31851）',

  'toast.close': '关闭通知',
  'toast.viewport': '通知区域',
  'toast.copied': '已复制到剪贴板',
  'toast.copyFailed': '剪贴板不可用，请手动复制',
  'dialog.close': '关闭对话框',
  'drawer.close': '关闭抽屉',
  'stat.sparkline': '趋势折线图',

  // Overview page (/)
  'overview.eyebrow': 'v5 · 62 项开源组件 · 100% MIT',
  'overview.h1Line1': '克制硬件工艺，',
  'overview.h1Line2': '下一代智能体界面。',
  'overview.h1': '克制硬件工艺，下一代智能体界面。',
  'overview.lead': '严格 CSP 的 React 组件与真实物理光学，开箱即接入你的智能体。',
  'overview.cta.browse': '浏览 62 项',
  'overview.cta.studio': '进入工作室',
  'overview.cta.registry': '浏览 62 项组件',
  'overview.cta.workbench': '进入工作台',
  'overview.cta.methodology': '阅读 47 篇原子 HIG',
  'overview.cta.benchmark': '120Hz 黄金基准',
  'overview.badge.strictCsp': '严格 CSP · 零内联样式',
  'overview.badge.concrete': '0 light-dark() · 实值色彩',

  'overview.hero.tile.orb': 'Thinking Orb',
  'overview.hero.tile.orbSub': '9 态纯白 3D 点阵球',
  'overview.hero.tile.metal': 'Metal Ring',
  'overview.hero.tile.metalSub': '发丝级拉丝钛银环',
  'overview.hero.tile.gooey': 'Liquid Gooey',
  'overview.hero.tile.gooeySub': '哑光炭银液滴融球',
  'overview.hero.tile.beam': 'Border Beam',
  'overview.hero.tile.beamSub': '1px 柔银光学边光',
  'overview.hero.tile.reveal': 'Image Reveal',
  'overview.hero.tile.revealSub': '高对比黑白像素矩阵',

  'overview.gallery.eyebrow': '实时物理标本画廊',
  'overview.gallery.leadStrong': '组件馆',
  'overview.gallery.leadMuted': '收录 62 项精雕交互原语，可直接接入你的智能体项目。',
  'overview.gallery.title': '纯碳双倒角实景标本。',
  'overview.gallery.subtitle': '在每张双倒角暗房卡内原地触发实时物理动效，或一键进入无边工作室。',
  'overview.bento.filterLabel': '筛选画廊展品分类',
  'overview.bento.filterAll': '全部',
  'overview.bento.filterFx': '物理特效',
  'overview.bento.filterMotion': '硬件与动效',
  'overview.bento.filterCore': '核心原语',
  'overview.bento.browseAll': '查看全部',
  'overview.bento.openStudio': '进入工作室',
  'overview.bento.triggerAnimate': '触发动效',
  'overview.bento.triggerState': '切换状态',
  'overview.bento.triggerFinish': '切换质感',
  'overview.bento.triggerReplay': '重播',
  'overview.bento.orbDesc': '纯白精密 3D 斐波那契点阵球，覆盖 9 种智能体状态。',
  'overview.bento.beamDesc': '1px 柔银珠光彗尾沿纯碳表面平滑流转。',
  'overview.bento.gooeyDesc': '雕塑感炭银 SVG 元球融合，响应实时指针引力。',
  'overview.bento.metalDesc': '发丝级各向异性拉丝钛银、镀铬、曜黑与鎏金圆环。',
  'overview.bento.voiceDesc': '无彩色偏多谐波声纹波形与极坐标环形声环。',
  'overview.bento.revealDesc': '高对比黑白像素矩阵渐进结晶显影。',
  'overview.bento.springTitle': '弹簧曲线与填充滑块',
  'overview.bento.springDesc': '实时阻尼弹簧 SVG 曲线与 32px 硬件填充滑块联动。',
  'overview.bento.tabsTitle': 'Tabs · 零跳动锁高',
  'overview.bento.tabsDesc': 'CSS Grid 1/1 同格占位，面板切换垂直位移严格为 0px。',
  'overview.bento.popoverTitle': 'Popover · 智能锚定',
  'overview.bento.popoverDesc': '容器内聚 top-start 展开、1px 方向箭头与克制关闭键。',
  'overview.bento.comboboxTitle': 'Combobox · 多选标签',
  'overview.bento.comboboxDesc': '分组检索、可移除标签芯片与 12px 视口碰撞避让。',

  'overview.chamber.orbTitle': 'ThinkingOrb · 9 态智能体暗室展台',
  'overview.chamber.orbBadge': 'Canvas 2D',
  'overview.chamber.orbFooter': '离屏与隐藏标签页自动休眠，100% MIT 开源零付费墙。',
  'overview.chamber.beamTitle': 'BorderBeam · 活跃 AI 输入流光',
  'overview.chamber.beamBadge': 'GPU 彗尾',
  'overview.chamber.beamPromptPlaceholder': '让 OpenLinkOS 智能体审计对比度、空间定位或严格 CSP…',
  'overview.chamber.beamPromptRun': '运行审计',
  'overview.chamber.beamLookGlow': '流光',
  'overview.chamber.beamLookDither': '点阵',
  'overview.chamber.beamLookMono': '单色金属',
  'overview.chamber.beamActiveLabel': '激活光束',
  'overview.chamber.beamFooter': '外层柔晕 + 核心高光双层合成；减弱动态下自动静止为静态描边。',
  'overview.chamber.tabsTitle': '三分法导航家族 · 中性抬升滑块',
  'overview.chamber.tabsBadge': '0px 零跳动',
  'overview.chamber.tabsSegLabel': '预览模式',
  'overview.chamber.tabsModeCanvas': '画布',
  'overview.chamber.tabsModeCode': '代码',
  'overview.chamber.tabsModeTokens': '令牌',
  'overview.chamber.tabsNote': '亮/暗双极均采用中性抬升滑块，stabilizeHeight 锁定同级面板高度。',
  'overview.chamber.tabsFooter':
    'SegmentedControl（互斥模式）· Tabs（0px 锁高面板）· NavTabs（路由链接）',
  'overview.chamber.jewelTitle': '6 大 OKLCH 宝石与斯涅尔折射工作台',
  'overview.chamber.jewelBadge': 'AA ≥ 4.5:1',
  'overview.chamber.jewelFooter': '功能状态语义色在切换任意 6 款宝石主色时保持绝对恒定。',

  'overview.hero.statusIsolatedTitle': '独立状态语义色（不受宝石主题影响）',
  'overview.hero.accentStripLabel': '6 款旗舰 OKLCH 液态水晶宝石',
  'overview.hero.resetAccent': '重置',
  'overview.hero.resetAccentAria': '重置主色为深空钴蓝',
  'overview.hero.resolvedFallback': '已解析',

  'overview.section.tokensEyebrow': '实时样式计算桥接',
  'overview.inspector.title': '实时 Token 与材质矩阵',
  'overview.inspector.subtitle':
    '每次切换主题、宝石色或密度后，直接从 documentElement 读取实值色彩、表面层级与圆角变量。',
  'overview.inspector.tokenCol': 'CSS 变量',
  'overview.inspector.valueCol': '实值结果',
  'overview.inspector.groupCol': '层级',
  'overview.inspector.contrastTitle': '光学对比度与密度',
  'overview.inspector.fgOnBg': '正文字色 / 画布底色',
  'overview.inspector.accentOnSolid': '实心主按钮对比度',
  'overview.inspector.controlHeight': '标准控件高度 (--ol-size-control-md)',
  'overview.inspector.passAA': 'AA ≥ 4.5:1',
  'overview.inspector.failAA': 'AA < 4.5:1',

  'overview.section.cvdEyebrow': '视觉无障碍保障',
  'overview.cvd.title': 'Machado 色觉安全 8 序列色板',
  'overview.cvd.subtitle':
    'series-1 跟随当前宝石主色；当冰川天青、曜金赤铜或光学绯红与既有槽位在 OKLab 下 ΔE < 15 冲突时，受影响槽位自动切换为备用池色序。',
  'overview.cvd.modeLabel': '色觉模拟',
  'overview.cvd.normal': '正常视觉',
  'overview.cvd.protanopia': '红色盲',
  'overview.cvd.deuteranopia': '绿色盲',
  'overview.cvd.tritanopia': '蓝色盲',
  'overview.cvd.reserveCerulean':
    '冰川天青冲突保护已触发：series-3 → 靛蓝 (#4f46e5)，series-4 → 玫瑰红 (#a61b5b)',
  'overview.cvd.reserveSolar': '曜金赤铜冲突保护已触发：series-2 → 钴蓝备选，series-8 → 青绿备选',
  'overview.cvd.reserveCrimson': '光学绯红冲突保护已触发：series-4 → 钴蓝备选，series-8 → 青绿备选',
  'overview.cvd.reserveIdle': '标准 8 序列色板生效中（所有色对 ΔE ≥ 15）',

  'overview.section.typeEyebrow': '自托管字体栈',
  'overview.type.title': 'Geist · Geist Mono · Geist ZH',
  'overview.type.subtitle':
    '零外部 CDN 请求。Geist ZH 排除全角中文标点区间，确保中文引号、破折号与省略号保留原生排版度量。',
  'overview.type.latinTitle': 'Geist Sans · 界面排版',
  'overview.type.latinSample':
    'Ephemeral workload certificates issued in 14 ms across 6 edge POPs.',
  'overview.type.monoTitle': 'Geist Mono · 等宽遥测数字',
  'overview.type.monoSample': '99.984% 可用率 · p95 41.8 ms · 1,284,920 请求/分',
  'overview.type.zhTitle': 'Geist ZH · 中西文混排与全角标点',
  'overview.type.zhSample': '“设计系统——边界、省略号……与间隔号·排版” · 开源光学几何节点',

  // Methodology page (/methodology)
  'methodology.eyebrow': 'v5 · 47 篇单一职责原子 HIG · 294 DTCG 令牌 · 纯碳工艺',
  'methodology.h1': '四层原子 HIG 与纯碳硬件设计方法论',
  'methodology.lead':
    '以单一职责四层人机交互指南（docs/hig/ 下 47 篇原子规范与 DESIGN.md）为核心，将零色偏纯碳与纯瓷 5 层硬件倒角、2% 外科强调色克制、浮层空间锚定律、垂直零跳动稳定定律及 5 大实时验证实验室统一为可执行契约。',
  'methodology.jump.hig': '00 四层原子 HIG (47)',
  'methodology.jump.spatial': '01 空间定位与稳定',
  'methodology.jump.axioms': '02 十大公理矩阵',
  'methodology.jump.concentric': '03 同心圆角实验室',
  'methodology.jump.material': '04 材质与折射透镜',
  'methodology.jump.typography': '05 排版与比例实验室',
  'methodology.jump.color': '06 色彩光学矩阵',
  'methodology.jump.kinetics': '07 零延迟动效与遥测',

  'methodology.hig.eyebrow': '单一职责规范体系（47 篇原子规范 · docs/hig/）',
  'methodology.hig.title': '四层原子人机交互指南与 9px 高斯模糊校验法',
  'methodology.hig.subtitle':
    '每一项视觉原子、硬件倒角令牌、空间定位律与组件微规范仅在唯一权威文档中定义，确保工程师与 AI Agent 永不面对冲突规则。',
  'methodology.hig.layer1Title': '第一层 · 五大正交上下文轴',
  'methodology.hig.layer1Desc':
    '宿主形态（独立/嵌入）、纯瓷与纯碳双极、信息密度（紧凑/舒适）、视口与输入方式（375–1440px，精细指针/触控）以及无障碍与多语言（中文、RTL、减弱动态/透明）。',
  'methodology.hig.layer2Title': '第二层 · 九大视觉原子 + 十一大行为原子',
  'methodology.hig.layer2Desc':
    '表面（零色偏纯碳/纯瓷与哑光舞台）、材质、色彩、Medium 500 排版、间距、层级、几何圆角、图标与图像，协同浮层空间定位律、垂直高度稳定律、选择、展开、焦点、动效、反馈、快捷键、响应式、无障碍与双向文本。',
  'methodology.hig.layer3Title': '第三层 · 十七篇组件微规范与 DESIGN.md',
  'methodology.hig.layer3Desc':
    '覆盖全部 62 项源码配方——含 6 大单色物理光学引擎、硬件填充 ScrubSlider、实时 SpringCurve 弹簧曲线与三分法标签家族——并沉淀为可机检 DESIGN.md 根契约。',
  'methodology.hig.layer4Title': '第四层 · 四大组合模式与 9px 高斯模糊测试',
  'methodology.hig.layer4Desc':
    '将页面截图施加 9px 高斯模糊后，全屏应当仅余唯一明确的主操作焦点——杜绝顶栏发蓝光开关、卡片双重玻璃模糊、浮层跨缝踩页脚与切换界面时的垂直地震。',

  'methodology.spatial.eyebrow': 'v4 交互空间第一性原理（placement.md · stability.md）',
  'methodology.spatial.title': '浮层空间锚定理论与垂直空间稳定定律',
  'methodology.spatial.subtitle':
    '以确定性几何公式与三阶 CSS 抗跳架构，彻底终结“凭感觉填方向”的浮层错位以及切换模式/页签时的页面剧烈跳动。',
  'methodology.spatial.placementTitle': '浮层空间锚定理论（Placement Theory）',
  'methodology.spatial.placementDoc': 'docs/hig/behavior/placement.md',
  'methodology.spatial.placement1':
    '容器内聚亲和律：位于宿主容器左 1/3 区的触发器强制 align start、右 1/3 区强制 align end，沿格式塔共同区域向容器内部延展，零沟槽外悬。',
  'methodology.spatial.placement2':
    '余量避缝律：位于卡片底栏或视口底 35% 区域的触发器默认 side top 向上展开，并强制 collisionPadding ≥ 12px 与 flip/shift 自动避让，绝不跨缝压碎页脚。',
  'methodology.spatial.placement3':
    '视觉系留与动作比例律：说明型气泡默认渲染 1px PopoverArrow、保留触发器激活态，且底栏仅右对齐放置紧凑 secondary 关闭按钮（严禁全宽亮蓝主按钮）。',
  'methodology.spatial.stabilityTitle': '垂直空间稳定定律（|ΔY| ≤ 1px）',
  'methodology.spatial.stabilityDoc': 'docs/hig/behavior/stability.md',
  'methodology.spatial.stability1':
    'Tier A · 锁高光学舞台：OpticalChamber 提供 sm 240px / md 340px / lg 420px 锁高档位，搭配桌面端左右分栏 Split Studio 属性轨，切换展品与参数零跳动。',
  'methodology.spatial.stability2':
    'Tier B · CSS Grid 1/1 同格锁高：Tabs stabilizeHeight 与 TabsStableStack 将互斥面板重叠于 1/1 网格单元并挂载 inert + aria-hidden，登录模式与页签切换位移严格为 0px。',
  'methodology.spatial.stability3':
    'Tier C · 预留消息槽与作用域滚动：FormField reserveMessageSpace 静态锁定 16px 校验槽，长源码/规范页签在定高盒内滚动并启用 scrollbar-gutter: stable。',

  'methodology.synth.eyebrow': '权威设计体系研究综述',
  'methodology.synth.title': '双源光学理念，十大严格 CSP 公理',
  'methodology.synth.appleTitle': 'Apple macOS（HIG 与 Liquid Glass）',
  'methodology.synth.apple1':
    '严格区分导航壳与内容层：液态玻璃仅用于悬浮导航与浮层，L2 阅读卡片与数据表始终保持哑光不透明。',
  'methodology.synth.apple2':
    '方向性掠射菲涅耳高光（1px 遮罩 ::before 边框 + ::after 穹顶柔光）与 NSVisualEffectView 语义角色映射。',
  'methodology.synth.apple3':
    'SwiftUI ConcentricRectangle 同心圆角公式（R_outer = R_inner + d）与几何轮廓锁定，杜绝月牙伪影。',
  'methodology.synth.huaweiTitle': '华为 HarmonyOS Design（空间、光学与触感动效）',
  'methodology.synth.huawei1':
    '空间光感物理：135° 方向光与环境光遮蔽取代扁平描边，构筑清晰 Z 轴纵深层级。',
  'methodology.synth.huawei2':
    '材质光学（BlurStyle THIN/REGULAR/THICK）、4dp 谐波基线栅格（--ol-space-1 = 4px）与雪瓷浅灰/哑光暗室 (#78859c) 冷调中性基底。',
  'methodology.synth.huawei3':
    '流体宝石光学（深空钴蓝锚点）与双重力触感弹簧曲线，搭配受控光学展台呈现。',

  // 10-Axiom Matrix
  'methodology.axioms.eyebrow': '规范 v3 · 公理 1 至 10',
  'methodology.axioms.title': '十大光学、动效与双极非对称公理全景矩阵',
  'methodology.axioms.subtitle':
    'Tact 中的每一层表面、圆角、OKLCH 宝石、Metal 合成器图层、直觉手势与暗亮双极材质均严格推导自以下十大公理。',
  'methodology.axiom.1.title': '公理一 · 导航壳与内容层分离及 5 层硬件倒角',
  'methodology.axiom.1.desc':
    'L0 画布（纯碳 #121212 / 纯瓷 #f6f6f6）与 L2 硬件倒角卡片始终保持不透明，以 5 层顶缘受光内阴影替代生硬 1px 灰框，仅对悬浮 Dock 与浮层授予模糊材质。',
  'methodology.axiom.2.title': '公理二 · 数学同心圆角与同心刚体耦合',
  'methodology.axiom.2.desc':
    '强制 R_inner = max(0, R_outer − d) 消除 41.4% 对角挤压误差，球体与准星共享 O(50,50) 圆心，并实施几何轮廓锁定杜绝月牙漏边。',
  'methodology.axiom.3.title': '公理三 · 宝石 OKLCH 光学色域与多层液态水晶',
  'methodology.axiom.3.desc':
    '深空钴蓝、暮光鸢尾、棱镜紫晶、冰川天青、曜金赤铜、光学绯红六大宝石实现 WCAG 2.2 AA 实色、Machado 色觉防护与受控暗室水晶光学。',
  'methodology.axiom.4.title': '公理四 · 视觉光学对齐与几何中心校准',
  'methodology.axiom.4.desc':
    '9 阶 4px 基线字阶（11–48px）配合 :lang(zh) Geist ZH 0em 字距、对称内嵌槽阴影、−2px 图标修剪与 +0.08em 播放三角质心偏置。',
  'methodology.axiom.5.title': '公理五 · 状态切换零位移不变性',
  'methodology.axiom.5.desc':
    '标签与导航恒定 font-weight: 500、固定 h-10 MicroSwitchChip 与纯 GPU translate3d 滑块，确保主题/语言/状态切换保持 CLS ≤ 0.005。',
  'methodology.axiom.6.title': '公理六 · 边界极值与零碰撞退让净空',
  'methodology.axiom.6.desc':
    '胶囊滑块 0% 保留 minCapPx = 32 安全圆帽，gripOpacity 平滑淡出避让图标，0%/100% 触底冲击波、contain: strict 原地读数及复合焦点委派。',
  'methodology.axiom.7.title': '公理七 · 物理真实性与 60/120Hz 渲染解耦',
  'methodology.axiom.7.desc':
    '基于斯涅尔定律计算 96×40 胶囊 SDF 位移折射图（中央平坦 (128,128) + C¹ 光滑弯月倒角），配合预烘焙精灵图、rAF 空闲休眠与 onScrub/onChange 解耦。',
  'methodology.axiom.8.title': '公理八 · 全局合成器预算、局部场与 Metal 法则',
  'methodology.axiom.8.desc':
    'IntersectionObserver 自动休眠、零 left/top/width/height CSS 布局过渡、content-visibility: auto、受控 1x 微尘暗室与五大 Chromium Metal 避坑法则。',
  'methodology.axiom.9.title': '公理九 · 零延迟直觉操控法则（跟手、准确）',
  'methodology.axiom.9.desc':
    '拖拽/擦洗主位置 1:1 同步零滞后：零 Lerp 折射镜、包络分离 cos² 磁吸 Dock、1:1 同心圆帽滑块、缓存 getScreenCTM() + 18 步贝塞尔求逆。',
  'methodology.axiom.10.title': '公理十 · 2% 外科强调色克制与 9px 模糊纪律',
  'methodology.axiom.10.desc':
    '纯碳暗黑（#121212）与纯瓷浅灰（#f6f6f6）将 98% 的导航、滑块、工作室检视器与默认物理引擎保持在零色偏单色态，确保 9px 模糊测试下唯一外科钴蓝主按钮（#006bfc）清晰脱颖。',

  // Playground 1: Concentricity Lab
  'methodology.concentric.eyebrow': '公理二 · 同心圆角几何',
  'methodology.concentric.title': '交互式同心圆角与对角挤压误差实验室',
  'methodology.concentric.subtitle':
    '共享曲率圆心需满足 R_inner = max(0, R_outer − d)。若父子使用相同固定圆角，45° 角平分线方向会产生 41.4% 的视觉挤压误差。',
  'methodology.concentric.rOuterLabel': '外圆角半径 R_outer',
  'methodology.concentric.insetLabel': '内边距 d',
  'methodology.concentric.modeLabel': '同心圆角钳位模式',
  'methodology.concentric.modeStrict': '严格同心 (Strict)',
  'methodology.concentric.modeFloored': '控件下限 (最小 4px)',
  'methodology.concentric.rInnerLabel': '计算内圆角 R_inner',
  'methodology.concentric.pinchLabel': '对角偏差 Δ_diag',
  'methodology.concentric.naivePinchLabel': '等半径挤压误差',
  'methodology.concentric.collapsedBadge': '已收束为 0px（d ≥ R_outer）',
  'methodology.concentric.validBadge': '严格同心匹配（0.00 px 挤压）',
  'methodology.concentric.flooredBadge': '已钳位至 4px 控件柔度下限',
  'methodology.concentric.domProofTitle': '实时 CSS 声明式钩子预览（.ol-concentric-parent）',
  'methodology.concentric.concentricCard': '同心内层容器',
  'methodology.concentric.naiveCard': '错误等圆角内层',
  'methodology.concentric.svgProofTitle': '4× 转角角平分线几何证明图',
  'methodology.concentric.squircleNote':
    '几何轮廓锁定：玻璃宿主、backdrop-filter 区域、::before 菲涅耳遮罩、::after 穹顶高光与焦点光环锁定在同一 border-radius 几何轮廓上，禁止混用未同步继承的异形曲率覆盖。',

  // Playground 2: Material & Lighting Inspector
  'methodology.material.eyebrow': '公理一与七 · 导航玻璃与实体内容层',
  'methodology.material.title': 'L0–L4 材质光学、菲涅耳光照与液态折射透镜检查器',
  'methodology.material.subtitle':
    '在受控光学基底上检验 6 种材质层级，自由拖拽 1:1 斯涅尔定律 LiquidGlassLens 折射镜，切换降透明模拟并校验哑光 L2 与 L3/L4 玻璃的严格分离。',
  'methodology.material.reducedToggle': '模拟降低透明度',
  'methodology.material.stageCaption': '受控光学基底与可拖拽液态折射透镜',
  'methodology.material.lensIdle': '拖动液态折射镜',
  'methodology.material.lensDragging': 'n = 1.52 · 1:1',
  'methodology.material.lensHint': '斯涅尔 SDF（中央零畸变 · C¹ 弯月倒角）',
  'methodology.material.alwaysVisibleTitle':
    '常驻实时导航与浮层玻璃样本（Clear / Regular / Thick）',
  'methodology.material.lightingTitle': '方向性菲涅耳主光模型（135°）',
  'methodology.material.svgKeyLight': '135° 主光',
  'methodology.material.svgSpecularRim': '1px 菲涅耳高光边',
  'methodology.material.antiDoubleBlur':
    '导航壳与内容层严格分离规则：阅读卡片与数据表始终保持 L2 哑光实体，半透明液态玻璃仅用于悬浮导航栏与模态浮层。',
  'methodology.material.tier.L0': 'L0 基础画布',
  'methodology.material.tier.L1': 'L1 内凹光槽',
  'methodology.material.tier.L2': 'L2 哑光实体内容',
  'methodology.material.tier.L3': 'L3 常规导航玻璃',
  'methodology.material.tier.L4': 'L4 模态厚玻璃',
  'methodology.material.tier.Clear': 'Clear 辅助玻璃',
  'methodology.material.desc.L0':
    '零色偏纯中性基底（浅色纯瓷 #f6f6f6 / 深色纯碳 #121212），彻底消除冷蓝偏色。',
  'methodology.material.desc.L1':
    '内凹光学井（#f0f0f0 / #101010）与无边框哑光舞台（#efefef / #171717），柔和内环分离层级。',
  'methodology.material.desc.L2':
    '严格不透明硬件倒角卡片与数据表（浅色 #ffffff / 深色 #181818），5 层顶缘受光内环且零背景模糊。',
  'methodology.material.desc.L3':
    '吸顶顶栏、悬浮岛、菜单与气泡浮层，26px 模糊配合 195% 饱和度增强。',
  'methodology.material.desc.L4': '对话框与命令面板高不透明度模态玻璃（40px 模糊，210% 饱和度）。',
  'methodology.material.desc.Clear':
    '高透辅助材质与 Dock 外壳（16px 模糊，195% 饱和度），仅用于媒体叠加徽章或图标控件。',

  // Playground 3: Typography & Proportions Lab
  'methodology.type.eyebrow': '公理四 · 光学对齐与排版比例',
  'methodology.type.title': '4px 基线字阶与光学控件比例实验室',
  'methodology.type.subtitle':
    '9 阶字号行高严格对齐 4px 栅格；可切换 :lang(zh) 字距归零、非对称 Px/Py 留白、2px 前置图标微调与 0.08em 质心偏置。',
  'methodology.type.langLabel': '排版字距语言',
  'methodology.type.langToggleEn': '英文 (en · −0.011em)',
  'methodology.type.langToggleZh': '中文 (:lang(zh) · 0em)',
  'methodology.type.sampleHeadingEn': 'Precision Spatial Illumination & Concentricity',
  'methodology.type.sampleBodyEn':
    'Display headlines opt into tight negative tracking (−0.011em) while body prose uses 1.75 line-height for effortless scanning.',
  'methodology.type.sampleHeadingZh': '空间光感秩序与同心圆角几何系统',
  'methodology.type.sampleBodyZh':
    '中文环境下自动切换 Geist ZH 字体栈，并将 --ol-tracking-tight 归零至 0em，避免汉字横向挤压；长文行高锁定 1.75。',
  'methodology.type.paddingTitle': '非对称控件内边距（Px / Py ∈ [1.6, 2.0]）',
  'methodology.type.symmetricBtn': '等距 8px 留白',
  'methodology.type.asymmetricBtn': '光学 14px × 8px',
  'methodology.type.trimToggle': '启用前置图标 2px 光学微调',
  'methodology.type.playTitle': '0.08em 三角字形质心偏置',
  'methodology.type.playRaw': '几何外框居中',
  'methodology.type.playOptical': '光学 .ol-optical-play',
  'methodology.type.targetFloor': 'WCAG 2.5.8 最小触控目标下限：24px (--ol-size-target-min)',
  'methodology.type.colStep': '阶梯',
  'methodology.type.colSizeLeading': '字号 / 行高',
  'methodology.type.colRatio': '行高比',
  'methodology.type.colSpecimen': '排版样本',
  'methodology.type.specimenText': '光学 4px 基线栅格',

  // Playground 4: Color Optics & WCAG Matrix
  'methodology.color.eyebrow': '公理三 · 纯碳暗黑、纯瓷浅灰与 6 大宝石 OKLCH',
  'methodology.color.title': '零色偏中性色阶、6 款宝石主色与 WCAG AA 矩阵',
  'methodology.color.subtitle':
    '纯无彩中性色标（#808080，OKLCH C = 0）衔接纯瓷浅灰（#f6f6f6）与纯碳暗黑（#121212），搭配 6 款 OKLCH 宝石色（2% 外科克制），全量校验 WCAG 2.2 AA 与 Machado 色觉区分度。',
  'methodology.color.slateTitle': '纯瓷浅灰 & 纯碳暗黑 12 阶零色偏中性色标',
  'methodology.color.accentsTitle': '切换当前 6 大 OKLCH 宝石主题',
  'methodology.color.contrastTitle': '实时 Token 对比度审计',
  'methodology.color.cvdTitle': 'Machado CVD 8 序列图表色板校验',

  // Playground 5: Kinetic & Zero-Lag Telemetry Lab (Axioms 5-9)
  'methodology.kinetics.eyebrow': '公理五至九 · 零位移、零延迟与 Metal 安全原语',
  'methodology.kinetics.title': '零延迟动效、CTM 遥测擦洗与磁吸 Dock 实验室',
  'methodology.kinetics.subtitle':
    '实测 1:1 跟手胶囊滑块与 0%/100% 安全圆帽退让、中性 SegmentedControl、CTM 锁定 SVG 遥测以及包络分离的 cos² 磁吸 Dock。',
  'methodology.kinetics.sliderLabel': '菲涅耳高光增益（安全圆帽 32px）',
  'methodology.kinetics.tabsLabel': '工艺模式切换',
  'methodology.kinetics.tabLiquid': '液态',
  'methodology.kinetics.tabSpatial': '空间',
  'methodology.kinetics.tabVelocity': '极速',
  'methodology.kinetics.wakeToggle': '触控星光尾迹特效',
  'methodology.kinetics.telemetryTitle': 'CTM 锁定光学遥测曲线',
  'methodology.kinetics.telemetrySub': '18 步三次贝塞尔二分求逆 · 零 LayoutSVG 重算',
  'methodology.kinetics.statusSync': '120Hz 已同步',
  'methodology.kinetics.statusSpec': 'CTM 逆矩阵',
  'methodology.kinetics.dockAria': '光学工艺工作区 Dock',
  'methodology.kinetics.dockLabel': '零相位滞后 cos² 磁吸 Dock（当前：{name}）',
  'methodology.kinetics.dockItem.optics': '光学材质',
  'methodology.kinetics.dockItem.concentric': '同心几何',
  'methodology.kinetics.dockItem.telemetry': '遥测曲线',
  'methodology.kinetics.dockItem.kinetics': '零延迟动效',
  'methodology.kinetics.dockItem.csp': '严格 CSP',

  // Accessibility Media Matrix
  'methodology.a11y.eyebrow': '触感动效与纯 CSS 无障碍媒体矩阵',
  'methodology.a11y.title': '零样式注入无障碍契约 + rAF 自动休眠',
  'methodology.a11y.reducedTransparency':
    'prefers-reduced-transparency：将 L3/L4 与 Clear 玻璃退化为不透明实体表面与强对比边框，并关闭 backdrop-filter。',
  'methodology.a11y.reducedMotion':
    'prefers-reduced-motion：将过渡与动画时长压缩至 0.01ms，抑制弹簧过冲，并自动休眠 rAF 微尘、状态球与流光循环。',
  'methodology.a11y.contrastMore':
    'prefers-contrast: more：将边框宽度提升至 2px，并强化细线分割至输入控件边框对比度。',
  'methodology.a11y.forcedColors':
    'forced-colors: active：清除镜面阴影与玻璃滤镜，应用高对比 CanvasText / Highlight 系统轮廓。',

  // Workbench page (/workbench)
  'workbench.eyebrow': '哑光实体 L2 遥测与运维控制台',
  'workbench.h1': '运维工作台',
  'workbench.lead':
    '高信噪比哑光 L2 运维控制台：Canvas 实时遥测曲线、CTM 锁定延迟擦洗器、键盘可达的心跳时间轴、高密度可排序服务表与抽屉处置流。',
  'workbench.kpi.servicesUp': '正常服务数',
  'workbench.kpi.servicesUpHint': '覆盖全球 4 个边缘节点',
  'workbench.kpi.incidents': '降级 / 维护中',
  'workbench.kpi.incidentsHint': '2 项状态正在持续观测',
  'workbench.kpi.p95': '全局 P95 延迟',
  'workbench.kpi.p95Hint': 'SLO 目标 < 65 ms',
  'workbench.kpi.certs': '24h 工作负载证书签发',
  'workbench.kpi.certsHint': '5 分钟短效工作负载 CA 凭证',

  'workbench.chart.title': '边缘延迟遥测',
  'workbench.chart.subtitle':
    '通过 getComputedStyle 桥接的 HiDPI Canvas，随主题与宝石主色实时重绘。',
  'workbench.chart.aria': '边缘遥测折线图',
  'workbench.chart.rangeLabel': '遥测时间窗口',
  'workbench.chart.range.15m': '15 分钟',
  'workbench.chart.range.1h': '1 小时',
  'workbench.chart.range.24h': '24 小时',
  'workbench.chart.series.gateway': '网关 P95',
  'workbench.chart.series.probe': '拨测 RTT',
  'workbench.chart.series.signer': 'CA 签发耗时',
  'workbench.telemetry.title': '120Hz 光学帧预算与 P95 擦洗器',
  'workbench.telemetry.subtitle': '悬停或拖动精准读取三次贝塞尔曲线坐标，零 Blink LayoutSVG 重算。',
  'workbench.telemetry.statusSync': '已同步',
  'workbench.telemetry.statusSpec': 'L2 哑光',

  'workbench.hb.title': '多地域心跳时间轴',
  'workbench.hb.subtitle': '聚焦心跳条后按 ← / → 键逐点检查拨测详情。',
  'workbench.hb.uptimeLabel': '可用率',

  'workbench.table.title': '受监控服务清单',
  'workbench.table.stableBadge': '页脚 0px 位移',
  'workbench.table.search': '筛选服务或区域...',
  'workbench.table.bulkToggle': '批量选择',
  'workbench.table.filterLabel': '按服务状态筛选',
  'workbench.table.filter.all': '全部',
  'workbench.table.filter.up': '正常',
  'workbench.table.filter.degraded': '降级',
  'workbench.table.filter.down': '故障',
  'workbench.table.filter.maintenance': '维护中',
  'workbench.table.col.service': '服务名称',
  'workbench.table.col.status': '状态',
  'workbench.table.col.region': '区域',
  'workbench.table.col.uptime': '可用率',
  'workbench.table.col.latency': 'P95 延迟',
  'workbench.table.col.lastCheck': '最近检测',
  'workbench.table.empty': '当前筛选条件下暂无监控项。',
  'workbench.table.selected': '项已选择',
  'workbench.table.bulkRestart': '批量重启拨测',
  'workbench.table.bulkRestartDone': '已为所选监控项下发拨测重启任务。',
  'workbench.table.selectAll': '全选当前页监控项',
  'workbench.table.selectRow': '选择',
  'workbench.table.sortBy': '排序字段',
  'workbench.table.sortAsc': '升序',
  'workbench.table.sortDesc': '降序',
  'workbench.table.sortDirection': '切换排序方向',
  'workbench.table.prev': '上一页',
  'workbench.table.next': '下一页',

  'workbench.drawer.title': '监控节点详情',
  'workbench.drawer.close': '关闭监控详情抽屉',
  'workbench.drawer.endpoint': '探测端点',
  'workbench.drawer.region': '部署区域',
  'workbench.drawer.uptime': '30 日可用率',
  'workbench.drawer.latency': 'P95 延迟',
  'workbench.drawer.history': '近期拨测心跳',
  'workbench.drawer.incidents': '近期事件记录',
  'workbench.drawer.restartBtn': '重启探测',
  'workbench.drawer.archiveBtn': '归档监控',
  'workbench.confirm.restartTitle': '确认重启合成拨测任务？',
  'workbench.confirm.restartDesc': '将立即重置边缘拨测节点并清空退避计数器。',
  'workbench.confirm.archiveTitle': '确认归档此监控项？',
  'workbench.confirm.archiveDesc': '历史遥测数据会保留，告警推送将暂停直至重新启用。',
  'workbench.confirm.confirm': '确认',
  'workbench.confirm.cancel': '取消',
  'workbench.toast.restarted': '拨测工作节点已成功重启',
  'workbench.toast.archived': '监控项已移至归档状态',

  // Patterns page (/patterns)
  'patterns.badge.strictCsp': "严格 CSP · style-src 'self'",
  'patterns.h1': '认证、凭据库与浮层模式',
  'patterns.lead':
    '可直接复用的应用级交互范式：中性 SegmentedControl 与 OtpInput 驱动的分屏登录、基于 DescriptionList 与下划线 Tabs 的三栏凭据库，以及零内联样式 Base UI 浮层沙盒。',

  'patterns.auth.sectionTitle': '分屏认证与双因素验证',
  'patterns.auth.stableNote': 'CSS Grid 1/1 同格锁高 + 预留校验槽 · 切换零垂直位移',
  'patterns.auth.badge': '零信任访问',
  'patterns.auth.panelTitle': '统一边缘可观测性与短效工作负载接入',
  'patterns.auth.panelDesc':
    '左侧受控暗室品牌面板配对右侧哑光表单，确保“登录”成为全区域唯一视觉主焦点。',
  'patterns.auth.feat1': '10 秒级多地域合成拨测与状态订阅',
  'patterns.auth.feat2': '5 分钟短效 SSH 证书与硬件 Passkey',
  'patterns.auth.feat3': '原生支持 MCP 与 OAuth 2.1 细粒度服务令牌',
  'patterns.auth.docsAction': '查看 CSP 策略',
  'patterns.auth.docsToast': '已强制启用严格 CSP：style-src self, script-src self',
  'patterns.auth.formTitle': '登录工作区',
  'patterns.auth.formSub': '使用组织单点登录凭证或 6 位双因素动态验证码。',
  'patterns.auth.modeLabel': '认证方式',
  'patterns.auth.tabPassword': '密码登录',
  'patterns.auth.tabPasskey': '通行密钥与 2FA',
  'patterns.auth.emailLabel': '工作邮箱或账号',
  'patterns.auth.emailPlaceholder': 'operator@example.dev',
  'patterns.auth.passwordLabel': '登录密码',
  'patterns.auth.otpLabel': '6 位动态验证码',
  'patterns.auth.otpNoticeTitle': '已就绪：硬件密钥与 TOTP 验证',
  'patterns.auth.otpNoticeDesc':
    '可直接将 6 位验证码整码粘贴至首格，或轻触已绑定的安全密钥完成验证。',
  'patterns.auth.remember': '12 小时内信任此设备',
  'patterns.auth.submit': '登录',
  'patterns.auth.errRequired': '请输入账号与验证凭据。',
  'patterns.auth.errOtpLength': '请输入完整的 6 位动态验证码。',
  'patterns.auth.toastSuccess': '会话认证校验通过（演示模式）',

  'patterns.vault.sectionTitle': '三栏凭据库工作区',
  'patterns.vault.stableNote': 'stabilizeHeight 标签锁高 · 切换零跳动',
  'patterns.vault.searchPlaceholder': '搜索目录与凭据...',
  'patterns.vault.treeAria': '凭据目录树',
  'patterns.vault.emptyTree': '未找到匹配的凭据目录。',
  'patterns.vault.itemsHeading': '凭据列表',
  'patterns.vault.emptyItems': '当前检索条件下暂无凭据。',
  'patterns.vault.emptyInspector': '请选择一条凭据或调整检索条件以查看详情。',
  'patterns.vault.detailHeading': '凭据详情检查器',
  'patterns.vault.tabDetails': '凭据详情',
  'patterns.vault.tabPolicy': '轮换与审计',
  'patterns.vault.field.folder': '所属分组',
  'patterns.vault.field.host': '目标主机',
  'patterns.vault.field.fingerprint': '密钥指纹',
  'patterns.vault.field.rotated': '最近轮换',
  'patterns.vault.field.rotationWindow': '轮换策略',
  'patterns.vault.field.secret': '密钥明文',
  'patterns.vault.policyTitle': '零中断自动密钥轮换',
  'patterns.vault.policyDesc':
    '双密钥重叠期可保持边缘工作节点 15 分钟无感切换，旧叶凭证到期自动吊销。',
  'patterns.vault.reveal': '显示',
  'patterns.vault.hide': '隐藏',
  'patterns.vault.copySecret': '复制密钥',
  'patterns.vault.copiedSecret': '密钥已复制（30 秒后自动清空剪贴板）',

  'patterns.csp.sectionTitle': '严格 CSP 浮层沙盒',
  'patterns.csp.subtitle':
    '所有 Base UI 浮层均运行在 <OpenLinkOSCSPProvider disableStyleElements> 下，零 <style> 注入。',
  'patterns.csp.alertTitle': "当前 CSP 契约：style-src 'self'; script-src 'self'",
  'patterns.csp.alertDesc': '所有浮层、菜单、提示与动效均基于静态 CSS 类与 data-* 状态属性驱动。',
  'patterns.csp.cliTitle': '安装 Registry 源码配方',
  'patterns.csp.copyCli': '复制命令',
  'patterns.csp.copiedCli': '已复制 shadcn 安装命令',
  'patterns.csp.popoverBtn': '打开气泡卡片',
  'patterns.csp.popoverTitle': 'CSP 响应头校验',
  'patterns.csp.popoverDesc': '全站严格禁止 unsafe-inline 样式与内联脚本。',
  'patterns.csp.popoverClose': '关闭',
  'patterns.csp.placementRationale':
    '选位依据（placement.md）：底栏左侧触发器采用 side top + align start + 1px 方向箭头与 12px 碰撞边距，向卡片内部展开并彻底避让页脚，底栏仅放紧凑次级关闭键。',
  'patterns.csp.menuBtn': '操作菜单',
  'patterns.csp.menuGroup': '工作区操作',
  'patterns.csp.menuItem1': '轮换 API 密钥',
  'patterns.csp.menuItem2': '导出审计日志',
  'patterns.csp.menuDanger': '吊销会话',
  'patterns.csp.menuTriggered': '已触发菜单操作',
  'patterns.csp.tooltipBtn': '悬停 / 聚焦提示',
  'patterns.csp.tooltipText': '纯 CSSOM 定位，不向 DOM 注入任何 <style> 标签',
  'patterns.csp.switchLabel': '强制校验严格 CSP 遥测',

  // Registry page (/registry)
  'registry.eyebrow': 'v5 无边工作室 · 62 项开源组件 · 切换零垂直跳动',
  'registry.h1': '组件工作室',
  'registry.lead':
    '从 /r/registry.json 实时拉取全部 62 项 shadcn 协议组件，配备硬件填充滑块与 0px 零跳动舞台。',
  'registry.searchPlaceholder': '筛选 62 项组件...',
  'registry.cat.all': '全部 (62)',
  'registry.cat.foundations': '基础底座',
  'registry.cat.forms': '表单控件',
  'registry.cat.navigation': '导航切换',
  'registry.cat.overlays': '浮层反馈',
  'registry.cat.data': '数据壳层',
  'registry.cat.optical': 'AI 与物理特效',
  'registry.itemsLoaded': '{count} 项组件',
  'registry.empty': '未找到匹配的组件。',
  'registry.copyPrompt': '复制提示词',
  'registry.copiedPrompt': '已复制',
  'registry.copiedPromptToast': '已复制 Agent 提示词（含安装命令、实时 JSX 与 docs/hig 约束）',
  'registry.installLabel': '通过 shadcn CLI 安装',
  'registry.copyCmd': '复制',
  'registry.copiedCmd': '已复制安装命令',
  'registry.deps': '外部 NPM 依赖',
  'registry.regDeps': '配方内部依赖',
  'registry.noDeps': '无',
  'registry.tabPreview': '预览',
  'registry.tabInstall': '安装',
  'registry.tabSource': '源码',
  'registry.tabSpec': '规范',
  'registry.sourceViewCode': '组件源码',
  'registry.sourceViewManifest': '清单 JSON',
  'registry.playgroundControls': '检视器',
  'registry.playgroundInspector': '检视器',
  'registry.playgroundStageTone': '舞台极性',
  'registry.playgroundDirectHint':
    '可直接在左侧锁高 380px 哑光舞台中交互调试；切换任意组件、参数或页签均保持 0px 垂直跳动。',
  'registry.syncedJsx': '调用代码',
  'registry.specDocLabel': '权威 HIG 规范文档',
  'registry.specWhenToUse': '适用场景',
  'registry.specAvoid': '避免反模式',
  'registry.specContracts': '工程硬性契约',
  'registry.filePath': '源码路径',
  'registry.fileTarget': '安装目标路径',
  'registry.fileSize': '体积',
  'registry.lines': '行',
  'registry.loading': '正在拉取实时配方清单...',
  'registry.loadingSource': '正在加载 /r/*.json 源码配方...',
  'registry.loadingManifest': '正在加载 /r/*.json 清单...',
  'registry.error': '无法加载组件配方清单。',
  'registry.unavailable': '配方清单不可用',
  'registry.detailError': '无法加载组件源码配方详情。',
  'registry.preview.sampleBtn': '发布灰度实例',
  'registry.preview.btnSecondary': '次要操作',
  'registry.preview.btnSoft': '柔和操作',
  'registry.preview.btnOutline': '描边操作',
  'registry.preview.btnDanger': '危险操作',
  'registry.preview.badgeLive': '实时',
  'registry.preview.edgeUptime': '边缘节点在线率',
  'registry.preview.selectAria': '预览区域',
  'registry.preview.heartbeatAria': '配方预览心跳',
  'registry.preview.treeAria': '预览目录树',
  'registry.preview.chartAria': '配方图表预览',
  'registry.preview.sampleToast': '组件配方预览通知已触发！',
  'registry.preview.sampleDialogBtn': '打开确认弹窗',
  'registry.preview.sampleDialogTitle': '确认发布灰度实例？',
  'registry.preview.sampleDialogDesc': '将把 10% 的边缘流量切换至预览集群。',
  'registry.preview.sampleDrawerBtn': '打开侧滑抽屉',
  'registry.preview.sampleDrawerTitle': '边缘节点诊断面板',
  'registry.preview.sampleDrawerDesc': '当前预览运行于 OpenLinkOSCSPProvider 严格 CSP 容器内。',
  'registry.preview.sampleInputLabel': '集群标识符',
  'registry.preview.cardTitle': '哑光实体 L2 卡片容器',
  'registry.preview.cardDesc': '发丝级结构边框与零背景模糊，保障极佳阅读信噪比。',
  'registry.preview.tabA': '概览',
  'registry.preview.tabB': '指标',
  'registry.preview.tabC': '令牌',
  'registry.preview.paletteBtn': '打开命令面板',
  'registry.preview.styleWell': 'L1 凹槽',
  'registry.preview.styleCard': 'L2 哑光卡片',
  'registry.preview.styleGlass': 'L3 导航玻璃',
  'registry.preview.cspReady': 'disableStyleElements = true · 0 运行时 <style>',
  'registry.preview.pointerTitle': '96px 局域菲涅耳光场',
  'registry.preview.pointerDesc': '移动指针以实时照亮面板边缘 --px / --py 高光。',
  'registry.preview.sliderLabel': '光学高光增益',
  'registry.preview.slidingTabsAria': '滑动玻璃标签',
  'registry.preview.microSwitch': '零位移硬件同步',
  'registry.preview.dustLabel': '受控暗室大气微尘场（40 颗微粒）',
  'registry.preview.jewelHint': '点击任意液态水晶宝石球切换高亮',

  // Playground control labels
  'pg.state': '状态',
  'pg.size': '尺寸',
  'pg.jewel': '宝石主色',
  'pg.chamber': '暗室展台',
  'pg.cursorGravity': '指针引力',
  'pg.family': '运动家族',
  'pg.look': '光学外观',
  'pg.speed': '速率',
  'pg.tone': '语义色',
  'pg.active': '激活',
  'pg.variant': '变体',
  'pg.loading': '加载态',
  'pg.shape': '形状',
  'pg.thickness': '环宽',
  'pg.preset': '预设编排',
  'pg.intensity': '强度',
  'pg.interactive': '指针交互',
  'pg.replay': '重播',
  'pg.side': '展开方向',
  'pg.align': '对齐边',
  'pg.showArrow': '方向箭头',
  'pg.stabilizeHeight': '高度锁定 (0px)',
  'pg.multiple': '多选芯片',
  'pg.clearable': '一键清空',
  'pg.reserveSpace': '预留校验槽',
  'pg.simulateError': '模拟错误态',
  'pg.height': '锁定高度',
  'pg.equalWidth': '等宽分布',
  'pg.indeterminate': '不定进度',
  'pg.digits': '位数',
  'pg.separator': '分隔符',
  'pg.on': '开启',
  'pg.off': '关闭',
  'pg.pause': '暂停',
  'pg.resume': '继续',
  'pg.monochrome': '单色',
  'pg.accent': '宝石色',
  'pg.mode': '模式',
  'pg.modeTime': '时间',
  'pg.modePhysics': '物理',
  'pg.bounce': '回弹',
  'pg.duration': '时长',
  'pg.stiffness': '刚度',
  'pg.damping': '阻尼',
  'pg.mass': '质量',
  'pg.ticks': '刻度数',
  'pg.step': '步进',
  'pg.disabled': '禁用态',
  'pg.showGrid': '网格线',
  'pg.presets': '预设',
  'pg.presetSnappy': '利落',
  'pg.presetBouncy': '回弹',
  'pg.presetSmooth': '顺滑',
  'pg.orb.idle': '待命',
  'pg.orb.listening': '聆听',
  'pg.orb.thinking': '思考',
  'pg.orb.planning': '规划',
  'pg.orb.searching': '检索',
  'pg.orb.tool-calling': '工具',
  'pg.orb.streaming': '流式',
  'pg.orb.waiting-approval': '审批',
  'pg.orb.done': '完成',
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDateTime: (date: Date, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLocale(): Locale {
  if (typeof document !== 'undefined') {
    const htmlLang = document.documentElement.getAttribute('lang');
    if (htmlLang?.toLowerCase().startsWith('zh')) return 'zh-CN';
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'zh-CN' || saved === 'en') return saved;
    } catch {
      // Ignore storage access errors
    }
  }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', locale);
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, locale);
      } catch {
        // Ignore storage access errors
      }
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', next);
    }
    setLocaleState(next);
  }, []);

  const t = useCallback(
    (key: MessageKey): string => {
      const dict = locale === 'zh-CN' ? ZH_MESSAGES : EN_MESSAGES;
      return dict[key];
    },
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale, options).format(value),
    [locale],
  );

  const formatDateTime = useCallback(
    (date: Date, options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, options).format(date),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t, formatNumber, formatDateTime }),
    [locale, setLocale, t, formatNumber, formatDateTime],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
