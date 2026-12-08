# 材质透光（Material）

## 唯一职责

本规范仅定义不透明材质、半透明材质、液态玻璃（Liquid Glass）在界面层级中的严格使用边界、模糊折射参数、防双重叠放法则、降低透明度无障碍回退契约。

边界声明：实色表面明度阶梯见 [surface.md](./surface.md)；光影、发丝边框见 [elevation.md](./elevation.md)；玻璃轮廓锁定见 [shape.md](./shape.md)；动效合成器性能见 [motion.md](../behavior/motion.md)；完整媒体查询契约见 [preferences.md](../behavior/preferences.md)。

## 第一性原理

1. **功能层与内容层物理隔离（Apple HIG WWDC25 铁律）**：Apple WWDC25 *Meet Liquid Glass* 明确立下不可逾越的红线——**“Do not use Liquid Glass in the content layer.”** 液态玻璃是漂浮在内容之上的**操控与导航透镜层（Chrome / Overlay Layer）**，用于建立空间前后景深并隐约透出滚动中的上下文；正文、卡片、数据表格、表单属于**内容层（Content Layer）**，必须保持不透明实底，确保长时间阅读零干扰、高对比度与低 GPU 带宽开销。
2. **修补 OpenLinkOS 现行自相矛盾**：OpenLinkOS v2.1 方法论文档已明确要求 `.ol-surface-card` 驻留在不透明 L2 平面上，但现行 `packages/registry/src/styles/openlinkos.css` 第 80–99 行却为 `.ol-surface-card` 与 `.ol-surface-elevated` 强行叠加了 `backdrop-filter: blur(26px/40px)` 及 `::before`/`::after` 菲涅耳反光。v3 将二者彻底剥离：内容卡片永远不透明，液态玻璃仅属于浮层与导航壳层。
3. **严禁玻璃叠玻璃（No Glass-on-Glass）**：两层 `backdrop-filter` 直接叠放会导致后层采样失真、颜色发灰浑浊、对比度崩塌，并在 macOS Chromium ANGLE/Metal 管线上引发成倍的离屏纹理重采样开销。当浮层叠加于 L3 玻璃顶栏之上时，必须升档至高不透明度 L4 `Thick` 玻璃或实底表面。
4. **瞬态交互豁免（Transient Engagement Exception）**：对于折射透镜（`LiquidGlassLens`）、拖拽中的磁吸胶囊或按压反馈光斑，仅在用户主动指针交互期间瞬态启用高透折射或实时位移滤镜，交互结束即收敛，绝不常驻污染静态阅读视野。
5. **无障碍降级一等公民**：降低透明度（`prefers-reduced-transparency: reduce`）与强制高对比色（`forced-colors: active`）必须以纯 CSS 零运行时注入的方式瞬时退化为实色高对比表面。

## 量化规范

### 1. 三类材质严格分工矩阵

| 材质类别 | 允许使用的界面层级 | 允许承载的典型组件 | 明确禁止的场景 |
| :--- | :--- | :--- | :--- |
| **Opaque（不透明实色）** | **Content Layer（内容层）** + 静态侧栏 | `.ol-surface-card`、`DataTable`、表单容器、正文/文档区、StatCard、Accordion、常规 Sidebar | 不用于需要透视背后滚动内容的独立浮岛 HUD |
| **Translucent（轻量半透明）** | 模态遮罩层 / 弱状态微底 | Dialog 背景遮罩（`--ol-color-overlay`）、表格悬停微透底、静态媒体底部渐隐遮罩 | 不添加高成本 `backdrop-filter` 模糊采样 |
| **Optical Liquid Glass（液态玻璃）** | **Chrome / Navigation / Overlay Layer（操控浮层）** | 吸顶浮岛顶栏（`.ol-glass-island`）、Command Palette / Spotlight（`.ol-glass-thick`）、Dialog / Drawer（`.ol-glass-thick`）、Popover / Menu / Toast（`.ol-glass-regular`）、Dock / 媒体叠加图标胶囊（`.ol-glass-clear`）、瞬态 `LiquidGlassLens` | **严禁用于 `.ol-surface-card`、正文卡片、`DataTable`、表单面板；严禁玻璃叠玻璃** |

