# 语境轴三：输入模态（Input Modality）

## 唯一职责

本文档唯一负责定义输入模态（Input Modality）这一独立语境轴，规范界面面对 `Fine Pointer`、`Coarse Touch`、`Keyboard`、`Voice` 四类输入通道动态并存时的热区几何、悬停隔离、焦点导航、语音转写推导规则。

---

## 第一性原理

1. **输入通道的多重共存性（Multimodal Coexistence）**：现代设备极少只具备单一输入通道——带触控板的 iPad、触屏笔记本、外接蓝牙键盘的手机、内置麦克风的桌面工作站都会在**同一会话中途动态切换输入方式**。因此本轴取值始终是一个**非空集合**（标明主模态与兼容次模态），严禁通过一次性设备侦测锁死某一种交互模型。
2. **费茨定律与物理接触误差（Fitts's Law & Contact Precision）**：
   - `Fine Pointer`（鼠标、高精度触控板、手写笔）具备 `1px` 级定位精度与**悬停前瞻（Hover Preview）**能力，能够安全操控高密度工具栏与渐进显露操作；
   - `Coarse Touch`（人手食指/拇指）接触面积约 `7–10mm`（约 `44–48px`），既无可靠悬停态，又伴随手指遮挡屏幕的物理盲区，必须提供不可妥协的隐形或显性触控热区、零粘滞悬停隔离与拇指可达域排布；
   - `Keyboard` 为一维/二维离散焦点跳变模型，依赖清晰可见的 `:focus-visible` 轮廓、可预测的 Roving Tabindex、低认知负担的命令面板与单键/组合快捷键；
   - `Voice` 属于**无空间坐标的时序自然语言通道**，需要显式唤醒态（Push-to-Talk / Wake）、实时声纹波形、流式转写校验与免视觉确认回执。
3. **热区与视觉外框解耦（Hit-Slop Decoupling）**：兼容 `Coarse Touch` 绝不意味着把桌面端精致的 `16px–20px` 图标按钮粗暴拉大成臃肿圆球。按 Apple HIG 触控共存原则，可通过内边距或透明 `::before` 伪元素在视觉轮廓外无缝扩张不可见点击热区至 `≥ 44×44px`，同时保持视觉几何与光学对齐洁净无损。
4. **键盘一等公民不变量**：任何 `Fine Pointer` 可触发的操作（含悬停菜单、行内快捷按钮、拖拽排序、右键上下文菜单）必须存在**100% 功能对等**的 `Keyboard` 操作路径，这是 WCAG 2.2 AA 与专业开发者工具效率的共同基线。

---

## 坐标取值

输入模态允许组合声明（例如桌面工作台为 `Keyboard + Fine Pointer`，混合平板为 `Coarse Touch + Fine Pointer + Keyboard`），各离散模态定义如下：

| 坐标值 | 物理设备与能力检测信号 | 定位精度与物理特征 | 核心交互契约 |
| :--- | :--- | :--- | :--- |
| **`Fine Pointer`** | 鼠标、触控板、触控笔；`@media (pointer: fine)` 且 `@media (hover: hover)` | 亚毫米级 `1px` 精度；具备悬停态、滚轮、右键、拖拽 | 支持悬停预显、紧凑工具栏、预测三角锥子菜单、右键上下文菜单、`mousedown` 即时菜单触发 |
| **`Coarse Touch`** | 手机、平板手指直触；`@media (pointer: coarse)` 或 `@media (any-pointer: coarse)` | 指腹接触 `≈ 44–48px`；**无悬停态**；存在手指遮挡与误触边缘 | 热区强制 `≥ 44×44px`；全部 `:hover` 隔离在 `@media (hover: hover)` 内；支持原生惯性滚动、底部 Sheet 与滑动手势（均须配显式按钮替代） |
| **`Keyboard`** | 物理/外接键盘、开关控制、屏幕阅读器键盘模型；触发 `:focus-visible` | 零二维指针坐标；按 DOM 顺序或 Roving Tabindex 离散步进 | 全功能键盘可达、`:focus-visible` 高对比环、Roving Tabindex、Escape 逐层退场、`Cmd/Ctrl+K` 命令面板、`/` 页内搜索、免鼠标表单提交 |
| **`Voice`** | 系统麦克风、听写键、语音交互代理（Push-to-Talk / Hands-Free） | 零坐标、高环境噪音不确定性、时序流式文本输入 | 显式采集/静音状态指示（麦克风权限与隐私红点）、实时声学波形/流式转写预览、提交前可编辑修正、支持语音打断（Barge-in）与文本静音回退 |

---

## 推导规则

