# 互斥分段切换器（SegmentedControl）

## 唯一职责

在同一数据视图或工具条上下文内提供 2 至 5 个互斥模式、范围或密度的即时单选切换，以单槽滑动中性胶囊直观反馈当前激活状态。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 切换同一份数据的展示视图、时间窗、主题极性或排列方式（如 *1h / 6h / 24h / 7d*，*列表 / 网格*，*浅色 / 深色 / 系统*） | **应当使用 `SegmentedControl`** | 选项少（2–5 项）、互斥、无独立 `tabpanel`、变更即刻作用于当前画布 |
| 切换包含独立多段落、表单或子表格的内容面板（如 *概览 / 日志 / 权限*） | **严禁使用 `SegmentedControl`** | 具备独立内容面板，必须使用 [`Tabs`](./tabs.md)（`role="tablist"` + `tabpanel`） |
| 触发 URL 路由页面跳转（如顶栏主导航或设置子页面） | **严禁使用 `SegmentedControl`** | 必须使用原生链接语义 [`NavTabs`](./nav-tabs.md)（`<nav><a href aria-current="page">`） |
| 选项数量超过 5 个，或标签文案很长可能导致换行/横向滚动 | **严禁使用 `SegmentedControl`** | 分段器严禁横向滚动或折行，应改用 `Select`、`Combobox` 或 [`Tabs`](./tabs.md) |
| 多选过滤条件（允许同时选中 0 个或多个标签） | **严禁使用 `SegmentedControl`** | 应使用 `@base-ui/react/toggle-group`（多选模式）或筛选芯片组 |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)

## 结构解剖

```text
SegmentedControl.Root (role="radiogroup", aria-label, 凹槽底 .ol-well-segmented, .ol-concentric-parent)
├── SegmentedControl.Thumb (aria-hidden="true", 中性抬升滑块, .ol-concentric-child, 纯 GPU transform)
└── SegmentedControl.Item[0..k] (k ∈ [1, 4]，即总数 2–5 项)
    ├── button[role="radio", aria-checked="true|false", roving tabindex]
    │   ├── [Leading Icon] (可选 14-16px, 纯图标模式必填 aria-label)
    │   └── [Label] (固定 font-weight: 500, whitespace-nowrap)
    └── [Adaptive Divider] (1px 垂直微细分割线，靠近激活/悬停项自动隐去 opacity: 0)
```

- **严格选项上限**：`2 <= options.length <= 5`（开发态超限时输出明确 console warning）。
- **无障碍语义底座**：默认构建于 `@base-ui/react/radio-group`（`role="radiogroup"` + `role="radio"` + `aria-checked`）；当用于工具条内非表单动作状态切换时，亦允许无头模式使用 `role="group"` + `<button aria-pressed="true|false">`。**严禁在没有配对 `role="tabpanel"` 的情况下输出 `role="tablist"` / `role="tab"`**。

## 微观工艺细则

### 一、语义与键盘交互

1. **禁止 `role="tablist"` 裸用**：W3C APG 明确要求每个 `role="tab"` 必须控制一个可见或隐藏的 `role="tabpanel"`。分段器作为模式开关绝不冒充 `tablist`，避免屏幕阅读器向盲人用户播报“标签页 1/3”却找不到任何对应面板。
2. **Roving Tabindex 完整支持**：`role="radiogroup"` 下仅当前选中项（`aria-checked="true"`）拥有 `tabindex="0"`，其余项为 `-1`；支持 `ArrowRight` / `ArrowLeft` / `ArrowDown` / `ArrowUp` 循环移动焦点并即时选中，`Home` / `End` 跳首尾项。
3. **禁止在 `onPointerDown` 暴力 `e.preventDefault()`**：不得像旧版 `sliding-glass-tabs.tsx` 那样对鼠标点击调用 `e.preventDefault()` 阻断标准焦点转移，避免键盘辅助用户或焦点恢复逻辑异常；鼠标点击不显示焦点环由 `:focus-visible` 原生保证。
4. **纯图标模式无障碍命名**：如主题切换器（日/月/系统三图标）仅渲染图标时，每个选项必须提供可读 `aria-label` 与暖机 `Tooltip`，且禁止只靠图标形状变化传递未选/已选态。

### 二、双极性克制美学（彻底消灭暗色发光蓝胶囊）

