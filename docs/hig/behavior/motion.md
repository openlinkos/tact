# 动效物理（Motion）

## 唯一职责

本规范仅定义界面元素在时间轴上的物理运动规则，涵盖频率过滤阈值、时长上限、缓动曲线、双参数弹簧约束、可中断性、合成层渲染安全、源点感知缩放、原生 CSS 离散过渡能力。

本规范不负责状态机语义定义（见 [states.md](./states.md)）、延迟感知分级反馈策略（见 [feedback.md](./feedback.md)）、减弱动效系统偏好覆盖规则（见 [preferences.md](./preferences.md)），也不定义具体组件的局部动画参数（见各组件规范，如 [tabs.md](../components/tabs.md)、[dialog.md](../components/dialog.md)、[thinking-orb.md](../components/thinking-orb.md)）。

---

## 第一性原理

1. **动效是空间因果关系的解释器，而非装饰品**：人眼需要动效理解“浮层从哪个触发器展开”“面板向哪侧收起”“操作是否已承接物理冲量”。凡无法解释空间来源或物理反馈的装饰性缓动，本质上都是在偷走用户时间。
2. **第一过滤器是操作频率（Frequency Filter）**：每日触发数十至上百次的高频生产力操作，任何 150ms 的过渡都会迅速从“丝滑”退化为“黏滞阻塞”。高频操作必须 0ms 瞬达；低频或强空间转场才配额动画预算。
3. **起速决定体感速度（Ease-Out Supremacy）**：真实世界物体受力瞬间达到初速度随后受阻减速（`ease-out`）。`ease-in` 前段迟缓、末段急刹，在同等毫秒数下体感延迟几乎翻倍，严禁用于 UI 交互入场与退场。
4. **物理弹簧核心价值是初速度衔接与可中断性（Interruptibility），而非弹跳（Bouncy）**：用户连续快速点击或半途折返手势时，动效必须从当前帧位置无缝重定向至新目标，绝不可跳回起点或锁死输入。
5. **合成层隔离保障 120Hz 零掉帧**：主线程在 React 19 渲染或数据更新期间极易产生长任务；仅将动效限定于 GPU 合成层属性（`transform`、`opacity`、`clip-path`）并遵守 Chromium Metal 合成安全红线，才能守住 `p95 <= 16.7ms`（60Hz）乃至 `8.3ms`（120Hz）帧预算。

---

## 量化规范

### 1. 操作频率动效预算表

| 频率层级 | 典型场景 | 时长预算 | 强制行为 |
| :--- | :--- | :--- | :--- |
| **极高频（Zero-Motion）** | 键盘快捷键唤起 Command Palette（`Cmd+K`）、右键 Context Menu 打开、列表项高频增删/上下方向键移动、明暗主题切换、暖机态 Tooltip 切换（`[data-instant]`） | **`0ms`** | 彻底取消 `transition`；主题切换瞬间对 `:root` 施加瞬态抑制类（如 `[data-theme-switching]`），下一帧移除，杜绝跨元素变色步调错乱 |
| **高频微交互（Tactile）** | 按钮 `:active` 按压、开关滑块拨动、焦点环/边框变色、桌面首次 Tooltip 淡入 | **`80ms–160ms`** | 推荐：Tooltip `125ms`，按钮按压 `160ms`，色彩微调 `80ms–120ms` |
| **中频空间展开（Overlay）** | Popover / 指针触发 HUD、Select 下拉、Menu、Segmented Control / Tabs 滑块位移 | **`80ms–200ms`** | 推荐：Popover / 指针 HUD `80ms–120ms`，Select / Menu `120ms–180ms`，Tabs / SegmentedControl 滑块 `160ms–200ms`；**日常 UI 严格 `<= 200ms`** |
| **低频大视口转场（Modal / Sheet）** | Dialog 模态框、Drawer / Sheet 抽屉、Toast 滑入、Same-Document View Transitions | **`200ms–260ms`**（硬上限 **`< 300ms`**） | 退场通常比入场快 `20%–30%`（如入场 `220ms`、退场 `160ms`），尽快让位给下一操作 |
| **流式内容与数据到达（Non-Blocking）** | 图表柱体/折线绘制、Skeleton 骨架微光、AI 流式态（`ThinkingOrb` / `BorderBeam`） | 不阻塞交互 | 严禁阻塞点击与焦点；遵守 [preferences.md](./preferences.md) 减弱动效回退与 `rAF` 休眠 |

