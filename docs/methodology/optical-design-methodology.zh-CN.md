# OpenLinkOS 光学、动效与直觉操控设计方法论

**版本：** 2.1  
**适用范围：** `@openlinkos/tact-tokens`、`@openlinkos/tact-registry`、`@openlinkos/tact-showcase`  
**语言：** [English](optical-design-methodology.md) | 简体中文

---

## 1. 设计理念与权威研究综述

`@openlinkos/design` 是一套独立开源的光学材质、物理动效与几何秩序设计系统，以 **10 大光学、动效与双极非对称公理** 为工程内核，并锚定 `/benchmark` 黄金基准切片（`apps/showcase/src/benchmark/`）。系统摒弃平庸的纯黑白单色、经验式配色与拖泥带水的延迟代理插值，所有表面材质、圆角曲率、宝石光学谐波、GPU 合成管线与直接操控控件均由物理光照模型、几何连续性定理、感知色彩数学与硬件合成器约束推导而来。

在 `@openlinkos/tact-registry` 与经典 `@openlinkos/tact-showcase` 路由中，全部组件与 CSS 原语均严格遵循 **严格内容安全策略（`STRICT_CSP`：`style-src 'self'`、`script-src 'self'`）**——零运行时 `<style>` 注入、零 JSX 内联 `style={{}}`、零 `setAttribute('style', ...)`、零 `light-dark()`。独立的 `/benchmark` 黄金基准切片则运行在路由隔离的 `BENCHMARK_CSP`（`style-src 'self' 'unsafe-inline'`）下，通过 `test/e2e/perf-benchmark.py`（`pnpm test:perf`）的 32 项自动化门禁验证原生 60/120Hz GPU 性能极限。

### 1.1 Apple macOS 设计体系（HIG / Liquid Glass / Vibrancy / 同心圆角）

本系统的材质分层、方向性菲涅耳边缘高光与同心刚体规律综合了以下 Apple 平台工程与设计原则：

- **功能层分离与 Liquid Glass（`Regular` 与 `Clear`）**：导航与浮动控件层（顶栏、侧边栏、工具栏、气泡浮层、命令面板、对话框、悬浮 Dock）位于核心内容层之上的半透明玻璃平面；正文、表格、卡片等高信息密度内容则驻留在不透明或柔光表面上，以保护阅读对比度。`Regular` 玻璃会动态漫射并调节背景明度以保障文字清晰；`Clear` 为高透辅助材质，仅用于媒体叠加徽章或无密集文本的图标控件。禁止将多层半透明玻璃任意叠放，以免造成色彩浑浊与对比度劣化。
- **透镜折射与方向性掠射菲涅耳高光（Fresnel Rim）**：抬升界面通过 `1px` 遮罩菲涅耳渐变边框、穹顶柔光与跟随指针的焦散光斑捕捉方向性光线。
- **`NSVisualEffectView.Material` 语义映射**：macOS 经典材质角色（`underWindowBackground`、`sidebar`、`headerView`、`popover`、`hudWindow`）直接映射为本系统的 L0–L4 层级与玻璃规格。
- **同心圆角几何与同心刚体耦合**：遵循 SwiftUI `ConcentricRectangle` 与 `ContainerRelativeShape` 原则，嵌套圆角容器共享同一曲率圆心（$R_{\text{outer}} = R_{\text{inner}} + d$）。更进一步，**几何轮廓锁定（Geometric Contour Lock）**要求玻璃宿主、`backdrop-filter` 背景层、`::before` 菲涅耳遮罩层、`::after` 穹顶高光与激活态焦点环必须围绕同一圆心锁定在完全一致的 `border-radius` 轮廓上——严禁为带有遮罩 `::before` 边框的玻璃元素混用不可继承的 `corner-shape: squircle` 覆盖，以免四角泄露暗色月牙伪影。
- **无障碍模式**：将 *Reduce Transparency（降低透明度）*、*Reduce Motion（减弱动态效果）* 与 *Increase Contrast（增强对比度）* 作为原生 CSS 媒体查询契约内建于底层，并与 `requestAnimationFrame` 自动休眠联动。

**可溯源 Apple 官方文档引用**：
- Apple Human Interface Guidelines — Materials：`https://developer.apple.com/design/human-interface-guidelines/materials`
- Apple WWDC25 专题（*Meet Liquid Glass*、*Build a SwiftUI app with the new design*）：`https://developer.apple.com/videos/play/wwdc2025/`
- AppKit `NSVisualEffectView.Material`：`https://developer.apple.com/documentation/appkit/nsvisualeffectview/material`
- SwiftUI `ConcentricRectangle`：`https://developer.apple.com/documentation/swiftui/concentricrectangle`
- Apple Human Interface Guidelines（布局与形状）：`https://developer.apple.com/design/human-interface-guidelines/`
- Apple Human Interface Guidelines — Accessibility：`https://developer.apple.com/design/human-interface-guidelines/accessibility`

### 1.2 华为 HarmonyOS Design（空间光感、材质光学、几何秩序、流体色彩、重力动效）

本系统的空间纵深、4px 栅格、冷调中性基底、流体宝石光谱与触控粒子尾迹融合了 HarmonyOS Design 的五大核心支柱：

- **空间光感（Spatial Illumination Physics）**：以光影而非单纯扁平描边定义 Z 轴景深层级。方向光在抬升界面上形成环境光遮蔽、投射阴影与边缘微光，并划分为强（Strong）、均衡（Balanced）、弱（Weak）三档光感强度。
- **材质光学（Material Optics / `BlurStyle`）**：ArkUI 的景深模糊等级（近景 `BlurStyle.BACKGROUND_THIN`、中景 `BACKGROUND_REGULAR`、远景隔离 `BlurStyle.BACKGROUND_THICK`）配合自适应亮度控制，确保磨砂界面在浅色、深色与多彩背景上始终透亮不浑浊。
- **几何秩序（Harmonic Geometry）**：基于与 `@openlinkos/tact-tokens`（`--ol-space-1 = 0.25rem = 4px`）严格一致的 `4dp / 8dp` 自适应基线网格，配合连续同心留白与克制的多层框线，跨紧凑桌面端与舒适触控端自然缩放。
- **流体色彩（Fluid Color Optics）**：借鉴人因工程验证的 **Cosmic Blue**（兼顾全球视觉接受度与色觉障碍辨识度）及 **Snowy Gray**（微冷蓝灰中性底色，替代刺眼的纯白 `#ffffff` 与纯黑 `#000000`），构建 **Base → Semantic → Control** 三层令牌架构，并扩展为 6 大宝石 OKLCH 光学谐波体系。
- **重力动效（Tactile Motion）**：采用**双重力（Dual-Gravity）**非对称曲线（入场敏捷、落位柔缓）、阻尼弹簧物理模型（`curves.springMotion()`、`curves.responsiveSpringMotion()`）以及源自鸿蒙的触控星光尾迹与光学冲击波环。

