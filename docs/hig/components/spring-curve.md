# 阻尼弹簧曲线器（SpringCurve）

## 唯一职责

本规范仅定义阻尼谐振弹簧阶跃响应曲线器（`SpringCurve`）在严格 CSP 约束下的解析 SVG 轨迹绘制、时间/物理双参数映射、过冲安全边界、直接指针调参交互契约。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 动效工作室、参数检视器（`DialKit` 风格 Inspector）或组件 Playground 中实时可视化弹簧阶跃响应、阻尼比与稳定时间 | **应当使用 `SpringCurve`** | 解析求解二阶阻尼谐振方程，将抽象弹簧参数直译为精确的 `0 → 1.0` 响应波形 |
| 展示业务指标时序折线（CPU、延迟、吞吐、营收趋势） | **严禁使用 `SpringCurve`** | 应使用 `ChartBridge`（OKLCH 8 色系 + Machado CVD 校验）或 `OpticalTelemetryCard` |
| 作为普通装饰背景动画贴在非动效相关页面或常规运营卡片内 | **严禁滥用** | 仅限动效方法论、物理参数调试或组件工作室使用 |
| 需要用固定预设曲线（`ease-out` / `standard`）直接驱动 CSS 过渡 | **直接使用动效令牌** | 遵循 [动效物理（`motion.md`）](../behavior/motion.md) 中的 `--ol-ease-*` 与 `--ol-duration-*` |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)

## 结构解剖

```text
SpringCurve.Root (.ol-spring-curve, border: 0, rounded-[14px], --ol-surface-well, --ol-shadow-bezel-inner, data-ol-curve-tone="monochrome|accent", data-ol-curve-mode="physics|time")
├── Plot Viewport (relative h-28 / 112px, w-full)
│   └── SVG Plotter (viewBox="0 0 240 120", preserveAspectRatio="none", role="img", aria-label)
│       ├── [Optional Grid] (.ol-spring-curve-grid, 4 纵 × 3 横极细辅助线, vector-effect="non-scaling-stroke")
│       ├── Target Reference Line (.ol-spring-curve-target, y = 1.0 虚线 stroke-dasharray: 3 3)
│       ├── Area Fill (<path> .ol-spring-curve-area, 曲线下方柔和单色面积填充)
│       ├── Trajectory Stroke (<path> .ol-spring-curve-path, 96 点解析阻尼谐振轨迹)
│       └── [Optional Peak Handle] (<circle r=4> .ol-spring-curve-handle, interactive=true 时显示于响应峰值点)
└── [Optional Metrics Footer] (showMetrics=true 时显示: ζ 阻尼比 · +overshoot% · settleMs, font-mono tabular-nums)
```

## 微观工艺细则

### 一、二阶阻尼谐振解析方程与双参数模式（`Time` / `Physics`）

1. **精确解析求解（零离散数值漂移）**：
   - 组件导出纯函数 `evaluateSpring(t, stiffness, damping, mass)`，按 $y(0) = 0, y'(0) = 0, y(\infty) = 1$ 解析求解欠阻尼（$\zeta < 1$）、临界阻尼（$|\zeta - 1| < 10^{-4}$）与过阻尼（$\zeta > 1$）三段闭式解，在归一化视图窗口内均匀采样 `96` 点生成平滑 SVG `<path>`。
   - **纵轴刻度锁定 `MAX_Y = 1.48`**：确保高过冲调试曲线完整落于画布内且 `y = 1.0` 虚线基准线位于稳定视觉黄金区，不因参数变化跳动高度（配合固定 `h-28` 高度严格守住 [stability.md](../behavior/stability.md)）。
2. **`Physics` 与 `Time` 双向映射**：
   - **`mode="physics"`（默认）**：直接接收 `stiffness`（`20..2000`，默认 `320`）、`damping`（`2..160`，默认 `24`）、`mass`（默认 `1`），并通过 `springPhysicsToDurationBounce` 反向导出等效感知时长与回弹值。
   - **`mode="time"`**：遵循 Apple WWDC23 / `DialKit` 感知双参数模型，接收 `duration`（`0.12..2.5s`，默认 `0.55`）与 `bounce`（`-0.6..0.88`，默认 `0.25`），通过 `springDurationBounceToPhysics` 精确映射为刚度与阻尼。

### 二、过冲约束指导（联动 [`motion.md`](../behavior/motion.md)）

