# Tact

> **Tact by OpenLinkOS** — 纯碳硬件质感设计系统与交互式组件工作室（[tact.openlinkos.com](https://tact.openlinkos.com)）

**面向 React 19、`@base-ui/react`、Tailwind CSS v4 与严格 CSP Web 应用的 100% MIT 开源双极纯碳硬件与纯瓷设计系统——内置 294 枚 W3C DTCG 2025.10 零色偏 OKLCH 令牌、62 项 shadcn 兼容组件注册表（含硬件填充滑块 `ScrubSlider`、实时弹簧曲线器 `SpringCurve` 及 6 款单色原生 HiDPI Canvas 2D / SVG 物理引擎）、47 份四层原子化 HIG，以及自动化 Strict CSP、空间定位与 `0px` 垂直高度稳定 CI 门禁。**

[![npm: tact-tokens](https://img.shields.io/npm/v/@openlinkos/tact-tokens?label=%40openlinkos%2Ftact-tokens)](https://www.npmjs.com/package/@openlinkos/tact-tokens) [![CI](https://github.com/openlinkos/tact/actions/workflows/ci.yml/badge.svg)](https://github.com/openlinkos/tact/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[English](README.md) | 简体中文

---

## Tact 核心设计支柱

**Tact** 融合**零色偏纯碳/纯瓷硬件工艺**（`libraries.dev`、`Paper Shaders`、`Transitions.dev`、`DialKit`、`Skiper UI`、`SmoothUI`）、**5 层顶光无边框倒角**、**2% 外科强调克制律**、**形式化空间锚定与垂直稳定定律**、**单色高分屏 Canvas 2D / SVG 物理渲染引擎**与 **W3C DTCG 2025.10 感知色彩工程**，并通过静态工艺门禁、严格 CSP Chromium 运行时测试、垂直稳定与浮层内聚 E2E 门禁，以及 `/benchmark` 黄金基准切片（`test/e2e/perf-benchmark.py`）持续机检守卫：

- **100% 零色偏纯碳与纯瓷基底（`OKLCH C = 0.000`）**：**纯碳暗底（Pure-Carbon Dark）**彻底清除冷蓝石板偏色（`#101010` 凹陷光学井与输入槽、`#121212` L0 画布、`#171717` L1 哑光舞台与代码块、`#181818` L2 硬件倒角卡片 / `#1c1c1c` 悬停、`#1b1b1b` L3 工作室检视器、`#202020` L4 浮层基座、`#2a2a2a` 实心触感胶囊），对称匹配**纯瓷浅底（Pure-Ceramic Light）**（`#f6f6f6` L0 画布、`#efefef` L1 舞台、`#f0f0f0` 光学井、`#ffffff` L2 卡片与 L4 浮层、`#f8f8f8` L3 检视器、`#ebebeb` 实心胶囊）。
- **5 层顶光无边框硬件倒角与 Medium `500` 编辑排版**：卡片（`.ol-bezel-card`、`.ol-surface-card`）、同心 `24px / 14px` 双倒角标本、检视器（`.ol-inspector-panel`）、浮层（`.ol-floating-surface`）与全胶囊控件默认 `border: 0`，依托 5 层受光内环（`--ol-shadow-bezel-outer`、`--ol-shadow-bezel-inner`、`--ol-shadow-pill`、`--ol-shadow-pill-active`、`--ol-shadow-inspector`、`--ol-shadow-floating`）自然分层，配克制 Medium `500` 标题与完整 `@media (forced-colors: active)` 实体边回退。
- **2% 外科强调律与 294 枚 W3C DTCG 2025.10 令牌**：6 款满足 WCAG 2.2 AA（`>= 4.5:1`）的 OKLCH 宝石主色，以**外科钴蓝（Surgical Cobalt `#006bfc`）**（距 `#0071fc` 仅 `ΔE 1.43`，白字对比度 `4.66:1`）为默认，搭配 `iris`、`amethyst`、`cerulean`、`solar`、`crimson` 及半透明 `--ol-accent-tint-bg` / `--ol-accent-tint-fg` 顶栏胶囊、10 阶零色偏 `Gray-Alpha` 中性透明度、Machado (2009) 色觉障碍 $\Delta E$ 校验的 8 组图表色阶与显式明暗级联（零 `light-dark()`）。
- **62 项生产级组件、硬件 `ScrubSlider`、`SpringCurve` 与单色物理引擎**：严格拆分三路标签家族（支持 `stabilizeHeight` 的 `Tabs`、全胶囊 `SegmentedControl`、`NavTabs`），升级 `Button`（全胶囊默认与 `subtle`/`tinted` 变体）、`Card`、`Popover`/`Menu`/`Tooltip`/`Select`/`Combobox` 与 `FormField`（`reserveMessageSpace`），新增 32px 严格 CSP SVG 硬件填充滑块 **`Slider` / `ScrubSlider`** 与 **`DialKit` 级阻尼弹簧曲线器 `SpringCurve`**（`Time`/`Physics` 双模式），并在无网格零水印的 `OpticalChamber` 内交付 **100% MIT 开源单色银白/钛银/黑曜石墨物理引擎**（`ThinkingOrb`、1px 珠光 `BorderBeam`、黑曜银 `LiquidGooey`、发丝拉丝 `MetalRing`、无彩声波 `VoiceWave`、银盐像素 `ImageReveal`）。
- **空间锚定理论与垂直空间稳定定律（`|ΔY| <= 1px`）**：所有锚定浮层服从 [`docs/hig/behavior/placement.md`](docs/hig/behavior/placement.md)（容器内聚亲和 `align="start"`/`"end"`、避缝翻转 `side="top"`、`collisionPadding >= 12px` 与 `flip`/`shift`、1px `PopoverArrow`/`TooltipArrow` 视觉系留、`[data-popup-open]` 及紧凑右对齐 `PopoverFooter`）；所有交互切换服从 [`docs/hig/behavior/stability.md`](docs/hig/behavior/stability.md)（锁高哑光 Studio 舞台、`Tabs` `stabilizeHeight` / `TabsStableStack` CSS Grid `1 / 1` + `inert` 及 `FormField` `reserveMessageSpace`）。
- **严格壳层/内容材质分界与无边框 `libraries.dev` × `DialKit` Studio**：内容层（`.ol-surface-card`、`.ol-bezel-card`、`DataTable`、表单、侧栏）严格不透明（`backdrop-filter: none`，零菲涅耳伪元素）；悬浮 Chrome 与底部可选 Web Audio 12ms 机械微声效浮动 Dock（`.ol-dock-floating`，默认静音关闭）均具备完整 `prefers-reduced-transparency` 实底回退。
- **四层原子化 HIG（47 份规范）与严格 CSP CI 门禁**：[`docs/hig/`](docs/hig/README.md) 收录 47 份单一职责原子规范（5 条语境轴、9 项视觉原子、11 项行为原子、17 份组件微观契约含 `slider.md` 与 `spring-curve.md`、4 组组合推导示例），由根目录 [`DESIGN.md`](DESIGN.md)（`npx @google/design.md lint DESIGN.md`）锚定。零 JSX `style={{}}`、零 `<style>` 注入（`<OpenLinkOSCSPProvider disableStyleElements={true}>`）、`openlinkos.css` 零原始颜色字面量与零布局过渡，配全链路自动化 Chromium 门禁。

---

## 包与应用总览

| 包 / 应用 | 说明 | 文档 |
|---|---|---|
| `@openlinkos/tact-tokens` | **294 枚 W3C DTCG 2025.10 令牌**（10 个源文件，完整保留 203 个基线 `--ol-*` 别名）、精简显式级联 CSS（约 `77.8 KiB` / `79.7 KB`、约 `1,367` 行；零 `light-dark()`、零 `@scope` 膨胀）、零色偏纯碳（`#121212`–`#2a2a2a`）与纯瓷（`#f6f6f6`–`#ffffff`）基底、5 层硬件倒角影、外科钴蓝（`#006bfc`）6 宝石 OKLCH 与 `--ol-accent-tint-*`、Tailwind v4 `@theme inline` 与自托管 Geist 字体 | [包说明](packages/tokens/README.md) |
| `@openlinkos/tact-registry` | **62 项** shadcn 兼容 React 19 + `@base-ui/react` + Tailwind v4 组件注册表（4 项核心基础 + 三路标签家族含 `stabilizeHeight` + 19 项经典 UI/复合组件 + 18 项 P0 生产原语 + 全新严格 CSP SVG **`Slider`/`ScrubSlider`** 与 **`SpringCurve`** + 无网格 `OpticalChamber` 及 **6 款单色原生 HiDPI Canvas 2D / SVG 物理引擎** `ThinkingOrb`/`BorderBeam`/`LiquidGooey`/`MetalRing`/`VoiceWave`/`ImageReveal` + 9 项严格 CSP 120Hz 光学动效原语）及零硬编码 `openlinkos.css` | [包说明](packages/registry/README.md) |
| `@openlinkos/tact-showcase` | 中英双语（`en` / `zh-CN`）**无边框 `libraries.dev` × `DialKit` Studio 展厅**，覆盖 **6 大路由**（`/`、`/methodology`、`/workbench`、`/patterns`、`/registry`、`/benchmark`），含透明无底边 `68px` 顶栏、浮动底部可选 Web Audio 触感微声效工具 Dock（`.ol-dock-floating`）、62 项锁高分栏实时交互 Studio、内聚避缝 `/patterns` 浮层与一键 `Copy prompt` | [`apps/showcase`](apps/showcase) |

---

## 文档导航

- **机读设计契约**：[`DESIGN.md`](DESIGN.md)（通过 `npx @google/design.md lint DESIGN.md` 校验）
- **四层原子化 HIG（47 份规范）**：[Tact 原子化人机界面规范（`docs/hig/`）](docs/hig/README.md)——含[浮层空间定位理论（`placement.md`）](docs/hig/behavior/placement.md)、[空间高度稳定定律（`stability.md`）](docs/hig/behavior/stability.md)、[硬件填充滑块（`slider.md`）](docs/hig/components/slider.md)与[阻尼弹簧曲线器（`spring-curve.md`）](docs/hig/components/spring-curve.md)
- **光学设计方法论**：[光学、动效与双极非对称设计方法论（10 大公理 · 简体中文）](docs/methodology/optical-design-methodology.zh-CN.md)（[English](docs/methodology/optical-design-methodology.md)）
- **快速上手**：[安装指南、Tailwind v4、62 项组件注册表、CSP Provider 与主题切换](docs/getting-started.md)
- **系统架构**：[Monorepo 边界、294 枚令牌管线、62 项注册表与自动化工艺门禁](docs/architecture.md)
- **CSP 与无障碍**：[`STRICT_CSP` 与 `BENCHMARK_CSP` 边界、Metal 合成器安全、WCAG 2.2 AA 与媒体回退](docs/csp-and-accessibility.md)
- **贡献指南**：[开发流程、工程不变量与提交规范](CONTRIBUTING.md)

---

## 快速开始

安装 `@openlinkos/tact-tokens` 并引入字体、令牌、Tailwind v4 预设与注册表样式：

```bash
pnpm add @openlinkos/tact-tokens
```

```css
@import "tailwindcss";
@import "@openlinkos/tact-tokens/fonts.css";
@import "@openlinkos/tact-tokens/tokens.css";
@import "@openlinkos/tact-tokens/tailwind.css";
@import "@/styles/openlinkos.css";
```

在 React 19 应用根节点包裹 `<OpenLinkOSCSPProvider disableStyleElements={true}>`，并在 `<html>` 上声明主题与强调色属性：

```tsx
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';

export function App({ children }: { children: React.ReactNode }) {
  return <OpenLinkOSCSPProvider disableStyleElements={true}>{children}</OpenLinkOSCSPProvider>;
}
```

```html
<html lang="zh-CN" data-theme="dark" data-accent="cobalt" data-density="compact">
```

---

## 展示站点与常用命令

```bash
pnpm install
pnpm -r build                                  # 构建 tokens、registry、ui、vitepress-theme 与 showcase
pnpm --filter @openlinkos/tact-showcase dev         # 本地启动纯碳硬件 Studio 展厅
pnpm --filter @openlinkos/tact-showcase build       # 生产构建展示站点及 /r/*.json 注册表（62 项）
pnpm test                                      # 运行 Vitest 单元测试、对比度/CVD、静态工艺门禁与 62 项消费者 CSP 测试
pnpm test:e2e                                  # 运行 4 层黑盒 Chromium 严格 CSP E2E 套件（含空间定位与高度稳定门禁）
pnpm test:perf                                 # 运行 32 项 Chromium Metal 60/120Hz 与零延迟性能门禁
pnpm lint                                      # 运行全仓 Biome 代码与样式检查
pnpm docs:build                                # 构建 playground VitePress 站点并校验双语覆盖
npx @google/design.md lint DESIGN.md           # 校验根目录机读 DESIGN.md 契约
```

---

## 许可协议

代码与设计令牌依据 [MIT 许可证](LICENSE) 开源；内置 Geist 字体依据 SIL Open Font License 1.1 授权（见 [`packages/tokens/fonts/README.md`](packages/tokens/fonts/README.md)）。OpenLinkOS 与 LinkOS 的名称及品牌标志不在 MIT 许可范围内。