**可溯源 Huawei 官方文档引用**：
- 华为 HarmonyOS Design 官网（英文）：`https://developer.huawei.com/consumer/en/design/`
- 华为 HarmonyOS Design 官网（中文）：`https://developer.huawei.com/consumer/cn/design/`
- 华为 HarmonyOS ArkUI 与设计开发文档：`https://developer.huawei.com/consumer/en/doc/`

### 1.3 Web 平台、色彩与无障碍标准

- CSS Media Queries Level 5（`prefers-reduced-transparency`）：`https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency`
- W3C Design Tokens Community Group (DTCG) 2025.10 规范：`https://www.designtokens.org/TR/2025.10/`
- W3C CSS Color Module Level 4（OKLCH 与色域映射）：`https://www.w3.org/TR/css-color-4/#css-gamut-mapping`
- Radix Colors 12 阶色标语义模型：`https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale`
- Machado, Oliveira & Fernandes (2009) 色觉障碍模拟模型：`https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html`
- W3C Web 内容无障碍指南 (WCAG) 2.2：`https://www.w3.org/TR/WCAG22/`
- W3C 中文排版需求 (`clreq`)：`https://www.w3.org/TR/clreq/`

---

## 2. 公理一 —— 空间光感与半透景深（`L0–L4`、`Clear` 与 `Island/Dock`）

### 2.1 双光学基底与体积光场

所有界面均置于统一的方向光场（默认入射角 `135deg`，支持 `135deg` / `180deg` / `225deg` 切换）与深邃冷调大气基底之中，彻底告别呆板的纯黑 `#000000` 或纯白 `#ffffff`：

- **深空黑曜石暗色基底（Cosmic Obsidian Dark）**：基础画布 L0 `#04060c`，主前景色 `#f4f6fb`，次级前景色 `rgba(226, 232, 245, 0.68)`，弱前景色 `rgba(203, 213, 235, 0.46)`，环境阴影 `rgba(0, 0, 0, 0.64)`，接触阴影 `rgba(0, 0, 0, 0.48)`。
- **雪瓷浅色基底（Alpine Porcelain Light）**：基础画布 L0 `#f4f6fa`（搭配克制的天光渐变 `180deg, #f3f6fb 0%, #f7f9fc 52%, #f1f5fa 100%`），主前景色 `#0c1222`，次级前景色 `rgba(18, 28, 52, 0.72)`，弱前景色 `rgba(24, 38, 68, 0.54)`，环境阴影 `rgba(15, 23, 42, 0.08)`，接触阴影 `rgba(15, 23, 42, 0.045)`。
- **体积极光与防色带颗粒**：背景光场由 3 层径向极光域（`--ol-color-aurora-a/b/c`）与 3 枚缓动体积光球（`820×680`、`720×640`、`760×660`）构成，全部采用**多段径向渐变**实现（零全屏实时 `filter: blur()`），并在最上层叠加细腻的分形噪点颗粒贴图（暗色 `opacity: 0.028` / 浅色 `0.02`）以消除 8-bit 渐变色带断层。

所有浅色与深色变量均通过**精简的标准模式级联 CSS 规则**解析（`:root, [data-theme="light"], .light` 与 `.dark, [data-theme="dark"]` 配合 `:root:not([data-theme="light"]):not(.light)` 下的 `@media (prefers-color-scheme: dark)`），严禁使用 `light-dark()`，并已移除旧版臃肿的 11 路 `@scope`/`:where` 组合矩阵。

### 2.2 L0–L4 材质层级、`Clear` 与 `Island/Dock`

| 层级 | 名称 | 角色与工具类 | 深色模式表面与光学参数 | 浅色模式表面与光学参数 | 边缘高光与阴影令牌 |
|---|---|---|---|---|---|
| **L0** | **基础画布（Base Canvas）** | 大气背景与外壳（`--ol-color-bg`、`--ol-color-shell`） | `#04060c` 深空黑曜石 + 体积极光 | `#f4f6fa` 雪瓷浅底 + 极克制天光渐变 | 无 |
| **L1** | **内凹光槽（Recessed Well）** | 分段轨道、搜索槽、输入框（`.ol-surface-well`、`.ol-glass-well`） | `--ol-glass-well-bg`（`rgba(6, 9, 16, 0.58)`），内凹环境影 | `--ol-glass-well-bg`（`rgba(214, 224, 239, 0.54)`），清透内凹槽 | `--ol-rim-well` + `--ol-shadow-recessed` |
| **L2** | **抬升表面（Elevated Surface）** | 密集阅读卡片、Bento 单元、表格（`.ol-surface-card`、`.ol-surface-elevated`） | 实色/柔光 L2 平面（`--ol-color-surface`） | 清爽白瓷 L2 平面（`--ol-color-surface`） | `--ol-rim-specular` + `--ol-shadow-xs`..`md` |
| **Clear** | **高透辅助玻璃（Utility Glass）** | 媒体叠加徽章、图标胶囊、Dock 外壳（`.ol-glass-clear`） | `--ol-glass-clear-bg`（`rgba(20, 26, 42, 0.32)`），`--ol-glass-clear-blur`（`16px` / Dock `20px`），`saturate(215%) brightness(1.06)` | `--ol-glass-clear-bg`（`rgba(255, 255, 255, 0.36)`），`--ol-glass-clear-blur`（`16px` / Dock `20px`），`saturate(215%) brightness(1.06)` | `--ol-glass-border-clear` + 菲涅耳 `::before`/`::after` |
| **L3** | **常规玻璃（Regular Glass）** | 吸顶顶栏、工具栏、玻璃卡片、浮窗（`.ol-glass-regular`） | `--ol-glass-regular-bg`（`rgba(16, 21, 33, 0.52)`），`--ol-glass-regular-blur`（`26px`），`saturate(195%)` | `--ol-glass-regular-bg`（`rgba(255, 255, 255, 0.56)`），`--ol-glass-regular-blur`（`26px`），`saturate(195%)` | `--ol-glass-border-regular` + `--ol-rim-hi/mid/lo/pointer` + `--ol-shadow-glass` |
| **Island** | **悬浮岛 / Dock** | 独立控制岛、底部磁吸 Dock（`.ol-glass-island`） | `--ol-glass-island-bg`（`rgba(14, 18, 30, 0.62)`），`blur(28px) saturate(205%)` | `--ol-glass-island-bg`（`rgba(255, 255, 255, 0.68–0.78)`），`blur(28px) saturate(205%)` | 方向性菲涅耳 `::before` + `--ol-shadow-glass` |
| **L4** | **厚重模态玻璃（Thick Glass）** | 对话框、抽屉、命令面板、主舞台（`.ol-glass-thick`） | `--ol-glass-thick-bg`（`rgba(13, 17, 28, 0.72)`），`--ol-glass-thick-blur`（`40px`），`saturate(210%)` | `--ol-glass-thick-bg`（`rgba(255, 255, 255, 0.78)`），`--ol-glass-thick-blur`（`40px`），`saturate(210%)` | `--ol-glass-border-thick` + `--ol-rim-specular-strong` + `--ol-shadow-modal` |

