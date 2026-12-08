# 模态阻断对话框（Dialog）

## 唯一职责

在顶层阻断当前页面交互流以完成单项关键决策、短表单录入或不可逆危险确认，严格管理焦点陷阱、滚动锁定、关闭恢复、移动端底抽自适应。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 需要用户中断主流程才能完成的独立短任务（创建凭证、2FA 配置向导、单对象快速编辑） | **应当使用 `Dialog`** | 基于 `@base-ui/react/dialog`，`role="dialog"` + `aria-modal="true"`，允许点击遮罩或 `Escape` 关闭 |
| 不可逆、高破坏性或波及他人的二次确认（删除集群、吊销令牌、停用 2FA、强制下线节点） | **应当使用 `AlertDialog`（专属危险变体）** | 基于 `@base-ui/react/alert-dialog`，`role="alertdialog"`，**禁止点击遮罩误关**，强制显式点击取消或确认 |
| 高频轻量检索、快捷命令跳转、锚定在按钮旁的轻量设置浮层 | **严禁使用阻断 `Dialog`** | 应使用 [`OverlayPanel`](./overlay-panel.md)（`CommandPalette` / `Popover` / 悬浮 HUD） |
| 承载多段滚动详单、复杂配置或需要对照背后主列表编辑的侧边检视 | **严禁硬塞进居中 `Dialog`** | 应使用侧滑 `Drawer`（保留左侧列表参考视野，支持更长滚动内容） |
| 简单的操作成功回执或非阻塞告警提示 | **严禁使用 `Dialog`** | 应使用 `Toast`、原地按钮反馈或行内 `Alert`（见 [系统反馈](../behavior/feedback.md)） |
| 在一个 `Dialog` 之上再弹出第二个模态 `Dialog` | **原则禁止（仅极少数高危确认例外）** | 模态叠模态会造成“玻璃叠玻璃”与认知迷航，优先在原弹窗内切换步骤视图或用行内二次确认条 |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[宿主模式](../context/hosting.md)、[输入模态](../context/modality.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[微文案规范](../behavior/copy.md)

## 结构解剖

```text
Dialog.Root / AlertDialog.Root (@base-ui/react/dialog | @base-ui/react/alert-dialog)
└── Portal (渲染于顶层隔离上下文 z-[var(--ol-z-overlay)])
    ├── Backdrop (半透明暗幕 bg-overlay + 轻度 backdrop-blur-[3px]，阻断底层指针)
    └── Viewport (桌面居中 flex items-center justify-center p-4；移动端贴底 items-end p-0)
        └── Popup (L4 Thick Glass .ol-glass-thick, rounded-overlay 16px, 最大高 calc(100dvh - 32px))
            ├── [Mobile Grab Handle] (仅移动端底抽模式显示，36×4px 中性条，支持下滑关闭)
            ├── Dialog.Header (固定不随正文滚动，含 Dialog.Title + 可选 Dialog.Description)
            │   └── [Close Button] (标准 Dialog 右上角关闭按钮；AlertDialog 默认隐藏防逃避明确决策)
            ├── Dialog.Body (独立内部滚动区 min-h-0 flex-1 overflow-y-auto，长内容上下现微发丝线)
            ├── [Inline Error Alert] (提交失败时留在弹窗内部 role="alert"，绝不先关弹窗再吐 Toast)
            └── Dialog.Footer (固定不滚，外锚单调排序：次级 Cancel 在左，唯一 Primary / Danger 在最右)
```

## 微观工艺细则

### 一、L4 厚液态玻璃材质与严格分层边界

1. **合法的 L4 液态玻璃归宿**：`Dialog` 属于悬浮在整页内容之上的瞬态模态 Chrome，允许并推荐使用 **L4 Thick Glass（`.ol-glass-thick`）**（高不透明度毛玻璃保证内部表单/文案对比度，搭配清晰的顶部单向菲涅尔高光细边与深邃多层接触+环境阴影），严格遵循 [材质分层](../visual/material.md)。
2. **禁止内部再次叠玻璃**：弹窗内部包含的输入框、卡片区块、警告提示条或迷你表格**必须为实色/哑光不透明表面**，严禁“弹窗玻璃里套玻璃卡片”造成灰蒙脏乱与 GPU 合成翻倍开销。
3. **减弱透明与强制色回退**：在 `@media (prefers-reduced-transparency: reduce)` 下立即撤除 `backdrop-filter`，回退至高对比实色 `--ol-color-surface-overlay` + `--ol-color-border-strong`；在 `@media (forced-colors: active)` 下绘制显式 `1px solid CanvasText` 实线边界并撤除所有阴影。

### 二、`@starting-style` 纯 CSS 进出场动效（Strict CSP 零 JS 定时器）

4. **原生 CSS 离散进出场**：借助 Baseline 的 `@starting-style` 与 `transition-behavior: allow-discrete`（配合 Base UI `data-[starting-style]` / `data-[ending-style]`），零 `setTimeout` 即可实现丝滑挂载/卸载过渡：
   - **桌面居中入场**：`opacity: 0 → 1` 且 **`transform: scale(0.96) → scale(1)`**（绝不从 `scale(0)` 开始，也不做夸张弹跳），时长 **`200ms–240ms`**（严控 `< 300ms` 上限），缓动 `ease-out`（`cubic-bezier(0.16, 1, 0.3, 1)`）。
   - **退场快于入场**：关闭退场时长缩短至 **`140ms–160ms ease-out`**（`scale(1) → scale(0.97)` + `opacity: 1 → 0`），响应利落不拖沓。
   - **移动端底抽入场**：视口 `< 640px` 自动切换为 `translate3d(0, 100%, 0) → translate3d(0, 0, 0)` 底部滑入，退出下滑离开。
   - **遮罩同步**：Backdrop 仅动画 `opacity`（`180ms ease-out`），严禁对遮罩动画 `backdrop-filter: blur(...)` 半径触发逐帧重绘掉帧。
5. **减弱动效响应**：`@media (prefers-reduced-motion: reduce)` 下将 `scale` / `translate` 位移彻底归零，以 `0.01ms`（或极短纯 `opacity` 淡切）瞬间显隐。

### 三、焦点陷阱、初始落点与精准恢复

6. **严格焦点陷阱（Focus Trap）**：打开期间底层页面标记 `inert` / `aria-hidden="true"`，键盘 `Tab` 与 `Shift+Tab` 严格循环在弹窗内部可聚焦节点之间，绝不泄漏到底层链接或地址栏之外的页面元素。
7. **按场景区分初始焦点落点**：
   - **含输入框的表单弹窗**：`initialFocus` 直接落入首个可编辑输入框（减少一次额外点击）。
   - **纯阅读/通知型标准弹窗**：焦点落入弹窗标题/容器或右上角关闭按钮。
   - **`AlertDialog` 危险破坏性确认弹窗**：**初始焦点必须落在安全操作（“取消”按钮）上**，绝不默认聚焦在红色“删除”按钮上，彻底杜绝用户误敲 `Enter` 或 `Space` 酿成事故！
8. **关闭后焦点精准回归**：无论通过 `Escape`、点击遮罩、关闭按钮还是提交完成关闭，焦点必须精准恢复至打开弹窗前触发它的原始元素；若原触发元素已被删除（例如刚刚在列表删除了该行），必须将焦点回落到相邻下一行或列表容器标题，绝不掉回 `document.body`。
9. **Escape 栈顺序治理**：当弹窗内部又打开了 `Select`、`Combobox` 或 `Popover` 时，首次按 `Escape` 仅关闭最内层下拉浮层，第二次按 `Escape` 才关闭外层 `Dialog`（由 Base UI 嵌套模态栈原生保障）。

### 四、破坏性确认专项护栏（`AlertDialog`）

10. **语义分离**：危险确认必须使用独立原语 `AlertDialog`（`@base-ui/react/alert-dialog`），输出 `role="alertdialog"`、`aria-labelledby` 指向标题、`aria-describedby` 指向后果说明，让屏幕阅读器立即朗读标题与不可逆后果。
11. **禁用点击遮罩逃逸**：`AlertDialog` 点击外部 Backdrop **不会关闭弹窗**（`dismissible={false}`），阻止用户随手乱点误以为已取消或已执行；异步提交 `busy=true` 期间同步锁住 `Escape` 与关闭按钮防止半途销毁状态。
12. **文案具名铁律（禁止“确定 / 是”）**：
    - 标题与确认按钮必须采用**“动词 + 具体对象”**（如“删除集群 `prod-eu-1`” / “撤销令牌”），严禁含糊的“确定”“是”“删除？”（见 [微文案规范](../behavior/copy.md)）。
    - 说明文字必须直白告知**不可逆后果或影响范围**（例如“此操作将立即断开 14 个节点的 SSH 代理且不可恢复”）。
13. **高危二级输入校验（Type-to-Confirm）**：针对删除整个集群、清空密钥库、解散团队等灾难级动作，`AlertDialog` 支持 `confirmText` 校验槽——用户必须手工键入精确目标名称（如 `prod-eu-1`）后，危险按钮才从 `disabled` 解锁。
14. **失败留原地展示**：异步 `onConfirm()` 抛出错误时，**弹窗必须保持打开**并在底部按钮上方以行内 `role="alert"` 展示完整报错与重试机会，绝不先关闭弹窗再吐一条 3 秒后消失的 Toast。

### 五、滚动锁定、内部滚动边界与移动端底抽自适应

15. **零抖动背景滚动锁定**：打开弹窗时通过 Base UI 滚动锁定机制禁止底层 `<body>` 滚动，同时通过 `scrollbar-gutter: stable` 或补偿右侧滚动条宽度防止底层页面因滚动条消失向右突跳 `15px`（且在 Strict CSP 下零内联注入）。
16. **长内容固定头尾 + 内部滚动**：弹窗总高度上限 `max-block-size: min(85dvh, 720px)`；仅 `Dialog.Body` 可垂直滚动（`overscroll-behavior: contain` 阻断滚动穿透），`Dialog.Header` 与 `Dialog.Footer` 固定不动；正文可滚时通过零 JS `animation-timeline: scroll(self)` 在头尾分隔线显示极淡发丝边界。
17. **尺寸阶梯**：桌面宽度严格收敛为 3 档：`sm`（`448px` / `max-w-md`，确认与登录短窗）、`md`（`512px` / `max-w-lg`，默认短表单）、`lg`（`672px` / `max-w-2xl`，带表格预览或两列字段表单）。
18. **移动端 Bottom-Sheet 自动适配**：在窄视口（`< 640px`）自动转为贴底抽屉：全宽 `w-full`、仅顶部两角圆角（`rounded-t-overlay rounded-b-none`）、底部强制预留 `padding-bottom: max(16px, env(safe-area-inset-bottom))` 避开 iOS Home Indicator、支持向下滑动关闭（普通 `Dialog`）、底部操作按钮在极窄屏竖排满宽且主操作置于最下方顺手拇指区。
19. **关闭按钮热区合规**：右上角关闭按钮视觉尺寸可保持精致的 `28px–32px`，但在 `@media (pointer: coarse)` 触控端通过伪元素或尺寸扩展确保可点击热区 **`>= 44×44px`**，且顶部标题栏预留足够右侧 `padding-inline-end` 绝不与长标题撞车。
20. **按钮外锚排布**：`Dialog.Footer` 在桌面端右对齐，严格遵循视觉重量单调排序：`[可选左置辅助链接] ... [Cancel (secondary)] [Confirm (primary | danger)]`，按钮间距 `8px`。

## 状态矩阵

| 状态 | Backdrop | Popup 表面与几何 | 焦点与键盘 | 按钮与关闭权限 |
| :--- | :--- | :--- | :--- | :--- |
| `Closed` | 未挂载 / 不可见 | 未挂载 | 正常页面流 | 无 |
| `Entering` (`@starting-style`) | `opacity: 0 → 1` (`180ms`) | 桌面 `scale(0.96) → 1` (`220ms ease-out`)；移动 `translateY(100%) → 0` | 转移至首焦点目标 | 可响应 `Escape` |
| `Open (Standard Dialog)` | 半透明暗幕 + `blur(3px)` | L4 `.ol-glass-thick`，头尾固定，正文可滚 | 焦点陷阱；`Escape` 关闭；点遮罩关闭 | 关闭 `X` 可见；底部单主按钮 |
| `Open (AlertDialog)` | 同上 | L4 `.ol-glass-thick`，默认 `sm` 宽 | 焦点陷阱；**初焦落“取消”**；点遮罩**不关** | 隐藏 `X` 或仅留取消；高危需输名解锁 |
| `Submitting (Busy)` | 同上 | 保持打开 | 焦点留守确认按钮（`aria-busy="true"`） | 确认按钮零宽抖 Loading；取消与 `Escape` 锁定 |
| `Error (Submit Failed)` | 同上 | 保持打开，内嵌行内 `role="alert"` | 读屏即时播报错误 | 解锁按钮允许修正重试或取消 |
| `Exiting` | `opacity: 1 → 0` (`140ms`) | 桌面 `scale(0.97)` + `opacity: 0` (`150ms`) | 焦点精准恢复至原触发元素 | 恢复底层滚动 |

## 现有实现审计

审计 `packages/registry/src/components/ui/dialog.tsx`（L1–L262）：

1. **危险确认未拆出独立 `AlertDialog`**：`dialog.tsx` L152–L262 的 `useConfirm()` 复用普通 `BaseDialog.Root`，导致输出 `role="dialog"` 而非 `role="alertdialog"`、未屏蔽点击遮罩误关、且未把初始焦点锁定到“取消”按钮（`Cancel`），存在误敲回车触发删除的风险。**修复**：拆分独立 `alert-dialog.tsx`（基于 `@base-ui/react/alert-dialog`），并将 `useConfirm()` 迁移其上。
2. **移动端无 Bottom-Sheet 自适应**：`dialog.tsx` L45 `DialogViewport` 固定居中 `flex items-center justify-center p-4`，在手机软键盘弹出时极易被裁切或顶出视口，且缺少 `env(safe-area-inset-bottom)` 与最大高度内部滚动分工。**修复**：增加 `< 640px` 贴底自适应布局及独立 `DialogBody` 滚动区。
3. **关闭按钮触控热区偏小**：`dialog.tsx` L91 关闭按钮固定 `size-7`（`28×28px`），且定位使用物理 `right-4`（不支持 RTL），在触控端远小于 44px 标准。**修复**：改用逻辑定位 `end-4` 并补充 `@media (pointer: coarse)` 44px 热区扩展。
4. **动效时长略偏长且退场未加速**：`dialog.tsx` L28、L81 使用 `--ol-duration-slow`（`260ms`）同时用于进场与退场，且缩放起点为 `0.97`。**修复**：进场收紧至 `200ms–240ms`（`scale(0.96)`），退场加速至 `150ms`。
5. **内部按钮加载态依赖旧 `Button`**：`useConfirm` L251 使用 `loading={busy}` 会随旧版 `Button` 抖动宽度。随 [`Button`](./button.md) 重构一并根治。

## 自动化验收条件

1. **焦点陷阱与恢复断言（Playwright）**：打开 `Dialog` 后连续按 `Tab` 10 次，断言 `document.activeElement` 始终位于 `[role="dialog"]` 内部；按 `Escape` 关闭后，断言 `document.activeElement` 精确等于原触发按钮。
2. **`AlertDialog` 安全防误触断言**：打开危险 `AlertDialog`，断言根角色为 `role="alertdialog"`、初始聚焦元素为取消按钮（绝非危险确认按钮）、点击 Backdrop 坐标 `(10, 10)` 后弹窗保持打开状态。
3. **移动端底抽与安全区断言**：在 `390×844` 移动端视口打开 `Dialog`，断言弹窗底部贴合视口下沿、宽占满视口且右上角关闭按钮可点击热区 `>= 44×44px`。
4. **滚动锁与零横跳断言**：在带垂直滚动条的长页面打开弹窗，断言页面无法通过滚轮滚动底层内容，且底层主容器 `boundingBox.x` 偏移 `< 1px`。
5. **无障碍与偏好断言**：`axe-core` 零违例；`prefers-reduced-transparency: reduce` 下 `backdrop-filter === "none"`；`prefers-reduced-motion: reduce` 下瞬时显隐；`STRICT_CSP` 下零违例与零 `<style>`。