### 2. 四档液态玻璃量化光学参数

| 玻璃档位 | 工具类 | 浅色基底（`alpha`） | 暗色基底（`alpha`） | 模糊半径 `blur` | 饱和度 `saturate` | 文本承载上限与约束 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Clear（高透辅助）** | `.ol-glass-clear` | `rgb(255 255 255 / 0.64)` | `rgb(20 26 42 / 0.32)` | `16px`（Dock `20px`） | `195%`（Dock `215%`） | 暗色 `alpha < 0.40`，**严禁承载多行密集正文**，仅限媒体叠加徽章、图标胶囊、Dock 外壳 |
| **Regular（常规浮层）** | `.ol-glass-regular` | `rgb(255 255 255 / 0.82)` | `rgb(16 21 33 / 0.52)` | `26px` | `195%` | 菜单、气泡浮层、Toast、悬浮工具条；叠加于文字上方仍保 `>= 4.5:1` 文本可读 |
| **Island（浮岛导航）** | `.ol-glass-island` | `rgb(255 255 255 / 0.86)` | `rgb(14 18 30 / 0.62)` | `26px–28px` | `195%–205%` | 吸顶独立顶栏、底部悬浮控制岛；必须配置 `isolation: isolate` |
| **Thick（厚重模态）** | `.ol-glass-thick` | `rgb(255 255 255 / 0.92)` | `rgb(13 17 28 / 0.72)` | `40px` | `210%` | Dialog、Drawer、Command Palette、Overlay HUD；可稳定覆盖于 L3 顶栏之上而不浑浊 |

### 3. 方向性菲涅耳边光与穹顶高光作用域

- **仅限玻璃浮层挂载**：`::before`（`1px` `mask-composite: exclude` 方向性菲涅耳渐变边框 + 指针 `260px` 局域光晕）与 `::after`（顶部 `38%` `--ol-rim-dome-sheen` 穹顶反光 + `340px` 表面焦散）**仅允许绑定至 `.ol-glass-{clear|regular|thick|island}`**，必须从 `.ol-surface-card` 与 `.ol-surface-elevated` 选择器列表中彻底移除。
- **局部邻近预算**：指针光场 `usePointerLightField` 仅在指针距离玻璃边界 `<= 96px` 且移动 `>= 1px` 时更新，通过 `IntersectionObserver`（`rootMargin: '120px 0px'`）裁剪离屏节点。

### 4. Chromium Metal 合成器安全铁律（针对 `backdrop-filter`）

1. **禁止在 `backdrop-filter` 元素上动画施加 `3D perspective()` 或 `scaleX()`**：避免触发 macOS Metal 纹理高频重分配掉帧；如 `MagneticDock` 需将 `.ol-glass-dock` 磨砂背景隔离为静态 `position: absolute; inset: 0;` 图层。
2. **禁止全屏 `filter: blur()` 装饰层**：背景光感（仅在 Showcase 暗室展柜内使用）必须采用多段 `radial-gradient` 替代实时高斯模糊滤镜。
3. **无障碍降级契约**：在 `@media (prefers-reduced-transparency: reduce)` 下，全部 `.ol-glass-*` 必须强制覆写：
   - `-webkit-backdrop-filter: none; backdrop-filter: none;`
   - 背景替换回不透明实底 `--ol-color-surface`（Regular/Clear/Island）或 `--ol-color-surface-overlay`（Thick）
   - 边框强化至 `--ol-color-border-strong`

## OpenLinkOS 令牌映射

### 现有 DTCG / CSS 令牌（`packages/tokens/tokens/material.tokens.json`）