### 2.3 方向性菲涅耳 `::before` 遮罩、`::after` 穹顶高光与防双重模糊规则

- **方向性菲涅耳 `::before` 边框**：交互式玻璃层通过 `padding: 1px` 伪元素（`border-radius: inherit`）配合 `-webkit-mask-composite: xor` / `mask-composite: exclude`（`content-box, border-box`）绘制物理菲涅耳倒角。其背景由随入射角旋转的线性渐变（`--ol-rim-hi` → `--ol-rim-mid` → `transparent` → `--ol-rim-lo`）与跟随指针的 `260px` 径向光晕（定位在 `var(--px, -500px) var(--py, -500px)`，融合 `--ol-rim-pointer` 与 `--ol-color-accent-bright`）叠加而成。
- **穹顶柔光与表面焦散 `::after`**：位于 `z-index: 1` 的 `::after` 图层（`border-radius: inherit`、`pointer-events: none`）在顶部 `38%` 区域渲染 `--ol-rim-dome-sheen` 玻璃穹顶反光，并叠加跟随指针的 `340px` 表面焦散（`--ol-rim-caustic`）。
- **`Clear` 约束与防双重模糊叠加**：`Clear` 玻璃因不透明度低于 `0.40`，严禁用于承载多行密集文本；L3 玻璃顶栏之上的弹窗与模态框必须升档至高不透明度的 `Thick` 玻璃（`.ol-glass-thick`），常规阅读卡片（`.ol-surface-card`）保持 L2 不透明/柔光平面，避免多层 `backdrop-filter` 叠加造成发灰与成倍合成开销。
- **降低透明度无障碍回退**：在 `@media (prefers-reduced-transparency: reduce)` 下，全部玻璃层级（`clear`、`regular`、`thick`、`well`、`island`）均禁用 `backdrop-filter: none`、将模糊归零、饱和度复位为 `100%`，并切换为不透明的 `--ol-color-surface` / `--ol-color-surface-overlay` 与强对比度边框 `--ol-color-border-strong`。

---

## 3. 公理二 —— 数学同心圆角与同心刚体耦合

### 3.1 数学嵌套定律

当内层圆角矩形位于外层圆角矩形内部，且沿横纵轴保持均匀内边距 $d \ge 0$ 时，内外圆角弧线共享同一曲率圆心的充要条件为：

$$R_{\text{outer}} = R_{\text{inner}} + d \iff R_{\text{inner}}(R_{\text{outer}}, d) = \max\left(0,\; R_{\text{outer}} - d\right)$$

当 $d \ge R_{\text{outer}}$ 时，贴边内层容器圆角自然收束为 `0px`（直角），避免产生非法的负 `border-radius` 值。对于大内边距框架内独立悬浮的子控件（例如 `28px` 主舞台内嵌 `12px` 边距得到 `16px` 子卡片，其内部 `8px` 边距控制件取 `max(6px, 16px - 8px) = 8px`），采用**下限同心规则**：

$$R_{\text{inner, clamped}} = \begin{cases} 0 & \text{若 } R_{\text{outer}} = 0 \\ \max\left(R_{\min},\; R_{\text{outer}} - d\right) & \text{若 } d < R_{\text{outer}} \text{ 或为独立控件} \\ 0 & \text{若为贴边子层且 } d \ge R_{\text{outer}} \end{cases}$$

### 3.2 对角挤压误差证明（$\Delta_{\text{diag}}$）

工程实践中最常见的错误是为父子容器同时指定相同的固定圆角（$R_{\text{inner}} = R_{\text{outer}}$）。沿 $45^\circ$ 角平分线方向，外圆弧到矩形顶点的距离为 $(\sqrt{2} - 1) R_{\text{outer}}$；半径分别为 $R_{\text{outer}}$ 与 $R_{\text{inner}}$、轴向间距为 $d$ 的两段圆弧之间的法向对角偏差为：

$$\Delta_{\text{diag}} = (\sqrt{2} - 1)\left(R_{\text{outer}} - R_{\text{inner}} - d\right)$$

- 当满足同心公式 $R_{\text{inner}} = R_{\text{outer}} - d$ 时，$\Delta_{\text{diag}} = 0$，圆角拐角处的间隙与直边同样恒等于 $d$。
- 当采用固定相同圆角 $R_{\text{inner}} = R_{\text{outer}}$ 时，$\Delta_{\text{diag}} = -(\sqrt{2} - 1)d \approx -0.414\,d$，在转角处产生 **41.4% 的视觉挤压变窄**；反之若 $R_{\text{inner}} < R_{\text{outer}} - d$，转角间隙则会向外鼓胀。

### 3.3 阶梯圆角与内边距令牌表

所有矩形圆角均落在 4px 对齐的光学阶梯上，支持清晰的三层嵌套（`frame` → `overlay`/`container` → `control`/`xs`）；全圆角胶囊（`full`）豁免于减法规则：