5. **双极中性抬升滑块铁律**：
   - `SegmentedControl` 在视觉层级中永远属于**次级工具条/视图切换控件**，严禁与页面唯一 Primary CTA 抢夺饱和主色焦点（前文 9px 模糊法铁证：暗色发光蓝胶囊导致整页出现 6 块蓝光斑，次级 Tab 与主按钮同样刺眼）。
   - **浅色模式**：微凹槽底使用浅冷灰（`--ol-color-fill-subtle` 近似 `rgb(15 23 42 / 0.055)` + 极轻 `inset 0 1px 1.5px` 内影），滑动胶囊采用**纯白瓷抬升表面**（`--ol-color-surface` `#ffffff` + `0 1px 2px` 轻接触影 + 极细 `0.5px` 外框），文字 `--ol-color-fg`。
   - **暗色模式**：微凹槽底使用深嵌槽面（`--ol-color-bg-subtle` `#0f1116` 或凹槽暗底 + `1px solid rgba(255,255,255,0.06)`），滑动胶囊采用**高一阶中性哑光灰面**（`--ol-color-surface-elevated` `#1a1e27` L2+，相对 L0 `#090a0d` 明度增幅 `+10.19% <= 12%` + 顶部 `1px` 微亮内高光 `rgba(255,255,255,0.10)` + `0 1px 2px rgba(0,0,0,0.45)` 接触影），文字 `--ol-color-fg`。**绝对禁止在暗色激活胶囊上使用实心亮蓝/彩色渐变与外发光光晕**。
6. **危险/告警语义克制例外**：若业务场景确需对某个选项标注告警语义（如 `tone="danger"` 切换“只读 / 破坏性维护”），仅允许在激活态使用**低饱和半透明危险微底与高对比度 `--ol-color-danger-text` 文本/图标**，严禁整块发光红胶囊。
7. **明度阶梯守恒**：槽底与滑块之间的 HSB 明度差严格服从 [表面阶梯](../visual/surface.md) 上限（浅色 `<= 7%`，暗色 `<= 12%`），在 9px 模糊法测试下整体呈现为一块平静的低对比度中性条块。

### 三、同心圆角、自隐内分割线与零抖动几何

8. **严格同心圆角减法**：
   - 遵循 [几何圆角](../visual/shape.md) `R_inner = max(0, R_outer - pad)`：
   - 标准圆角矩形形态：外槽 `border-radius: var(--ol-radius-control)`（`8px`）+ `padding: 2px`（`[data-ol-radius="control"][data-ol-inset="0-5"]`）→ 内部滑动胶囊与每个选项按钮严格计算为 **`6px`**（`.ol-concentric-child`）；若外槽为 `10px` + `padding: 3px`，则内部严格 `7px`。
   - 胶囊形态（仅当显式 `shape="pill"` 时）：外槽 `rounded-full` + `padding: 2px`，滑块 `rounded-full`；**绝不混用直角外槽配全圆滑块**。
9. **自适应隐匿内分割线（Adaptive Inner Dividers）**：
   - 相邻两个**均未激活且均未悬停**的选项之间渲染一根极细 `1px` 垂直微分割线（高 `50%` 居中，色彩 `--ol-color-border` 低透明度），在 3–5 个选项时清晰划定视觉节奏。
   - **当任意一项处于激活（`[aria-checked="true"]`）或悬停（`:hover`）或键盘聚焦（`:focus-visible`）时，其左侧与右侧相邻的两根分割线必须平滑淡出至 `opacity: 0`（`120ms ease-out`）**，杜绝细竖线贴在白色/灰白滑块边缘造成脏边打架。该规则完全通过 CSS `:has()` 与兄弟选择器实现，零 JS 状态同步。
10. **零字重抖动**：全部选项在静息、悬停、激活态全程锁定 `font-weight: 500`，仅以 `--ol-color-fg-muted` → `--ol-color-fg` 墨水对比度区分激活状态，确保兄弟宽度 `0px` 偏移。
11. **等宽模式与自适应宽度模式**：
    - `equalWidth={true}`（如时间窗 `1h / 6h / 24h / 7d` 或主题切换 3 图标）：采用 CSS Grid `grid-template-columns: repeat(N, minmax(0, 1fr))`，滑块宽度严格对齐单格，节奏最整齐。
    - `equalWidth={false}`（默认，文案长短差异显著如 *All / Incidents / Maintenance*）：采用 `inline-flex`，各选项拥有统一水平内边距（如 `px-3`），严禁出现某一短选项留白过空或长选项被截断。
12. **数字与计数徽章等宽**：选项内若带数字或微计数（如 `Errors 12`），强制 `font-variant-numeric: tabular-nums`，避免数值刷新导致滑块宽度抖动。

### 四、纯 GPU 合成层滑块动效（根治重排漏洞）