- 玻璃填充：`--ol-glass-clear-bg`、`--ol-glass-regular-bg`、`--ol-glass-thick-bg`、`--ol-glass-well-bg`、`--ol-glass-island-bg`
- 模糊与饱和：`--ol-glass-clear-blur` (`16px`)、`--ol-glass-regular-blur` (`26px`)、`--ol-glass-thick-blur` (`40px`)、`--ol-glass-saturate` (`195%`)、`--ol-glass-saturate-thick` (`210%`)
- 玻璃边框：`--ol-glass-border-clear`、`--ol-glass-border-regular`、`--ol-glass-border-thick`
- 菲涅耳与焦散：`--ol-rim-hi`、`--ol-rim-mid`、`--ol-rim-lo`、`--ol-rim-pointer`、`--ol-rim-caustic`、`--ol-rim-dome-sheen`

### v3 重构代码修复清单（针对 `packages/registry/src/styles/openlinkos.css`）

- 将 `.ol-surface-card` 与 `.ol-surface-elevated` 的背景改回 `--ol-color-surface` / `--ol-color-surface-elevated`，**移除其 `backdrop-filter`、`-webkit-backdrop-filter` 以及 `::before`/`::after` 菲涅耳伪元素**。
- 将 `.ol-surface-well` 改为不透明凹槽（`--ol-color-bg-subtle` 浅 / `--ol-color-chamber` 暗），仅保留 `.ol-glass-well` 给玻璃浮层内部嵌套轨道。
- 新增静态语义边界类标记 `[data-ol-layer="content"]`（严禁挂载 `backdrop-filter`）与 `[data-ol-layer="chrome"|"overlay"]`（允许按档位使用液态玻璃）。

## 防范红线（Do / Don't）

- **Do**：把液态玻璃当作稀缺的空间景深标尺——只放在吸顶浮岛顶栏、Command Palette、Dialog、Drawer、Popover、Toast 与瞬态光学演示件上。
- **Do**：对所有启用 `backdrop-filter` 的容器同时声明 `isolation: isolate` 与完整的 `@media (prefers-reduced-transparency: reduce)` 实底回退。
- **Don't**：严禁对正文卡片（`.ol-surface-card`）、数据表格（`DataTable`）、表单容器、长列表项施加 `backdrop-filter` 玻璃效果。
- **Don't**：严禁在 `Regular` / `Clear` 玻璃内部再次嵌套带有 `backdrop-filter` 的子卡片（玻璃叠玻璃）。
- **Don't**：严禁在 `Clear` 玻璃（暗色 `alpha = 0.32`）上放置多行正文段落或密集表单字段。

## 可机检不变量

1. **内容层零模糊门禁**：Playwright E2E 断言所有 `.ol-surface-card`、`[role="table"]`、`form` 及其内部子容器计算样式 `backdropFilter === 'none'` 且 `webkitBackdropFilter === 'none'`。
2. **禁止玻璃叠玻璃门禁**：DOM 树检查任意计算样式含 `backdrop-filter !== 'none'` 的元素，其祖先链中不得存在另一个非 `none` 的 `backdrop-filter` 节点（Top-Layer 独立模态 Dialog 除外）。
3. **降低透明度回退完整门禁**：静态与 E2E 测试在模拟 `prefers-reduced-transparency: reduce` 媒体特性时，页面上所有 `.ol-glass-*` 节点计算样式 `backdropFilter === 'none'` 且背景 Alpha `=== 1`。
4. **合成器安全门禁**：静态 CSS 检查所有含 `backdrop-filter` 的选择器及其 `@keyframes`，禁止对其直接动画化 `perspective(` 或 `scaleX(`。

## 一手参考

- Apple Human Interface Guidelines — Materials (WWDC25 Liquid Glass)：`https://developer.apple.com/design/human-interface-guidelines/materials`
- Apple WWDC25 Session — Meet Liquid Glass：`https://developer.apple.com/videos/play/wwdc2025/`
- AppKit — `NSVisualEffectView.Material`：`https://developer.apple.com/documentation/appkit/nsvisualeffectview/material`
- HarmonyOS Design — Material Optics (`BlurStyle`)：`https://developer.huawei.com/consumer/en/design/`
- MDN — `@media (prefers-reduced-transparency)`：`https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency`
- OpenLinkOS 光学设计方法论 v2.1：`../../methodology/optical-design-methodology.zh-CN.md`