| CSS 变量 | 数值（`rem` / `px`） | 语义别名与角色 | 典型外层与内边距配对 |
|---|---|---|---|
| `--ol-radius-none` | `0` (`0px`) | 锐角 / 收束内角 | 当 $d \ge R_{\text{outer}}$ 时使用 |
| `--ol-radius-xs` | `0.25rem` (`4px`) | 微型徽章、键帽、表格复选框 | `sm` (`6px`) $- 2\text{px}$ (`--ol-space-0-5`) 或 `md` (`8px`) $- 4\text{px}$ (`--ol-space-1`) |
| `--ol-radius-sm` | `0.375rem` (`6px`) | 分段项、紧凑标签、小尺寸控件 | `md` (`8px`) $- 2\text{px}$ (`--ol-space-0-5`) 或 `lg` (`12px`) $- 6\text{px}$ (`--ol-space-1-5`) |
| `--ol-radius-md` | `0.5rem` (`8px`) | `--ol-radius-control` — 标准按钮、输入框、菜单项、标签页 | `lg` (`12px`) $- 4\text{px}$ (`--ol-space-1`) 或 `xl` (`16px`) $- 8\text{px}$ (`--ol-space-2`) |
| `--ol-radius-lg` | `0.75rem` (`12px`) | `--ol-radius-container` — 卡片、面板、浮窗、网格单元 | `xl` (`16px`) $- 4\text{px}$ (`--ol-space-1`) 或 `2xl` (`20px`) $- 8\text{px}$ (`--ol-space-2`) |
| `--ol-radius-xl` | `1rem` (`16px`) | `--ol-radius-overlay` — 对话框、抽屉、命令面板 | `2xl` (`20px`) $- 4\text{px}$ (`--ol-space-1`) |
| `--ol-radius-2xl` | `1.25rem` (`20px`) | `--ol-radius-frame` — 首屏舞台、Bento 外框、应用窗口 | 顶层外框（`12px` 内边距 $\to 8\text{px}$ 控件；`8px` 内边距 $\to 12\text{px}$ 卡片） |
| `--ol-radius-full` | `9999px` | 胶囊标签、状态圆点、圆形头像 | 不参与减法运算（始终取高度一半） |

### 3.4 同心刚体耦合与几何轮廓锁定

1. **严格 CSP 纯 CSS 同心计算**：通过 `.ol-concentric-parent`、`.ol-concentric-child`、`.ol-concentric-child-control` 与声明式属性 `[data-ol-radius]` / `[data-ol-inset]` 在 CSS 中直接完成运算，并在 `[data-density="compact"|"comfortable"]` 下自动联动：

```css
.ol-concentric-parent {
  --ol-r-outer: var(--ol-radius-frame);
  --ol-r-inset: var(--ol-space-2);
  border-radius: var(--ol-r-outer);
  padding: var(--ol-r-inset);
}

.ol-concentric-child {
  border-radius: max(0px, calc(var(--ol-r-outer) - var(--ol-r-inset)));
}

.ol-concentric-child-control {
  border-radius: max(var(--ol-radius-xs), calc(var(--ol-r-outer) - var(--ol-r-inset)));
}
```

2. **同心刚体耦合（`O(50, 50)`）**：当悬浮晶体球等组件包含轨道准星或光环时（如 `LiquidJewelOrb`），轨道 SVG（`viewBox="0 0 100 100"`，`cx="50" cy="50"`）与晶体核心球体必须封装在**同一个**平移/缩放刚体容器内，严格共享几何圆心 `O(50, 50)`，仅让底部的投射焦散光斑固定在底层卡片平面上，彻底杜绝悬浮态下的圆心漂移。
3. **几何轮廓锁定（禁止不匹配的 `corner-shape: squircle`）**：玻璃容器的外框、`backdrop-filter` 区域、`::before` 菲涅耳遮罩边框、`::after` 穹顶高光以及激活态焦点光环必须锁定在完全一致的 `border-radius` 几何轮廓上。**严禁在带有 `::before` 遮罩菲涅耳边框的容器上单独开启 `corner-shape: squircle`**，否则因伪元素遮罩未同步继承曲率而在四角泄露暗色月牙伪影。

---

## 4. 公理三 —— 宝石 OKLCH 光学色域与多层液态水晶通透度

### 4.1 双锚点宝石色彩架构

本系统采用冷调 **Alpine Porcelain & Cosmic Obsidian** 12 阶光学中性色标（`#78859c`，`oklch(0.614 0.038 261.9°)`），搭配 **Cosmic Obsidian 深空黑曜石**（`#04060c`）与 **Alpine Porcelain 雪瓷浅底**（`#f4f6fa`）全屏基底，并提供 **6 款旗舰光学宝石主题**（默认 **`cobalt` 深空钴蓝**）。

系统严格区分 **WCAG 2.2 AA 语义实色/文本锚点** 与 **光学宝石谐波**：

- **WCAG 2.2 AA 语义令牌（`--ol-color-accent-solid`、`--ol-color-accent-on-solid`、`--ol-color-accent-text`）**：锁定在 Step 9 / Step 11 锚点，确保 `#ffffff` 文本在实色按钮上达到 **$\ge 4.5:1$** 对比度，同时 `--ol-color-accent-text` 在全部主要浅色表面上均达到 **$\ge 4.5:1$**（`shell` `#d7e0f0` 上 `>= 4.59:1`，`bg-subtle` `#e0e8f5` 上 `>= 4.95:1`，`bg` `#f4f6fa` 上 `>= 5.22:1`，`accent-bg` 上 `>= 5.45:1`，`surface` `#ffffff` 上 `>= 6.10:1`），在深色全表面（`accent-bg` 至 `bg`）上达到 **$\ge 7.18:1$**。
- **光学宝石谐波与极光令牌（`--ol-color-accent-bright`、`--ol-color-accent-deep`、`--ol-color-aurora-a/b/c`）**：承载高饱度 OKLCH 光学色相，驱动菲涅耳折射边光、体积极光场、焦散光斑、尘埃粒子以及流光渐变按钮（`.ol-btn-luminous` 下半部混入深色 `--ol-color-accent-deep` 以保障白色文字可读性）。

### 4.2 六大旗舰宝石 OKLCH 与谐波对照表