13. **彻底禁止 `left / top / width / height` 过渡动画**：
    - 滑块节点采用固定基准尺寸（如 `width: 1px; height: 100%` 或初始测量宽并由 `transform-origin: left top` 缩放，或在等宽 Grid 模式下 `width: calc((100% - 2 * pad) / N)`），切换时**仅动画 `transform: translate3d(var(--ol-thumb-x), 0, 0) scaleX(var(--ol-thumb-scale-x))`**（注：若因圆角缩放畸变需避免非等比 `scaleX`，允许将滑块拆分为无缩放外框定位或通过 `clip-path: inset(0 var(--ol-clip-end) 0 var(--ol-clip-start) round var(--ol-r-inner))` 实现 100% 零圆角畸变、零 Layout 重排的合成层滑块！优先推荐 `clip-path: inset(...)` 或等宽模式纯 `translate3d`，两者在 Chromium Blink 中均不触发布局重排且圆角永不变形）。
14. **首帧无动画与防漂移**：首帧 `useLayoutEffect` 同步写入位置并保持 `data-animate="false"`；下一帧 `rAF` 开启 `data-animate="true"`；同时订阅 `document.fonts.ready` 与 `ResizeObserver`（监听容器 + 所有子选项），防止字体加载、密度切换或窗口缩放造成滑块错位。
15. **动效时长与克制阻尼**：滑动时长控制在 **`160ms–200ms`**（严禁超过 `200ms`），缓动采用 `ease-out` 或 Apple WWDC23 弹簧 `bounce: 0`（取消旧版 `scaleX(1.06) scaleY(0.95)` 夸张拉伸橡皮泥动画与 `360ms` 慢过冲 `cubic-bezier(0.22, 1.2, 0.36, 1)`）。可中断重定位，快速连点无卡顿。
16. **零死区热区与触控 44px**：外槽内边距仅 `2px`，相邻选项按钮边缘紧贴零缝隙死区；桌面高度支持 `xs (24px)` / `sm (28px)` / `md (32px)`，在 `@media (pointer: coarse)` 下槽内按钮自动扩展至 `min-block-size: 40px`（连同外槽总高 `>= 44px`）以满足触控热区标准。
17. **RTL 完整镜像**：全部间距、内圆角、滑块偏移坐标（`inset-inline-start` / `clip-path` 逻辑方向）及 `ArrowLeft`/`ArrowRight` 方向键在 `dir="rtl"` 下完整镜像反转。
18. **Strict CSP 与无障碍降级**：
    - 零 JSX `style={{}}`、零 `setAttribute('style')`、零 `<style>` 标签；动态坐标仅经 CSSOM `el.style.setProperty('--ol-...', ...)` 写入预声明自定义属性。
    - `@media (prefers-reduced-motion: reduce)` 下将滑块过渡时长折叠为 `transition-duration: 0.01ms`（保留 `transitionend` 事件触发生命周期，严禁裸写 `transition: none`，详见 [系统偏好响应](../behavior/preferences.md)）。
    - `@media (forced-colors: active)` 下隐藏装饰滑块，直接为 `[aria-checked="true"]` 应用 `background-color: Highlight; color: HighlightText; outline: 2px solid Highlight;`。

## 状态矩阵

| 状态 | 选项文本 | 滑块/背景表现 | 相邻内分割线 | 焦点环 (`:focus-visible`) |
| :--- | :--- | :--- | :--- | :--- |
| `Unchecked Rest` | `--ol-color-fg-muted` (`500`) | 透明（透出槽底） | 可见（若相邻也未选） | 无 |
| `Unchecked Hover` (`hover: hover`) | `--ol-color-fg` | 透明或极微 `--ol-color-fill-subtle` | **左右两侧淡出 `opacity: 0`** | 无 |
| `Checked (Light)` | `--ol-color-fg` (`500`) | 纯白瓷 `#ffffff` + 轻接触影 + `0.5px` 细边 | **左右两侧淡出 `opacity: 0`** | 无 |
| `Checked (Dark)` | `--ol-color-fg` (`500`) | 中性高阶哑光灰（明度步进 `<= 12%`）+ 顶 `1px` 微亮边 | **左右两侧淡出 `opacity: 0`** | 无 |
| `Pressed` (`:active`) | `--ol-color-fg` | 滑块微缩 `scale(0.98)`（`80ms`）或即时切换 | 淡出 | 无 |
| `Focus-Visible` | 保持当前态 | 保持当前态 | 两侧淡出 | `2px solid --ol-color-focus-ring`（内嵌 `outline-offset: -2px` 防裁切） |
| `Disabled` | `opacity: 0.45` | 槽整体或单项降透，不可交互 | 保持低对比 | 不可聚焦 |

## 现有实现审计