### 2. Tooltip 暖机模式（Warm-Up Instant Switching）

基于 `@base-ui/react` 的 `TooltipProvider` 暖机机制：
- **冷启动（首次悬停）**：延迟 **`300ms–400ms`** 出现，防止鼠标路过工具栏时满屏闪烁；以 **`125ms ease-out`** + `scale(0.95) -> scale(1)` 淡入。
- **热切换（暖机窗口内移至相邻触发器）**：检测到 `@base-ui/react` 写入的 `[data-instant]` 状态属性时，强制覆盖 **`transition-duration: 0ms`** 与 **`0ms` 延迟**，实现相邻提示瞬间切换。
- **当前仓库对齐提示**：现有 `packages/registry/src/components/ui/tooltip.tsx` 需移除过冲曲线 `ease-spring` 并补充 `data-[instant]:duration-0 data-[instant]:transition-none`。

### 3. 缓动曲线与现有 Token 迁移 contract

| 动效类别 | 允许曲线 | 物理语义 | 禁用曲线 |
| :--- | :--- | :--- | :--- |
| **元素入场（Enter）** | `cubic-bezier(0.16, 1, 0.3, 1)`（强 `ease-out`） | 快速响应触发，柔磁吸落位 | **严禁 `ease-in`**、`linear` |
| **元素退场（Exit）** | `cubic-bezier(0.22, 1, 0.36, 1)`（快 `ease-out`，时长压缩至入场 70%–80%） | 立即开始撤离，消除粘连感 | **严禁 `ease-in`**（*注意：现有 `motion.tokens.json` 中 `--ol-ease-exit: [0.4, 0, 1, 1]` 属于 `ease-in`，v3 Token 重构时须迁移为快 `ease-out`*） |
| **屏幕内既有元素位移/变形（Move / Morph）** | `cubic-bezier(0.45, 0, 0.2, 1)` 或柔和 `ease-in-out`（短程 Tab 滑块可用 `ease-out` `[0.22, 1, 0.36, 1]`） | 既有物体起停均有加速与减速，符合物理惯性 | 严禁大振幅过冲曲线 |
| **连续循环/色度微变（Continuous）** | 仅限 `opacity` / `color` 线性或正弦周期（如 `ThinkingOrb` 呼吸） | 匀速无顿挫 | 严禁用于离散开关状态 |

### 4. Apple WWDC23 双参数弹簧协议（`duration` + `bounce`）

在具备物理弹簧驱动能力（JS 物理引擎、SwiftUI/原生适配或 CSS `linear()` 近似采样）的交互中，统一采用 Apple WWDC23 Session 10158 双参数模型替代难以心算的 `mass / stiffness / damping`：

| 参数档位 | `duration` 范围 | `bounce` 范围（`[-1, 1]`） | 适用范围 |
| :--- | :--- | :--- | :--- |
| **Smooth（默认唯一首选）** | `160ms–260ms` | **`0`**（临界阻尼，零过冲） | 95% 常规 UI：Tabs 滑块、Segmented 胶囊、Dialog、Popover、Drawer、Switch |
| **Snappy（克制微弹）** | `140ms–220ms` | **`0.05–0.15`**（绝对上限 `0.15`） | 极少数实体感微控件：Switch 拨动落点、Checkbox 勾选微弹、KineticSlider 释放 |
| **Banned（严禁区间）** | 任意 | **`> 0.15` 需强审；`> 0.40` 绝对禁止** | 严禁用于任何生产 UI（*注意：现有 `motion.tokens.json` 中 `--ol-ease-spring: [0.34, 1.45, 0.64, 1]` 过冲显著超出 `0.15` 等效阈值，须收敛或下线*） |

### 5. 可中断性与现代 Web 平台零内联实现（Strict CSP）