| 宝石 ID | 光学名称（EN / 中文） | 光学锚点 OKLCH `(L, C, H)` | 光学 Hex（`anchor` / `bright` / `deep`） | 极光三原色（`--ol-color-aurora-a / b / c`） | 尘埃粒子 RGB（主光 / 次光 / 星闪） | WCAG AA Step-9 实色（`--ol-color-accent-solid`, `>= 4.5:1` w/ `#ffffff`） | 实色对比度（浅 / 深） | 强调文本对比度（浅 `bg`/`shell` / 深最小） | 图表色序（`deltaE` + CVD） |
|---|---|---|---|---|---|---|---|---|---|
| `cobalt` *(默认)* | **Cosmic Cobalt** / 深空钴蓝 | `0.58 0.22 259°` | `#1F74FF` / `#68b0ff` / `#0047c7` | `#1a6dff`, `#06b6d4`, `#6366f1` | `[86,166,255]`, `[122,224,255]`, `[226,240,255]` | `#0067e8` (`0.546, 0.211, 259.0°`) | `5.12:1` / `5.12:1` | `5.24:1`（`shell` `4.61:1`） / `7.43:1` | 通过 |
| `iris` | **Twilight Iris** / 暮光鸢尾 | `0.56 0.21 274°` | `#5B63F6` / `#9aa0ff` / `#373ec7` | `#585cf5`, `#38bdf8`, `#a855f7` | `[130,140,255]`, `[186,134,255]`, `[236,238,255]` | `#4656de` (`0.525, 0.206, 272.0°`) | `5.76:1` / `5.76:1` | `5.22:1`（`shell` `4.59:1`） / `7.34:1` | 通过 |
| `amethyst` | **Prism Amethyst** / 棱镜紫晶 | `0.59 0.22 293°` | `#8B5CF6` / `#c4a5ff` / `#6232d6` | `#8b5cf6`, `#ec4899`, `#3b82f6` | `[176,130,255]`, `[236,148,244]`, `[246,236,255]` | `#7143d4` (`0.520, 0.209, 292.1°`) | `6.08:1` / `6.08:1` | `5.40:1`（`shell` `4.75:1`） / `7.29:1` | 通过 |
| `cerulean` | **Glacier Cerulean** / 冰川天青 | `0.60 0.14 214°` | `#0891B2` / `#4fd6f2` / `#046885` | `#06b6d4`, `#2563eb`, `#2dd4bf` | `[56,212,242]`, `[110,240,224]`, `[224,252,255]` | `#007a9f` (`0.541, 0.106, 228.0°`) | `4.90:1` / `4.90:1` | `5.23:1`（`shell` `4.60:1`） / `7.50:1` | 通过 |
| `solar` | **Solar Copper** / 曜金赤铜 | `0.61 0.19 42°` | `#E05A14` / `#ff9a52` / `#b03d00` | `#f97316`, `#f59e0b`, `#e11d48` | `[255,162,92]`, `[255,212,132]`, `[255,244,226]` | `#b84400` (`0.540, 0.163, 42.1°`) | `5.43:1` / `5.43:1` | `5.28:1`（`shell` `4.64:1`） / `7.31:1` | 通过 |
| `crimson` | **Optical Crimson** / 光学绯红 | `0.56 0.22 3°` | `#E11D64` / `#ff75a4` / `#a80d47` | `#f43f5e`, `#a855f7`, `#fb923c` | `[255,108,162]`, `[255,174,142]`, `[255,236,244]` | `#c31851` (`0.531, 0.201, 9.9°`) | `5.88:1` / `5.88:1` | `5.44:1`（`shell` `4.79:1`） / `7.18:1` | 通过 |

- **WCAG 2.2 AA 与 Machado (2009) 色觉障碍保障**：控件边框、弱图标、焦点环及全部 8 席图表色序（`--ol-color-series-1..8`）均达到 **$\ge 3.0:1$**；`success` / `warning` / `danger` / `info` 状态色在切换宝石主题时保持不变；相邻图表色序及 `series-1..4` 在正常视觉下满足 OKLab $\Delta E \ge 15$，在红色盲与绿色盲模拟下满足 $\Delta E \ge 8$。

### 4.3 多层液态水晶通透解剖结构（`LiquidJewelOrb`）

旗舰宝石球摒弃廉价的不透明渐变球体，采用五层光学叠构：

1. **Layer 0 — 底座焦散光池**：在悬浮球体下方投射两重柔和落地光池（`h-7 w-20 blur-md` + 核心 `h-2.5 w-10 blur-[3px]`）。
2. **Layer 1 — 深邃通透光学内腔**：由内向外过渡的径向光学腔体（`circle at 50% 42%`，从 `cavityMid` 渐变至 `cavityDark` 与 `#02050f`）。
3. **Layer 2A & 2B — 反向旋流等离子体光带**：两道反向旋转的多段径向渐变流体光带（`13s` 顺时针 `mix-blend-mode: screen` 与 `17s` 逆时针 `mix-blend-mode: plus-lighter`，悬停时加速至 `6.5s` / `8.5s`），**全程零实时 GPU `filter: blur()`**。
4. **Layer 3 — 次表面右下透射焦散月牙**：模拟光线穿过晶体后在右下出口汇聚的次表面透射光斑（`radial-gradient(circle at 66% 80%, ...)`）。
5. **Layer 4 — 精密 SVG 弯月弧线、360° 菲涅耳外壳与星点高光**：以精准矢量弧线描绘左上穹顶双层折射高光（`4.2` / `1.4`）、右下透射弧（`2.8`）、360° 菲涅耳轮廓（`1.6`）与针尖星闪（`5.5`）。

---

## 5. 公理四 —— 视觉光学对齐与几何中心校准

### 5.1 锁定 4px 基线的 9 阶字号与 `:lang(zh)` 排版

9 阶字号覆盖 `11px` 至 `48px`，所有行高严格锁定 `4px`（`0.25rem`）基线网格，配合 `--ol-tracking-tight`（`-0.011em`）与 `--ol-tracking-normal`（`0`）：

| 阶梯 | 字号（`px` / `rem`） | 行高（`px` / `rem`） | 行高比 | DTCG 预设与字距（拉丁 / `:lang(zh)`） |
|---|---|---|---|---|
| `2xs` | `11px` (`0.6875rem`) | `14px` (`0.875rem`) | `1.273` | 微型标注、角标计数（`--ol-tracking-normal` = `0`） |
| `xs` | `12px` (`0.75rem`) | `16px` (`1.0rem`) | `1.333` | `text.caption` — 说明文字、表格元信息、快捷键提示（`--ol-tracking-normal` = `0`） |
| `sm` | `13px` (`0.8125rem`) | `20px` (`1.25rem`) | `1.538` | `text.body-sm`、`text.label` — 高密度信息、表单标签、紧凑控件（`--ol-tracking-normal` = `0`） |
| `md` | `14px` (`0.875rem`) | `22px` (`1.375rem`) | `1.571` | `text.body`、`text.heading-sm` — 正文（`0`）与卡片标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |
| `lg` | `16px` (`1.0rem`) | `24px` (`1.5rem`) | `1.500` | `text.heading-md` — 二级标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |
| `xl` | `20px` (`1.25rem`) | `28px` (`1.75rem`) | `1.400` | `text.heading-lg` — 一级分区标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |
| `2xl` | `24px` (`1.5rem`) | `32px` (`2.0rem`) | `1.333` | `text.heading-xl` — 页面标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |
| `3xl` | `36px` (`2.25rem`) | `44px` (`2.75rem`) | `1.222` | `text.display` — 展示性大标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |
| `4xl` | `48px` (`3.0rem`) | `56px` (`3.5rem`) | `1.167` | 主视觉巨幕标题（`--ol-tracking-tight` `-0.011em` / `:lang(zh)` 为 `0em`） |