审计 `packages/registry/src/components/ui/sliding-glass-tabs.tsx`（L1–L183）、`tabs.tsx`（L21–L127）与 `openlinkos.css`（L530–L576、L798–L846、L986–L1044），确认 **8 项高优先级缺陷**：

1. **严重的布局重排动画（Layout Thrashing）**：`sliding-glass-tabs.tsx` L62–L65 直接写 `pillEl.style.left / top / width / height`，且 `openlinkos.css` L807–L810 对 `left 360ms`、`top 320ms`、`width 320ms` 做 CSS 过渡，每帧触发主线程 Layout 重排，直接违背 Axiom 8 零重排铁律。**修复**：改用纯 `clip-path: inset(...)` 或等宽 `translate3d` 合成层动画，严禁过渡几何盒属性。
2. **暗色模式发光蓝胶囊泛滥**：`openlinkos.css` L1006–L1044 与 L1103–L1133 在暗色模式下将滑块强行涂成实心亮蓝径向高光 + `0 0 12px` 外发光，导致 9px 模糊法下整屏焦点崩溃。**修复**：浅色与暗色统一回归中性抬升表面。
3. **WAI-ARIA 语义错配**：`sliding-glass-tabs.tsx` L141、L165 写死 `role="tablist"` 与 `role="tab"`，但调用方（如过滤条、视图切换、主题切换）根本没有对应 `tabpanel`。**修复**：改为 `@base-ui/react/radio-group`（`role="radiogroup"` / `role="radio"`）。
4. **三套重复实现并存**：`tabs.tsx(segmented)`、`sliding-glass-tabs.tsx`、`apps/showcase` `SlidingSegmentedTrack` 功能高度重叠且样式分叉。**修复**：合并为单一 `SegmentedControl` 原语并废弃旧文件。
5. **缺少自隐内分割线与等宽网格模式**：3–5 个选项时缺少视觉隔断；且外槽 `rounded-full` 配 `p-1` 在折行保护 `data-wrapped="true"` 时直接退化成方形，违背分段器不可折行原则。**修复**：实现 CSS `:has()` 驱动的自隐内分割线，强制 `2–5` 项单行不折行。
6. **激活态加粗未防抖**：`openlinkos.css` L562、L841 在 `[data-active]` 时切 `font-weight: 600` 引发横向抖动。**修复**：全程固定 `font-weight: 500`。
7. **RTL 键盘方向缺失与指针焦点拦截**：`sliding-glass-tabs.tsx` L119–L122 未反转 RTL 方向键；L171 `onPointerDown` 强行 `e.preventDefault()` 阻断标准焦点；L103–L108 夸张的 `data-stretching` `scaleX(1.06)` 拉伸定时器和 `360ms` 慢过冲破坏现代克制手感。**修复**：补齐 RTL 逻辑方向判断、移除 `preventDefault()` 与橡皮泥拉伸动画，收敛时长至 `160ms–200ms`。
8. **缺失 `document.fonts.ready` 与子项 `ResizeObserver`**：`sliding-glass-tabs.tsx` L77 仅监听外容器，未监听子选项变化及字体加载，导致字宽更新后滑块错位。**修复**：补齐字体就绪回调与全子项观测。

## 自动化验收条件

1. **语义合规断言**：Playwright 检查 `SegmentedControl` DOM 树确认根元素为 `role="radiogroup"`（或 `role="group"`）且内部零 `role="tablist"` / `role="tab"` 节点；`axe-core` 零违例。
2. **暗色焦点克制断言（Token + Blur Test）**：校验暗色模式下激活滑块的 `background-color` 饱和度（OKLCH Chroma `C < 0.03`）为中性灰阶，且 `box-shadow` 不含彩色外发光，与槽底明度差 `<= 12%` HSB。
3. **零重排动画断言**：校验滑块计算样式 `transition-property` 不包含 `left`、`top`、`right`、`bottom`、`width`、`height`；切项前后相邻未选按钮 `left` / `width` 漂移严格等于 `0px`。
4. **同心圆角精确断言**：读取外槽计算后的 `border-top-left-radius`（`R_outer`）与 `padding-left`（`pad`），断言滑块计算后的 `border-top-left-radius` 严格等于 `max(0, R_outer - pad)`（误差 `<= 0.5px`）。
5. **自隐分割线断言**：在 4 项分段器中选中第 2 项时，断言第 1–2 项之间与第 2–3 项之间的分割线计算 `opacity === "0"`，而第 3–4 项之间的分割线计算 `opacity > 0`。
6. **Strict CSP 与 RTL 断言**：`STRICT_CSP` 下零违例、零 `<style>`；`dir="rtl"` 下按 `ArrowLeft` 焦点向下一项移动，`ArrowRight` 向上一项移动。