- **首选 CSS `transition` 而非 `@keyframes`**：CSS `transition` 在目标属性变更瞬间自动从当前插值态平滑反转；`@keyframes` 在中途取消类名时会硬切跳回首帧。仅无限循环动画（如 Spinner、ThinkingOrb 脉动）允许使用 `@keyframes`。
- **纯 CSS 离散挂载进出场（`@starting-style` + `transition-behavior: allow-discrete`）**：
  - 配合原生 Popover API（`popover` / `:popover-open`）、`<dialog open>` 或 `@base-ui/react` 的 `[data-starting-style]` / `[data-ending-style]` 数据属性，在 Strict CSP（`style-src 'self'`，零 JSX `style={{}}`、零 `<style>` 注入）下完成 `display: none <-> block` 与 Top-Layer 的平滑过渡：
    ```css
    .ol-overlay-surface {
      opacity: 1;
      transform: scale(1);
      transition:
        opacity var(--ol-duration-normal) var(--ol-ease-enter),
        transform var(--ol-duration-normal) var(--ol-ease-enter),
        display var(--ol-duration-normal) allow-discrete,
        overlay var(--ol-duration-normal) allow-discrete;
    }

    @starting-style {
      .ol-overlay-surface:popover-open {
        opacity: 0;
        transform: scale(0.96);
      }
    }
    ```
- **首帧零飞入（No Initial Flash）**：滑块、指示条类组件首次渲染或水合时必须保持 `data-animate="false"`（`transition: none`），同步完成初始定位后在下一帧置为 `data-animate="true"`，防止指示器从 `0px` 飞入。
- **Scroll-Driven Animations（零 JS 滚动动效）**：横向标签栏边缘渐隐、阅读进度条优先使用 `animation-timeline: scroll(self inline)` + `@property` 实现零主线程监听与零内联样式。

### 6. 源点感知缩放与合成层安全属性

- **严禁从 `scale(0)` 展开**：所有浮层（Tooltip、Menu、Popover、Dialog）缩放起点必须落在 **`scale(0.93)` 至 `scale(0.97)`** 区间并叠加 `opacity: 0 -> 1`：
  - 小型锚定浮层（Tooltip / Menu / Popover）：起始 `scale(0.95–0.97)`，`transform-origin: var(--transform-origin)`（由 `@base-ui/react` 写入或 CSS Anchor Positioning 锚定触发侧）。
  - 居中模态框（Dialog / AlertDialog）：起始 `scale(0.96)`，`transform-origin: center`。
  - 按钮按压反馈（`:active`）：压缩至 **`scale(0.96–0.97)`**，`160ms ease-out`；大面积容器卡片（`width > 240px`）严禁整体缩放，改用微位移或边框/表面明度反馈。
- **合成层白名单**：仅允许对 `transform`（优先 `translate3d` / `scale`）、`opacity`、`clip-path` 做连续位移/形变过渡；对色彩/边框仅允许静态短时 `transition-colors`（`<= 120ms`）。
- **Chromium Metal / Blink 合成安全红线（继承 [csp-and-accessibility.md](../../csp-and-accessibility.md) Axiom 8）**：
  1. 严禁在带 `backdrop-filter` 的元素自身执行 `3D perspective()`、`scaleX()` 或宽高动画（玻璃层必须作为静态 `inset: 0` 背景层与前景缩放层解耦）。
  2. 严禁在 `overflow: hidden` 胶囊内对 `::after` 做 `transform + opacity` 或模糊 `box-shadow` 动画。
  3. 严禁对 `filter`（如 `filter: blur()`、`brightness()`）做 Hover `transition`。
  4. 严禁对 `left`、`top`、`right`、`bottom`、`width`、`height`、`padding`、`margin` 做动画（*必须修复现有 `openlinkos.css` 中 `sliding-glass-tabs` 对 `left/top/width` 的过渡缺陷*）。

---

## 防范红线（Do / Don't）