| 目标原子规范 | `Fine Pointer` | `Coarse Touch` | `Keyboard` | `Voice` |
| :--- | :--- | :--- | :--- | :--- |
| **[`../behavior/hit-target.md`](../behavior/hit-target.md)** | 桌面常规控件满足 WCAG 2.5.8 `≥ 24×24px`（标准按钮/标签 `32–36px`）；相邻列表项零死区；子菜单启用预测三角锥 | 强制升级至 WCAG 2.5.5 / Apple HIG `≥ 44×44px`（原生高度或透明 `::before` 扩展热区）；相邻交互点留防误触安全间距 | 不依赖二维像素面积，但须确保聚焦元素在滚动容器内 `scrollIntoView({ block: 'nearest', inline: 'nearest' })` 完整可见 | 主唤醒/停止按钮在触控端满足 `≥ 48×48px`（或提供专用快捷键如 `Space` 长按 / `Cmd+Shift+V`） |
| **[`../behavior/states.md`](../behavior/states.md)** | 完整呈现 `Hover`、`Active` 状态；悬停显露的次级行操作（如复制/删除）必须可被稳定移入 | **严禁依赖 `Hover` 暴露关键功能**；所有 `:hover` 样式包在 `@media (hover: hover)` 防止触控粘滞；强化 `:active` 瞬时按压反馈 | 严格分离 `:focus` 与 `:focus-visible`，避免鼠标点击留下多余蓝框而确保键盘步进焦点极度清晰 | 扩展语音专用状态：`listening`（收音波形）、`transcribing`（实时转写）、`permission-denied`（降级文本输入） |
| **[`../behavior/focus.md`](../behavior/focus.md)** | `mousedown` 触发下拉菜单；严禁无条件 `e.preventDefault()` 阻断标准焦点落位 | 避免软键盘弹出顶飞固定底栏；表单输入失焦顺滑收起键盘而不触发意外页面跳动 | 强制实现 Roving Tabindex（`Tabs` / `SegmentedControl` / `Menu`）、模态 Focus Trap、Escape 栈与关闭焦点精确恢复；防 `overflow-x: auto` 裁切焦点环 | 激活语音模式时焦点锁定在转写预览/确认栏；用户敲击任意文本键可无缝接管并终止语音听写 |
| **[`../behavior/motion.md`](../behavior/motion.md)** | 悬停工具提示执行暖机模式（首个延迟、相邻 `0ms` 切换）；指针按压 `scale(0.97)`（`160ms ease-out`） | 拖拽/底部 Sheet 随指跟手（Direct Manipulation），松手承接手势初速度进入 `bounce: 0` 弹簧落位 | 快捷键唤起 Command Palette、列表上下移动、Tab 切换严格执行高频 `0ms` 无动画或 `≤ 120ms` 瞬态反馈 | 声纹波形严格走 GPU 合成层 `transform: scaleY()`（零重排），在 `prefers-reduced-motion: reduce` 下切换为静态电平条或文字态 |
| **[`../behavior/semantics.md`](../behavior/semantics.md)** | 图标按钮必配 `aria-label` 与 Tooltip 说明，禁止纯图标无文本替代 | 滑动删除等手势操作必须同时暴露可点击的无障碍菜单按钮，遵守 WCAG 2.5.1 指针手势替代要求 | 严格区分 `<a href>`、`role="tab"`、`role="radio"`、`<button>`，确保读屏器与键盘行为零冲突 | 麦克风开关使用 `<button aria-pressed>`；转写文本与系统语音回应经 `aria-live="polite"` 播报，严禁打断用户正在阅读的内容 |
| **[`../visual/typography.md`](../visual/typography.md)** | 允许 `12px–14px` 高密度运营控件与 `Kbd` 快捷键角标（`font-mono`） | **输入框计算字号强制 `≥ 16px`**（阻断 iOS Safari 聚焦自动缩放视口）；隐藏纯键盘 `Kbd` 提示减噪 | 在菜单项与命令面板右对齐展示 `Kbd` 快捷键提示，使用等宽数字与统一修饰符符号（Mac `⌘` / Win `Ctrl`） | 转写预览区放大字号（`16–20px`）并用弱墨水色区分未定稿流式词与已定稿实词 |
| **[`../behavior/directionality.md`](../behavior/directionality.md)** | 水平滚动箭头按写作方向排布 | 边缘返回手势与横向滚动惯性自动适配 RTL 方向 | RTL 下 `ArrowLeft` 向前、`ArrowRight` 向后，所有焦点移动遵守视觉方向 | 多语言语音识别自动标明当前听写语言标签（`lang`）并支持一键切换 |

### 多模态冲突消解规则

当一个界面同时声明 `Coarse Touch` 与 `Fine Pointer`（例如触屏笔记本或 iPad + 妙控键盘）：