- **长文行高与中文调优**：长篇正文（`.ol-text-prose`）采用符合 W3C `clreq`（`1.5–2.0`）的 `1.75` 行高；`:lang(zh)` 自动切换至 `--ol-font-family-sans-zh`（`Geist ZH` + `PingFang SC` / `Noto Sans CJK SC` / `Microsoft YaHei`）并将 `--ol-tracking-tight` 重置为 `0em`。

### 5.2 对称内嵌槽阴影、发丝级菲涅耳边框与质心微调

- **对称内嵌凹槽阴影**：紧凑分段轨道（`.ol-well-segmented` / `.bm-well-segmented`）使用对称内阴影（`inset 0 1px 2.5px rgba(0, 0, 0, 0.28)`），消除窄轨内上暗下白的视觉错位，确保 `SlidingGlassTabs` 滑块始终呈现出垂直绝对居中的光学效果。
- **发丝级 `1px` 菲涅耳棱边 vs. 塑料感粗内倒角**：流光主按钮（`.ol-btn-luminous`）采用极细的顶部与四周微光描边（`inset 0 1px 0 rgba(255, 255, 255, 0.48)` 与 `inset 0 0 0 0.75px rgba(255, 255, 255, 0.24)`）搭配顶部透光釉面，绝不使用厚重的老式塑料枕状内阴影。
- **贴合轮廓的选中态光环**：激活态玻璃容器（`.ol-glass-selected`）沿圆角轮廓强化 `--ol-rim-hi/mid/lo`，避免生硬的矩形外框。
- **非对称留白、`-2px` 图标修剪与质心偏置**：按钮保持 $P_x / P_y \in [1.6, 2.0]$；前置图标缩减 `2px` 内边距（`.ol-optical-icon-lead`）；播放三角图标向尖端偏移 `+1px` / `0.08em`（`.ol-optical-play`）；遥测数字使用 `tabular-nums`；触控目标不低于 `--ol-size-target-min`（`24px`）。

---

## 6. 公理五 —— 状态切换零位移不变性（State Zero-Shift Invariance）

交互状态、主题或语言切换绝不能引发布局抖动（`total_cls <= 0.005`）：

- **CSS Grid 叠层定宽锁**：中英双语切换按钮（`EN` / `中文`）采用 `inline-grid place-items-center`，将两种文本同置于 `[grid-area:1/1]` 单元格内，仅切换 `invisible` 与 `aria-hidden`，杜绝按钮宽度哪怕 `1px` 的跳动。
- **定尺寸 `MicroSwitchChip`**：微开关芯片锁定固定高度（`h-10`）、`whitespace-nowrap`、固定 `18×32px` 轨道与纯 GPU 平移的 `14px` 圆钮（`translateX(14px)`）。
- **零重排滑动指示器与 GPU 平移胶囊填充条**：在 `/benchmark` 中，`SlidingGlassTabs` 保持外层轨道尺寸与 `h-8 whitespace-nowrap` 标签槽位固定，通过悬浮胶囊指示器的 `left`/`width` 过渡与弹性 `scaleX(1.07) scaleY(0.94)` 拉伸完成切换而不引发布局位移（面向严格 CSP 的 `@openlinkos/tact-registry` 则以零内联 `style={{}}` 的 CSS 类状态机制驱动指示器）；`KineticSlider` 保持满宽（`w-full`）填充条并配合 `overflow-hidden` 与 `translate3d` 位移，绝不动画修改 `width`。

---

## 7. 公理六 —— 边界极值与零碰撞退让净空

- **滑块 `0%` / `100%` 安全圆帽（`minCapPx`）**：在胶囊形态滑块（`KineticSlider` `variant="capsule"`）中，左侧内置 `32×32px` 图标。填充条在 `0%` 时仍保留 `minCapPx = 32` 圆形安全帽（`offsetPx = -(1 - ratio) * (trackW - minCapPx)`），确保圆弧边缘完美包裹左侧图标而不发生碰撞挤压；内部握把条透明度按：

$$\text{gripOpacity} = \text{clamp}\left(0,\; 0.94,\; \frac{\text{ratio} - 0.16}{0.16}\right)$$

在接近左侧图标区前平滑隐去；`0%`（`<= 0.005`）与 `100%`（`>= 0.995`）触底瞬时触发边缘光学冲击波且绝不被外框裁切。
- **原地 `contain: strict` 遥测与提示气泡**：数值读数（`KineticSlider`、`OpticalTelemetryCard`）与 Dock 提示气泡（`MagneticDock`）均锁定固定尺寸（`w-11 h-5`、`w-[64px] h-8`、`h-[26px] w-[82px]`）、启用 `tabular-nums` 与 `contain: strict`，并通过 `setTextFast()` 原地更新 `firstChild.nodeValue`，彻底隔绝数值变化向父级传播重排。
- **复合输入焦点委派**：内嵌裸 `<input data-ol-focus-delegated>` 屏蔽浏览器原生矩形 `outline` 与搜索清除叉号，将完整的圆角流光焦点环统一委派给外层 `.ol-search-well:focus-within`。

---

## 8. 公理七 —— 物理真实性与 60/120Hz 渲染解耦

### 8.1 斯涅尔定律（Snell's Law）胶囊 SDF 位移折射贴图（`LiquidGlassLens`）

折射玻璃透镜（`192×80`，`2.4:1` 长宽比）基于胶囊有向距离场 $d = R - \sqrt{(x - c_x)^2 + (y - y_c)^2}$（$c_x = \text{clamp}(x, a_x, b_x)$）生成精确的 `96×40` RGBA 位移贴图：

- **平坦中性内核（$d \ge \text{bevelWidth}$）**：严格编码为 `(R=128, G=128, B=128, A=255)`，使透镜中央呈现 **`0px` 接缝畸变**，被放大的文本锐利清晰。
- **C¹ 光滑阶跃边缘倒角（$0 \le d < \text{bevelWidth}$，$\text{bevelWidth} = H \cdot \frac{15}{80}$）**：归一化边缘深度 $u = 1 - d/\text{bevelWidth}$ 驱动 C¹ 平滑曲线 $\text{meniscus}(u) = u^2(3 - 2u)$ 沿外法向量 $(n_x, n_y)$ 计算折射偏移 $128 + (-n_{x,y} \cdot \text{meniscus}) \cdot 124$，通过 SVG `<feDisplacementMap scale="11" xChannelSelector="R" yChannelSelector="G" />` 与 `backdrop-filter: url(#...) blur(0.6px) saturate(195%) brightness(1.06)` 呈现真实液体弯月面折射。

