# 硬件填充滑块（Slider）

## 唯一职责

本规范仅定义无边框硬件填充滑动条（`ScrubSlider`）、极简轨道变体在严格 CSP 约束下的 SVG 几何填充、刻度标尺、等宽数值读数、指针捕获拖拽、键盘微调交互契约。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 工作室参数检视器（`Speed`、`Scale`、`Thickness`、`Stiffness`、`Damping`、`Bounce`、`Duration`）与高密度工具栏中的连续数值拖拽微调 | **应当使用 `Slider`（默认 `variant="scrub"` / `ScrubSlider`）** | `32px` 填充硬件条将标签、填充进度、刻度与 `tabular-nums` 读数合一，高信噪比且零边框噪音 |
| 空间极窄的行内音视频进度条或轻量范围调节（需要外置标签行与细轨圆囊滑块） | **应当使用 `Slider`（`variant="track"`）** | 保持同一无障碍模型与 Strict CSP SVG 渲染管线 |
| 精确输入离散数值（如端口号、超时秒数、重试次数）或支持键盘直接键入任意数字 | **不应仅用 `Slider`** | 应使用 `NumberField`（或将 `ScrubSlider` 与 `NumberField` 配对） |
| 2–5 项离散互斥档位切换（如 `15m / 1h / 24h`、`Time / Physics`） | **严禁使用 `Slider`** | 应使用 [`SegmentedControl`](./segmented-control.md) |
| 需要超拖橡皮筋物理阻尼或带焦点光斑的展示型动效滑块 | **视场景选用 `KineticSlider`** | `KineticSlider` 面向展示型阻尼动效；生产级 Studio Inspector 默认采用零内联样式的 `Slider` / `ScrubSlider` |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)

## 结构解剖

```text
Slider.Root (data-ol-slider-variant="scrub|track", data-ol-slider-tone="monochrome|accent", contain: layout style)
└── Slider.Bar (.ol-scrub-slider-bar, role="slider", h-8 / 32px, rounded-[8px], border: 0, cursor-ew-resize, touch-none)
    ├── SVG Geometry Layer (viewBox="0 0 240 32", preserveAspectRatio="none", aria-hidden="true")
    │   ├── Tick Marks (<rect> × N, .ol-scrub-slider-tick / .ol-scrub-slider-tick-lit, width=1.25 height=6)
    │   ├── Fill Bar (<rect> .ol-scrub-slider-fill, 拖拽时直接 setAttribute("width", ...) 零内联 style)
    │   └── Vertical Grab Bar (<rect> .ol-scrub-slider-grip, width=2 height=18 rx=1, 直接 setAttribute("x", ...))
    ├── Left Label (pointer-events-none, truncate, text-xs font-medium text-fg-muted)
    └── Right Readout (pointer-events-none, shrink-0, font-mono text-xs font-medium text-fg tabular-nums)
```

## 微观工艺细则

### 一、无边框硬件倒角填充条（`DialKit` × `React Bits` × `libraries.dev` 工艺）

1. **几何与表面契约**：
   - 默认 `scrub` 变体高度锁定 **`32px`（`h-8`）**、圆角 **`8px`**、**`border: 0`**，底槽使用 `--ol-surface-pill-subtle` 配内凹倒角阴影 `--ol-shadow-bezel-inner`（拖拽态升至 `--ol-surface-pill-subtle-hover` 与 `--ol-shadow-pill-active`），消除传统 `1px solid` 灰框噪音。
   - **双极单色默认（98% 纯碳/纯瓷克制律）**：默认 `tone="monochrome"`，填充层 `.ol-scrub-slider-fill` 绑定 `--ol-color-gray-alpha-4`（浅色瓷面 `rgb(0 0 0 / 0.10)` 覆盖 `0.04` 槽底，暗色碳面 `rgb(255 255 255 / 0.12)` 覆盖 `0.04` 槽底），拖拽态 `[data-dragging="true"]` 步进至 `--ol-color-gray-alpha-5`；`2px` 垂直抓手条由 `--ol-color-fg-muted` 提亮至 `--ol-color-fg`。仅在显式声明 `tone="accent"` 时接入 `--ol-accent-tint-bg` 与 `--ol-color-accent-solid`。
2. **微刻度标尺与等宽数值读数**：
   - 内嵌等距微刻度（默认 `ticks={8}`，上限 `24`，传 `0` 隐藏），已扫过区域自动切换 `.ol-scrub-slider-tick-lit`（`--ol-color-gray-alpha-6`），未扫过区域保持 `.ol-scrub-slider-tick`（`--ol-color-gray-alpha-4`）。
   - 右侧数值读数强制 `font-mono` + `tabular-nums`，并与左侧标签维持 `z-[1]` 且 `pointer-events-none` 悬浮于 SVG 填充层之上，拖拽全程零横向字符抖动。