1. **实时 CSS 媒体特征驱动，拒绝静态分支**：使用 `@media (pointer: coarse)` 扩展热区、使用 `@media (hover: hover)` 启用悬停反馈，浏览器随用户连接/断开外设自动切换。
2. **禁止仅悬停可达的隐藏功能（No Hover-Only Actions）**：高优先级操作在 `Fine Pointer` 下可保持低墨水弱对比度并在 Hover 时提亮，但不得在未 Hover 时 `display: none` 导致触控或键盘用户完全不可发现。
3. **快捷键提示条件显现**：`Kbd` 徽章在 `@media (hover: none) and (pointer: coarse)` 环境下默认隐藏以减少视觉噪音，一旦检测到物理键盘事件可按需显露。

---

## 防范红线（Do / Don't）

| 维度 | Do（强制遵循） | Don't（严禁踩踏） |
| :--- | :--- | :--- |
| **Hover 粘滞防护** | 所有 `:hover` 视觉变化统一包裹在 `@media (hover: hover)` 内 | 直接裸写 `.btn:hover { background: ... }` 导致手机端点击松手后按钮永久卡在悬停高亮态 |
| **触控热区保障** | 在 `@media (pointer: coarse)` 下用 `min-block-size: 44px` 或透明 `::before` 伪元素保证 `≥ 44×44px` 可点面积 | 把 `16×16px` 关闭叉号或标签按钮直接渲染在手机屏上，迫使用户反复戳偏 |
| **移动端输入防缩放** | 移动端 `<input>` / `<textarea>` / `<select>` 字号锁定 `≥ 16px` | 为了"看起来精致"把移动端搜索框设成 `13px`，导致 iOS 每次聚焦都暴力放大页面 |
| **键盘对等性** | 任何右键菜单、悬停工具栏、拖拽排序均提供完整键盘快捷键与焦点可达按钮 | 把删除、编辑、复制藏在仅 `onMouseEnter` 才挂载的 DOM 里，让键盘用户彻底失明 |
| **语音隐私与可控性** | 语音收音时始终展示清晰硬件级状态提示、实时转写文本与一键中止/编辑机制 | 后台静默开启麦克风，或在语音识别结束后不经用户预览直接触发不可逆高危操作 |
| **快捷键防误触发** | 单键快捷键（如 `/` 聚焦搜索、`j/k` 移动）自动检测当前焦点是否位于 `input, textarea, select, [contenteditable="true"], .xterm` 内并自动放行 | 在用户输入密码或终端命令时劫持单键字母触发页面弹窗 |

---

## 可机检不变量

1. **触控热区自动化断言**：在 Playwright 模拟触控环境（`hasTouch: true` / `pointer: coarse`）下，页面中所有可见交互控件（`button, a, [role="tab"], [role="radio"], input, select`）的有效边界盒满足 `width >= 44 && height >= 44`（行内正文链接例外，遵循 WCAG 2.5.8 豁免条款）。
2. **桌面精细指针热区下限**：在桌面默认环境（`pointer: fine`）下，所有独立交互控件满足 WCAG 2.5.8 最低尺寸 `width >= 24 && height >= 24`。
3. **零裸悬停规则 Lint**：Stylelint / 静态 CSS 扫描校验组件样式文件中所有 `:hover` 选择器均嵌套在 `@media (hover: hover)` 作用域内。
4. **移动端输入框 `16px` 硬门槛**：在 `Compact` 触控视口测试中，所有可见 `<input>`、`<textarea>`、`<select>` 的计算 `font-size` 必须满足 `parseFloat(fontSize) >= 16`。
5. **键盘全路径无死角**：所有交互组件必须通过纯键盘 E2E 脚本（`Tab` / `Shift+Tab` / 方向键 / `Enter` / `Space` / `Escape`）完成核心任务，且 `axe-core` 无障碍审计零键盘陷阱违例。
6. **单键快捷键输入隔离**：当焦点位于可编辑输入元素内时，派发 `/` 或单字母导航快捷键不得触发全局导航或打开浮层。

---

## 一手参考

- [W3C WCAG 2.2 — Success Criterion 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [W3C WCAG 2.2 — Success Criterion 2.5.5 Target Size (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
- [W3C WCAG 2.2 — Success Criterion 2.5.1 Pointer Gestures](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html)
- [Apple Human Interface Guidelines — Inputs & Pointer Interactions](https://developer.apple.com/design/human-interface-guidelines/inputs)
- [MDN — CSS Interaction Media Features (`pointer`, `hover`, `any-pointer`)](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer)
- [W3C WAI-ARIA Authoring Practices Guide (APG) — Keyboard Interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
- [Rauno Freiberg — Web Interface Guidelines](https://github.com/raunofreiberg/interfaces/blob/main/README.md)