| 维度 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **频率过滤** | `Cmd+K`、右键菜单、主题切换、暖机态 Tooltip 全部 `0ms` 瞬达 | 给快捷键面板加 `250ms` 缓入或让明暗切换各卡片异步淡变 |
| **时长预算** | 日常交互 `<= 200ms`；大浮层 `< 300ms`；退场快于入场 | 出现 `350ms–600ms` 的慢吞吞下拉框、按钮或模态框 |
| **缓动选择** | 入场/退场统一 `ease-out`；屏幕内位移用 `ease-in-out` | 使用 `ease-in` 做浮层入场/退场，或在普通按钮/Tooltip 滥用过冲 `ease-spring` |
| **弹簧参数** | 默认 `bounce: 0`，微控件上限 `bounce: 0.15` | 出现 `bounce > 0.40` 的果冻弹跳或廉价“AI 模板”摇晃特效 |
| **源点缩放** | 锚定 `transform-origin: var(--transform-origin)`，从 `scale(0.95–0.97)` 淡入 | 从 `scale(0)` 凭空炸出，或忽略触发器方向从中心缩放下拉菜单 |
| **渲染层与 CSP** | 使用 `transform: translate3d(...)` + `opacity` + `@starting-style` + `data-*` 状态类 | 动画 `left/top/width/height/filter`，或在 React JSX 中写 `style={{ transform }}` 违反 Strict CSP |

---

## 可机检不变量

1. **时长上限静态门禁（CSS Lint）**：扫描 `packages/tokens/tokens/motion.tokens.json` 与 `packages/registry/src/styles/`，所有交互组件过渡类（非无限循环 `@keyframes`）的 `transition-duration` 必须 **`<= 260ms`**（常规控件 `<= 200ms`），且存在 `[data-instant]` / `[data-theme-switching]` 零时长规则。
2. **布局属性零动画断言（CSS Lint）**：正则扫描 `transition` 与 `transition-property`，若包含 `left`、`top`、`right`、`bottom`、`width`、`height`、`margin`、`padding`、`filter` 或 `all`，CI 直接失败。
3. **`ease-in` 与超限过冲禁令（Token Test）**：断言 `packages/tokens/tokens/motion.tokens.json` 中任何 `cubicBezier` 满足：禁止纯 `ease-in`（即 `x1 > 0.25 && y1 === 0 && x2 >= 0.9 && y2 === 1`），且纵坐标控制点 `y2 <= 1.15`（杜绝超标过冲）。
4. **帧率与长帧 E2E 门禁（Playwright + Chromium）**：在交互连续中断测试（快速连点 Tabs `1 -> 3 -> 2`、开关 Dialog/Menu）中，断言 `p95` 帧耗时 `<= 16.7ms`，且无布局重排抖动（Layout Shift `=== 0`）。
5. **Strict CSP 零内联断言**：动效触发全程监控 `securitypolicyviolation` 事件数 `=== 0`，DOM 中零 `<style>` 元素注入，源码零 JSX `style={{}}` 与 `setAttribute('style', ...)` 调用，且除白名单 `@base-ui/react` 定位器或 CSSOM `--*` 自定义属性绑定外，零意外 `[style]` 属性节点。

---

## 一手参考

- **Apple WWDC23 Session 10158 — Animate with Springs**：<https://developer.apple.com/videos/play/wwdc2023/10158/>（`duration` + `bounce` 双参数与 `.smooth` / `.snappy` 模型）
- **Emil Kowalski — Why Animations Matter / Great Animations**：<https://emilkowal.ski/ui/great-animations> & <https://emilkowal.ski/ui/7-practical-animation-tips>（频率过滤、`<= 200ms`、`ease-out`、源点 `scale(0.95–0.97)`、可中断性）
- **Rauno Freiberg — Web Interface Guidelines**：<https://github.com/raunofreiberg/interfaces/blob/main/README.md>（高频 0ms 瞬开、主题切换禁过渡、物理响应细节）
- **MDN — CSS `@starting-style` & `transition-behavior: allow-discrete`**：<https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style>
- **MDN — CSS Scroll-Driven Animations**：<https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations>
- **OpenLinkOS CSP & Metal Compositor Safety**：[csp-and-accessibility.md](../../csp-and-accessibility.md)