### 二、严格 CSP SVG 属性驱动（Zero Inline Style）

3. **绝对零内联 `style=""`**：
   - 严禁通过 JSX `style={{ width: `${pct}%` }}` 或 `el.style.width` 驱动进度条；全部填充宽度与抓手坐标通过 SVG `<rect>` 几何属性（`width`、`x`）直接更新，并配合直接文本节点写入（`firstChild.nodeValue`）刷新读数，实现 `120Hz` 零重排跟手拖拽且在 `style-src 'self'` 下保持 **0 CSP 违例、0 `<style>`、0 `[style]` 属性**。
   - 外层容器声明 `contain: layout style`，防止高频数值变化向父级检视器外溢重排。

### 三、指针捕获、量化步进与无障碍交互

4. **1:1 指针捕获拖拽**：
   - `onPointerDown` 测量轨道边界矩形、设置 `data-dragging="true"` 并调用 `setPointerCapture`（对合成 `PointerEvent` 的捕获异常做静默降级防护）；`onPointerMove` 实时量化 `step`（处理浮点小数精度与 `step <= 0` 边界）并触发 `onScrub` 与 `onValueChange` / `onChange`；`onPointerUp` / `onPointerCancel` 释放捕获并清除 `data-dragging`。
   - 轨道声明 `touch-none`，避免触屏横向拖拽触发页面滚动。
5. **完整 WAI-ARIA 键盘协议**：
   - `role="slider"`、`tabIndex={disabled ? -1 : 0}`、同步维护 `aria-valuemin`、`aria-valuemax`、`aria-valuenow`、`aria-valuetext`（使用 `formatValue` 格式化后的可读字符串）与 `aria-disabled`。
   - 支持 `ArrowRight` / `ArrowUp`（`+step`）、`ArrowLeft` / `ArrowDown`（`-step`）、`PageUp` / `PageDown`（`±10 × step`）、`Home`（`min`）、`End`（`max`），按后 `preventDefault()` 防止视口滚动。
6. **高对比度与系统偏好回退**：
   - `:focus-visible` 呈现清晰 `2px solid var(--ol-color-focus-ring)` 外框；`@media (prefers-contrast: more)` 与 `@media (forced-colors: active)` 下为 `.ol-scrub-slider-bar` 恢复显式实体边框并确保填充与抓手在系统高对比度下可见；`disabled` 态降透明度至 `0.45`、切换 `cursor-not-allowed` 并拦截全部指针与键盘变更。

## 状态矩阵

| 状态 | 轨道底槽 | 填充条 (`.ol-scrub-slider-fill`) | 抓手 (`.ol-scrub-slider-grip`) | 行为约束 |
| :--- | :--- | :--- | :--- | :--- |
| `Rest` | `--ol-surface-pill-subtle` + `--ol-shadow-bezel-inner` | `--ol-color-gray-alpha-4`（`accent` 用 `--ol-accent-tint-bg`） | `--ol-color-fg-muted`（`accent` 用 `--ol-color-accent-solid`） | 悬停显示 `cursor-ew-resize` |
| `Dragging` | `--ol-surface-pill-subtle-hover` + `--ol-shadow-pill-active` | `--ol-color-gray-alpha-5` | `--ol-color-fg` | `data-dragging="true"`，1:1 SVG 实时更新 |
| `Focus-Visible` | 同 `Rest` + `2px` `--ol-color-focus-ring` | 同 `Rest` | 同 `Rest` | 键盘微调即时生效 |
| `Disabled` | `opacity: 0.45`，`cursor-not-allowed` | 静止锁定 | 静止锁定 | `tabIndex=-1`、`aria-disabled="true"`，阻断输入 |

## 自动化验收条件

1. **Strict CSP 与零内联样式断言（Playwright Chromium）**：在 `style-src 'self'` 下挂载 `Slider`（`scrub` 与 `track` 变体）及 `ScrubSlider` 别名，断言 `securitypolicyviolation === 0`、`<style>` 计数 `=== 0`、组件子树内 `[style]` 属性节点数 `=== 0`。
2. **键盘与指针拖拽同步断言**：依次发送 `ArrowRight`、`PageUp`、`Home`、`End`、`ArrowLeft` 并执行鼠标横向指针拖拽，断言 `aria-valuenow`、`aria-valuetext`、SVG `.ol-scrub-slider-fill` `width` 属性及 `.ol-scrub-slider-grip` `x` 属性全部同步更新。
3. **双极可见性断言**：在暗色纯碳（`#121212`/`#1b1b1b`）与浅色纯瓷（`#f6f6f6`/`#f8f8f8`）背景下，断言填充层计算颜色与底槽具备清晰视觉区分，且 `disabled` 态不响应键盘或指针改值。