3. **生产 UI 过冲安全分级**：
   - **临界阻尼基线（`bounce = 0`，$\zeta = 1.00$，过冲 `0%`）**：覆盖 95% 生产交互（Tabs、SegmentedControl、Popover、Dialog、Drawer），曲线单调贴合 `1.0` 虚线无回弹。
   - **克制微弹区间（`0 < bounce <= 0.15`，$\zeta \ge 0.85$，过冲 `<= 1%`）**：仅用于少数具实体阻尼感的微控件（Switch、Checkbox、滑块释放）。
   - **实验审视区间（`0.15 < bounce <= 0.40`）**：允许在 Studio 中借助 `SpringCurve` 直观观察欠阻尼振荡与 2% 稳定时间（`settleMs`），生产落地需显式评审。
   - **生产禁区（`bounce > 0.40`）**：严禁直接发布至高频日常业务 UI，防止出现廉价果冻摇晃与晕动风险。

### 三、纯碳凹陷井质感、严格 CSP 与直接指针调参

4. **无边框纯碳/纯瓷光学井与单色默认**：
   - 外框 `.ol-spring-curve` 采用 `border: 0`、`rounded-[14px]`、`--ol-surface-well`（暗 `#101010` / 浅 `#f0f0f0`）与 `--ol-shadow-bezel-inner` 内凹环，默认 `tone="monochrome"` 以纯白/深碳线条绘制主轨迹，零霓虹蓝光晕；显式传入 `tone="accent"` 时切换为当前宝石主色轨迹与柔和半透明面积。
   - 所有网格线与参考线声明 `vector-effect: non-scaling-stroke`，在任意容器宽度缩放下保持锐利 `1px` 发丝线。
5. **交互式直操峰值句柄（`interactive={true}`）**：
   - 开启 `interactive` 时在响应峰值坐标渲染可感知圆点句柄 `.ol-spring-curve-handle`，支持 `setPointerCapture` 拖拽：水平轴映射感知 `duration`，垂直轴映射 `bounce`，实时回传完整 `{ stiffness, damping, mass, duration, bounce }` 五元组驱动配对的 [`ScrubSlider`](./slider.md) 与动画预览靶块。
6. **严格 CSP 与无障碍**：
   - 全部曲线与面积通过静态 SVG `<path d="...">` 与 `<line>`/`<circle>` 几何属性渲染，**零 JSX `style={{}}`、零 `<style>` 标签、零运行时 CSS 注入**。
   - `<svg>` 具备 `role="img"` 与语义化 `aria-label`；开启 `showMetrics` 时底部指标条使用 `font-mono tabular-nums` 避免数值变更引发布局抖动；`@media (forced-colors: active)` 下保持实体边框与高对比度描边可见。

## 状态矩阵

| 模式 / 状态 | 参数源 | 目标线 (`y = 1.0`) | 句柄交互 | 指标栏 (`showMetrics`) |
| :--- | :--- | :--- | :--- | :--- |
| `mode="physics"` | `stiffness`, `damping`, `mass` | 虚线基准（`stroke-dasharray: 3 3`） | `interactive=false` 隐藏 | 显示推导 `ζ`、`+overshoot%`、`settleMs` |
| `mode="time"` | `duration`, `bounce`, `mass` | 虚线基准 | `interactive=false` 隐藏 | 同左，与 `ScrubSlider` 实时同步 |
| `interactive={true}` | 指针拖拽双向同步 | 虚线基准 | 峰值点显示 `<circle r=4>`，`cursor-crosshair` | 拖拽中实时刷新零抖动 |
| `tone="accent"` | 同上 | 虚线基准 | 主色实心圆点 | 同左 |

## 自动化验收条件

1. **严格 CSP 与解析路径断言（Playwright Chromium）**：在 `style-src 'self'` 下挂载 `SpringCurve`，断言 `securitypolicyviolation === 0`、零 `<style>`、零 `[style]` 属性、SVG `.ol-spring-curve-path` 包含合法 `M ... L ...` 路径且无 `NaN`。
2. **参数响应与双模式断言**：修改 `stiffness`/`damping`（`mode="physics"`）或切换 `mode="time"` 修改 `duration`/`bounce` 后，断言 `<path d>` 属性发生确定性变化且过冲百分比与解析解一致。
3. **固定高度稳定性断言**：在 `Time ↔ Physics` 模式切换及极端参数（`bounce = -0.5` 至 `0.85`）变化过程中，断言组件外框高度增量 `|ΔH| === 0px`。