### 8.2 鸿蒙触控星光尾迹与 60/120Hz 解耦

- **预烘焙粒子与冲击波精灵图（空闲零开销）**：`KineticSlider` 在按压及 `0%`/`100%` 触底时迸发 `8` 颗径向星光粒子与扩散冲击波圆环，拖拽期间按速度发射 `1–4` 颗阻尼拖尾（粒子池上限 `48`，流体阻力 `Math.exp(-3.6 * dt)`），均以 `globalCompositeOperation = 'lighter'` 绘制预烘焙的 `24×24` 星点图与 `64×64` 冲击波图；当粒子与波纹清零时，`requestAnimationFrame` 自动休眠（**0% 空闲功耗**）。
- **60/120Hz 渲染解耦**：指针连续交互（`applyVisuals`、`applyGpuOverlay`、`renderDock`）在事件当帧同步驱动原生 60/120Hz GPU 合成变换，并与 React 状态更新解耦（拖拽中仅回调轻量 `onScrub`，抬手 `pointerup` 时才提交 React `onChange`）。

---

## 9. 公理八 —— 全局合成器预算、局部场法则与 Chromium Metal 危险规避

### 9.1 合成器预算与局部场法则

- **零布局 GPU 变换**：拖拽、滑动、Dock 波形与遥测追踪全程只修改 `transform: translate3d(...)`、`scale` 与 `opacity`，绝不触碰引发布局的 `width`、`top`、`left`。
- **视口裁剪光场引擎（`usePointerLightField`）**：通过 `IntersectionObserver`（`rootMargin: '120px 0px'`）仅追踪视口可见的 `[data-ol-glass]` 节点，配合仅监听元素变动的 `MutationObserver` 与懒缓存边界矩形。
- **局部 `96px` 菲涅耳邻近判定与 `1px` 死区**：指针距离卡片边界超过 `96px` 时跳过高光写入，并过滤 `< 1px` 微抖，防止整页样式重算风暴。
- **`content-visibility: auto` 离屏裁剪**：`.ol-section-auto`（`content-visibility: auto; contain-intrinsic-size: auto 560px`）使视口外区块自动跳过布局、绘制与 `backdrop-filter` 采样。
- **局部 `1x` 光学尘埃粒子场（`OpticalDustCanvas`）**：在 `1x` 柔和分辨率（节省 `75%` 像素填充带宽）上从预烘焙 `3×3` 精灵库（`3 种色调 × 3 层景深`，`depth 0–1` 离屏尺寸为 `32×32 px`，`depth 2` 为 `48×48 px`）绘制 `40` 颗微粒（其中 `18` 颗 `depth=0` 远景星尘不受指针扰动，`16` 颗中景 + `6` 颗近景散景粒子仅在 `96px` 局部半径且指针速度 `> 26 px/sec` 时触发空气尾流扰动）。
- **纯 GPU `.ol-live-dot`**：呼吸状态点仅使用 `transform` + `opacity` 关键帧，杜绝重绘开销。

### 9.2 五大 Chromium Metal / Blink 合成器强制法则

所有光学交互组件必须遵守经 macOS Chromium ANGLE/Metal 验证的五条硬性法则：

1. **禁止对 `backdrop-filter` 元素动画施加 `3D perspective()` 或 `scaleX()`**：在模糊采样的玻璃层上动画修改 3D 透视或横向缩放会触发昂贵的 Metal 纹理重分配卡顿；`MagneticDock` 将 `.ol-glass-dock` 磨砂背景隔离为静态 `position: absolute; inset: 0` 图层。
2. **禁止在 `overflow-hidden rounded-full` 内部动画 `::after` `transform + opacity` 或模糊 `box-shadow`**：在胶囊轨道内保持填充条与轨道 `box-shadow: none`，将 `1px` 细边框移至 `overflow-hidden` 外部，并用纯 GPU `opacity`/`translate3d` 图层实现光斑。
3. **禁止在 `:hover` 上对 `filter` 做 `transition`（并禁用全屏 `filter: blur()`）**：按钮悬停仅过渡 `transform` 与 `box-shadow`；体积极光球采用多段径向渐变替代全屏高斯模糊滤镜。
4. **使用预烘焙径向/圆环精灵图替代 Canvas `ctx.stroke()`**：以离屏预烘焙位图（`24×24 px` 星点、`64×64 px` 冲击波环，以及 `32×32 px` / `48×48 px` 的 `3×3` 色调×景深尘埃精灵库）替代运行时 `ctx.stroke()` 与逐帧 `createRadialGradient()`，消除首帧 Metal 着色器编译停顿。
5. **以 CTM 锁定的 HTML GPU 浮层覆盖静态 SVG（`OpticalTelemetryCard`）**：保持 `<svg>` 曲线 100% 静止，将十字准线、光晕与信标作为 HTML `<span>` 浮层通过缓存的 `svg.getScreenCTM()` 逆矩阵 + `translate3d` 驱动，彻底避免 `pointermove` 触发 Blink `LayoutSVG` 重算。

---

## 10. 公理九 —— 零延迟直觉操控法则（跟手、准确）

主动拖拽、擦洗与悬停波浪控件的主位置必须与指针保持 **1:1 同步零延迟**：

- **严禁对主拖拽/擦洗坐标使用滞后 Lerp**：`LiquidGlassLens` 在拖拽态下将坐标 `1:1` 同步锁定到 `pointermove`（滞后 `<= 1.5px`）；指数平滑（`1 - Math.exp(-26 * dt)`）仅允许用于键盘微调与次级缩放/倾角回弹。
- **波形控件包络分离（`MagneticDock`）**：将平滑进出场的 `hoverEnvelope`（`0 ↔ 1`，入场速率 `30` / 离场 `16`）与 **1:1 同步** 的横向 $\cos^2\left(\frac{\text{dist}}{\text{reach}} \cdot \frac{\pi}{2}\right)$ 余弦波计算分离（`reach = 138px`、`maxBoost = 0.44`、`maxLift = 14px`、`pushFactor = 26`），共享提示气泡直接锁定当前最高图标正上方（误差 `<= 2.5px`）。
- **同心圆帽 1:1 映射（`KineticSlider`）**：以滑块前端圆形安全帽圆心为锚点计算归一化比例：

$$\text{raw} = \frac{\text{clientX} - \text{left} - \text{minCapPx}/2}{\text{width} - \text{minCapPx}}$$

使圆帽中心 `0.00px` 紧贴指针（门禁 `<= 1.5px`），并在两端越界时施加 `Math.tanh(overshoot * 2.2)` 物理阻尼拉伸。
- **缓存逆矩阵与 18 步二分求逆（`OpticalTelemetryCard`）**：缓存 `svg.getScreenCTM()`（`a, d, e, f`），以两次浮点运算求得 `svgX = (clientX - e) / a`，再经 18 步单调三次贝塞尔二分求逆精确定位曲线交点（X/Y 误差 `<= 0.6px`）。
- **拖拽/悬停期间零 React `useState` 协调**：所有交互高光、数值读数（`setTextFast`）与 GPU 位移均通过 `ref` 与原生 DOM 直接驱动。
- **32 项自动化门禁验证（`pnpm test:perf`）**：`test/e2e/perf-benchmark.py` 强制校验 17 项 GPU 无关门禁（gzip 体积 `<= 125 KB`、JS 堆 `<= 25 MB`、`CLS <= 0.005`、`0` 长任务、零布局拖拽预算及 `<= 0.6–2.5 px` 急甩跟手门禁）与 15 项硬件 GPU 门禁（主题/宝石切换 `<= 50 ms`，6 大场景帧耗时 `p95 <= 16.7 ms` 且无 `> 33 ms` 严重掉帧）。

---

## 11. 公理十 —— 双极光学非对称与全站滑行动效法则

白天模式**绝不是**暗色模式的简单取反；暗色与亮色遵循截然相反的物理光学体系：

| 光学维度 | 暗色模式 —— 自发光液态玻璃（Emissive） | 白天模式 —— 反射瓷白与磨砂水晶（Reflective） |
|---|---|---|
| **L0 画布基底** | 深空黑曜石 `#04060c` + 浓郁体积极光 | 通透雪瓷浅灰 `#f4f6fa` + 克制 4–7% 边角微光 |
| **卡片轮廓与阴影** | 菲涅耳亮边 `::before` + 宝石色彩影漫射 | 锐利 `rgba(15, 23, 42, 0.10)` 结构细边 + 纯白顶沿内高光 + 紧致中性接触阴影（零彩色脏晕） |
| **可编辑输入框（`.ol-control-input`、`.ol-search-well`）** | 凹陷暗色玻璃槽 | 纯净瓷白可书写面（`rgba(255, 255, 255, 0.94)`）+ 清晰边框（`rgba(15, 23, 42, 0.16)`）+ 利落聚焦光环 |
| **分段控制器（`TabsList variant="segmented"`、`SlidingGlassTabs`、`.ol-seg-track`）** | 深色凹槽 + 发光宝石滑行胶囊 + 白色前景 | 中性微凹槽（`rgba(15, 23, 42, 0.048)`）+ **纯白瓷感立体滑块 `#ffffff`** + 高对比墨黑字色 `#0c1222`（`font-weight: 600`），将高饱和宝石色严格留给主行动按钮（Primary CTA） |
| **代码与命令面板（`.ol-code-panel`）** | 黑曜石 `#060912` 配 `#e6ecf7` 等宽代码 | 浅瓷石板 `#f1f5fa` 配 `#0f172a` 高对比代码与细描边 |
| **全站 120Hz 滑行动效** | 所有分段页签与壳层切换器均配备 GPU `translate3d` / `width` 弹簧滑行滑块，杜绝生硬瞬切；过渡仅作用于几何属性而不插值颜色，确保暗亮模式瞬时切换零灰泥残影 | 同构零瞬切 GPU 滑行动力学；在 `prefers-reduced-motion: reduce` 下瞬时落位，在 `forced-colors: active` 下退让为系统 `Highlight` / `HighlightText` |

---

## 12. 触感动效与无障碍媒体查询矩阵

### 12.1 弹簧物理时序与曲线

| 变量 | 值 | 用途 |
|---|---|---|
| `--ol-duration-instant` | `80ms` | 微按压反馈、焦点描边切换 |
| `--ol-duration-fast` | `120ms` | 悬停、开关、胶囊标签切换 |
| `--ol-duration-normal` | `180ms` | 菜单、浮窗、气泡提示 |
| `--ol-duration-slow` | `260ms` | 对话框、抽屉、滑出面板 |
| `--ol-duration-slower` | `400ms` | 错峰数据与页面入场 |
| `--ol-ease-standard` | `cubic-bezier(0.22, 1, 0.36, 1)` | 顺滑物理减速 |
| `--ol-ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | 快速起步、柔顺吸附落位 |
| `--ol-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | 利落离场，时长短于入场 |
| `--ol-ease-spring` | `cubic-bezier(0.34, 1.45, 0.64, 1)` | 开关与微控件的轻微弹性过冲 |

### 12.2 无障碍媒体查询矩阵

四大系统无障碍偏好全部以纯 CSS 强制落地（零运行时样式注入），并与粒子/物理 `requestAnimationFrame` 循环休眠联动：

| 媒体查询 | 行为与变量覆盖 |
|---|---|
| `@media (prefers-reduced-transparency: reduce)` | 将 `--ol-glass-clear-bg`、`--ol-glass-regular-bg`、`--ol-glass-thick-bg`、`--ol-glass-well-bg` 与 `--ol-glass-island-bg` 覆盖为不透明的 `--ol-color-surface` / `--ol-color-surface-overlay`，禁用 `backdrop-filter`，归零模糊与饱和度，并将边框强化为 `--ol-color-border-strong`。 |
| `@media (prefers-reduced-motion: reduce)` | 将 `transition-duration` 与 `animation-duration` 压缩至 `0.01ms`，关闭平滑滚动（`scroll-behavior: auto`），抑制弹簧过冲位移，并**自动休眠 `requestAnimationFrame` 物理与粒子循环**（`OpticalDustCanvas`、`KineticSlider` 星光尾迹、`LiquidGlassLens`、`MagneticDock` 与轨道动画）。 |
| `@media (prefers-contrast: more)` | 增大 `--ol-border-width`（`2px`），将细线边框提升至 `--ol-color-border-input` 级别。 |
| `@media (forced-colors: active)` | 移除镜面 `box-shadow` 与玻璃滤镜，为交互控件与浮层应用清晰的 `1px solid CanvasText` / `Highlight` 轮廓线。 |
