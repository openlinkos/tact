# 文本输入控件（Input）

## 唯一职责

提供单行文本、多行文本、带前后缀动作槽的组合输入容器（`Input`、`Textarea`、`InputGroup`），在双极表面上维持清晰可写边界、零缩放干扰、完整校验语义。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 自由文本输入（名称、URL、邮箱、密钥、搜索词）、密码输入、多行描述、带单位/清空/复制/显隐动作的复合输入框 | **应当使用 `Input` / `Textarea` / `InputGroup`** | 覆盖单行、多行及组合槽位，共享统一表单校验与焦点环契约 |
| 从固定有限枚举集合中挑选 1 项（如命名空间、日志级别、监控协议） | **严禁使用自由文本 `Input`** | 应使用 `Select`（`<= 10` 项）或可搜索 `Combobox`（`> 10` 项） |
| 6 位或 8 位一次性验证码（TOTP / 邮件验证码） | **严禁使用普通文本 `Input`** | 应使用专用分段原语 `OtpInput`（`@base-ui/react/otp-field`，支持自动粘贴切格与 `one-time-code`） |
| 需要加减步进与数值钳制的纯数字参数（超时秒数、端口、重试次数） | **严禁裸用 `type="number"`** | 原生 `number` 滚轮易误触且跨浏览器样式分裂，应使用 `NumberField`（`@base-ui/react/number-field`） |
| 布尔开关、单选枚举或日期区间 | **严禁使用 `Input`** | 分别使用 `Switch` / `Checkbox`、`RadioGroup` / [`SegmentedControl`](./segmented-control.md)、`DateRangePicker` |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)、[微文案规范](../behavior/copy.md)

## 结构解剖

```text
Field.Root (@base-ui/react/field, flex-col gap-1.5)
├── Field.Label (<label htmlFor>, 12–13px font-medium, 必填星号 aria-hidden + 语义 required)
├── InputGroup.Root (.ol-input-shell, 承载边框/表面/focus-within 轮廓环, flex items-center)
│   ├── [InputGroup.Addon start] (静态前缀图标/协议前缀 https://，点击穿透聚焦至内部 input)
│   ├── Input / Textarea (@base-ui/react/input, data-ol-focus-delegated, 透明无框占满余宽)
│   └── [InputGroup.Addon end] (动态动作槽：清除按钮 / 密码显隐 / 一键复制 / Kbd 快捷键提示)
├── Field.Description (可选帮助文案, 12px --ol-color-fg-muted, 绑定 aria-describedby)
└── Field.Error (role="alert" 或 aria-live="polite", 12px font-medium --ol-color-danger-text, 带 14px 警示图标)
```

- **单控件直用形态**：不需前后缀槽时可直接使用 `<Input />` 或 `<Textarea />`，外观与 `<InputGroup>` 共享同一套 `.ol-control-input` 视觉契约。

## 微观工艺细则

### 一、双极表面反差（根治暗色“消失输入框”问题）

1. **浅色模式：明净瓷白可写面**：
   - 背景采用纯白 `--ol-color-surface`（`#ffffff`）置入浅冷灰画布/卡片之上，配合清晰 `1px` 半透明外框（`--ol-color-border-input`，对比度严格 **`>= 3.0:1`** 符合 WCAG 1.4.11 非文本对比度）+ 极微顶部内影 `inset 0 1px 2px rgba(15,23,42,0.04)` 暗示可写入凹感。
2. **暗色模式：高辨识度内嵌暗井**：
   - 修复前文 9px 模糊法诊断出的“暗色表单输入框彻底融进黑底消失”顽疾：输入框内嵌井底色采用深于卡片 L2（`#14171e`）的专属凹槽色 `--ol-color-input-bg`（`#0b0d12`），且外框必须采用**亮于卡片底面的半透明细边**（`--ol-color-border-input` 对相邻卡片满足 WCAG `>= 3.0:1` 边框辨识度，遵循 Hobday 边框对比度方向法则，见 [层次光影](../visual/elevation.md)），确保用户在未聚焦前一眼就能定位全部输入区域。
3. **内容层零玻璃铁律**：输入框本身位于内容层，**严禁施加 `backdrop-filter`**（即使嵌在 `Dialog` 或 `OverlayPanel` 内，输入槽也保持实色或高不透明度微凹井以保护光标与文字锐度）。

### 二、移动端 16px 字号底线与输入法体验

4. **移动端强制 `>= 16px` 防自动放大**：桌面端 `md` 控件正文默认 `14px`（`text-sm`），但在 `@media (pointer: coarse)` 或窄视口（`< 640px`）下，所有 `<input>` 与 `<textarea>` 的计算字号**必须强制 `>= 16px`（`1rem`）**，彻底杜绝 iOS Safari 聚焦输入框时触发整页失控缩放。
5. **输入法与自动填充契约**：
   - 合理声明 `inputMode`（`email`、`url`、`numeric`、`decimal`、`search`）、`autoComplete`（`username`、`current-password`、`new-password`、`off`）与 `spellCheck={false}`（针对主机名、URL、密钥、Token、代码路径等技术字段）。
   - 等宽技术输入（主机名、指纹、正则表达式、API Key）提供 `monospace` 变体，启用 `font-family: var(--ol-font-family-mono)` 与 `font-variant-numeric: tabular-nums`。
   - 对 Chrome / Safari 的 `:-webkit-autofill` 覆写内阴影背景（`box-shadow: inset 0 0 0 1000px var(--ol-color-surface)`）与 `-webkit-text-fill-color: var(--ol-color-fg)`，避免自动填充弹出刺眼亮黄/亮蓝底块破坏暗色主题。
6. **拼音 / CJK IME 组合态保护**：凡监听 `Enter` 提交或实时过滤快捷键的输入封装，必须检查 `event.nativeEvent.isComposing || event.keyCode === 229`，严禁在中文候选字回车上屏时误提交表单。

### 三、`InputGroup` 前后缀动作与点击穿透工艺

7. **前缀/后缀非交互区点击穿透（Click-Through）**：
   - `InputGroup` 内的装饰性前缀图标（如放大镜 `Search`）、静态协议前缀（`https://`）、尾部单位（`ms` / `GB`）或 `<kbd>/</kbd>` 快捷键提示，在点击时必须自动将焦点转交给内部 `<input>`（通过静态修饰区设 `pointer-events: none` 或壳层点击代理 `inputRef.current?.focus()`），**绝不允许用户点击输入栏左侧图标或空白内边距时毫无反应**。
8. **尾部交互按钮防误触与状态清晰**：
   - **清除按钮（`clearable`）**：仅在输入非空且未禁用/非只读时出现；点击清空值并**立即把焦点留回 `<input>`** 供继续键入，按钮带明确 `aria-label="Clear"`。
   - **密码/密钥显隐（`password` / `secret`）**：对标 `beacon/frontend` `SecretInput`，仅在有输入值时（或配置常显）展示眼睛切换按钮，设 `aria-pressed={shown}` 与动态 `aria-label`（“显示密码”/“隐藏密码”），切换 `type="password" | "text"` 时保持光标位置与焦点不丢失。
   - **一键复制按钮（`copyable`）**：常用于只读 Token/Webhook URL，点击原地切换 `Copy → Check` 图标 `1.5s` 并通过 `aria-live="polite"` 播报已复制。
9. **复合焦点委托（Focus Delegation）**：
   - 在 `InputGroup` 内部，原生 `<input>` 标记 `data-ol-focus-delegated=""` 隐藏其局部方框 `outline`，而将完整的圆角轮廓焦点环与高亮边框统一渲染在 `.ol-input-shell:focus-within`（或在键盘聚焦 `:has(:focus-visible)`）上；同时隐藏 WebKit 原生 `input[type="search"]::-webkit-search-cancel-button` 防止与自定义清除按钮双叉重影。

### 四、多行 `Textarea` 专属工艺

10. **弹性高度与手动缩放约束**：默认支持渐进增强 `field-sizing: content`（搭配 `min-block-size: 5rem` 与 `max-block-size: 20rem`），避免长文本无限撑破弹窗；手动调整仅允许 `resize: vertical`，严禁 `resize: horizontal` 撑破网格列宽。
11. **实时字数计数器**：配置 `maxLength` 时，在右下角或底部帮助行右侧以 `11px–12px` `tabular-nums` 显示 `已输入 / 上限`（如 `142 / 256`）；超过 `90%` 转为 `--ol-color-warning-text`，触顶/超限时转为 `--ol-color-danger-text` 且配合错误提示。

### 五、校验、报错解剖与特殊态（`Invalid` / `ReadOnly` / `Disabled`）

12. **即时克制校验时机**：采用 **Reward Early, Punish Late** 策略——首次输入过程不提前报红打断；在失焦（`onBlur`）或提交（`onSubmit`）时触发校验并标红；一旦字段已处于错误态，则在用户输入修正过程中实时重新校验并即时消除错误态。
13. **内联错误解剖与零布局跳动**：
    - 错误字段边框切换为 `--ol-color-danger-solid`；聚焦时外轮廓光环同步切换为危险色柔环（`0 0 0 3px color-mix(..., var(--ol-color-danger-solid) 18%, transparent)`），绝不出现“红框 + 蓝焦点环”的撞色事故。
    - `Field.Error` 紧贴输入框下方（`gap: 6px`），必带 `14px` 警告图标 + 高对比度 `--ol-color-danger-text` 文本（色盲冗余，不单靠红框传达错误），并通过 Base UI `Field` 自动将 `aria-invalid="true"` 与 `aria-describedby` 绑定到输入框。
    - `FormField` 支持 **`reserveMessageSpace?: boolean`**（联动 [空间高度稳定](../behavior/stability.md) Tier C）：在输入框下方静态预留固定消息槽高度（`min-h-4`），确保行内报错与帮助文案切换时提交按钮纵向位移严格为 **`0px`**（`|ΔY| === 0px`）。
    - 文案遵循 [微文案规范](../behavior/copy.md)：一句话讲清**什么错了 + 怎么修**（如“超时时间需在 1–300 秒之间”而非“非法输入”）。
14. **`ReadOnly` 与 `Disabled` 视觉及行为严格区隔**：
    - **`ReadOnly`（只读但可读可复制）**：用于展示已生成的 API Endpoint、指纹、主机名。保留正常文本对比度（`--ol-color-fg`）与**允许选中文本、允许 `Tab` 聚焦、允许点击尾部复制按钮**；底色转为柔和静态中性底 `--ol-color-bg-subtle` 并配微弱虚线或静默边框，无悬停高亮暗示不可写。
    - **`Disabled`（禁用不可操作）**：整体 `opacity: 0.45`，`cursor: not-allowed`，移出键盘 Tab 序列，内部动作按钮同步禁用；但若字段原因对用户关键，必须保留清晰的 `Field.Description` 解释为何不可编辑。
15. **标签与占位符铁律**：严禁用 `placeholder` 替代 `<label>`（一旦开始输入标签即消失，破坏记忆与无障碍）；占位符对比度收敛在柔和提示阶（`--ol-color-fg-subtle`），仅给格式示例（如 `e.g. prod-api-01.internal`）而非必填说明。
16. **Strict CSP、RTL 与无障碍媒体回退**：
    - 零 JSX `style={{}}`、零 `<style>`；前后缀槽位留白采用 Flex 容器自然排布（消除手算硬编码 `pl-8 pr-7` 像素魔数，使动态图标/按钮组天然不与输入文字重叠，且 RTL 下自动镜像）。
    - `@media (pointer: coarse)` 下单行输入高度扩充至 `min-block-size: 44px`，尾部清除/眼睛/复制按钮热区同步扩至 `44px`。
    - `@media (forced-colors: active)` 下保持 `1px solid CanvasText` 实线外框，`.ol-input-shell:has(:focus-visible)` 使用 `2px solid Highlight`。

## 状态矩阵

| 状态 | 背景表面 (Light / Dark) | 边框 | 焦点外环 | 文本 / 图标 | 交互行为 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Rest` | `#ffffff` / 凹槽暗井 `#0b0d12` (`--ol-color-input-bg`) | `--ol-color-border-input` (`>= 3:1`) | 无 | `--ol-color-fg` / placeholder `--ol-color-fg-subtle` | 可点击、可键入 |
| `Hover` (`hover: hover`) | 同上 | `--ol-color-border-input-hover` 加深 | 无 | 同上 | 暗示可聚焦 |
| `Focus` (`:focus-visible` / `:focus-within`) | `#ffffff` / 微提亮暗井 | `--ol-color-accent-solid` | `0 0 0 3px` 淡主色柔环（或高对比 `2px` outline） | 前导搜索图标微升至 `--ol-color-accent-text` | 接受键入与快捷键 |
| `Invalid` (失焦/提交错误) | 同 Rest | `--ol-color-danger-solid` | 聚焦时转为危险色 `3px` 柔环 | 下方显示图标 + `--ol-color-danger-text` | `aria-invalid="true"` + `aria-describedby` |
| `ReadOnly` | 静默底 `--ol-color-bg-subtle` | `--ol-color-border`（弱化不可写） | 常规弱焦点环 | 满对比 `--ol-color-fg` | 可聚焦、可选中复制、不可修改 |
| `Disabled` | `--ol-color-bg-subtle` | `--ol-color-border` | 无 | `opacity: 0.45` | `disabled`，移出 Tab 序 |

## 现有实现审计

审计 `packages/registry/src/components/ui/field.tsx`（L1–L130）与 `openlinkos.css`（L360–L439、L954–L985）：

1. **缺失 `InputGroup` 组合壳层**：`field.tsx` 只有裸 `Input` 与 `Textarea`；导致 `data-table.tsx` L224–L244 手写 `<div className="relative">` + 绝对定位 `<Search>` + 硬编码 `pr-7 pl-8` + `<kbd>`，而 `beacon/frontend` 不得不另写 `SecretInput` 密码显隐组件。**修复**：新增正式 `InputGroup`、`InputGroupAddon`、`InputGroupAction`（内置清除、密码显隐、复制预设），用 Flex 布局消灭魔数 `pl-8 pr-7`。
2. **移动端字号未守住 16px 底线**：`field.tsx` L7 写死 `text-sm`（`14px`），在 iOS Safari 上点击会触发页面自动放大。**修复**：在 `@media (pointer: coarse)` / `< 640px` 自动升至 `text-base`（`16px`）且最小高度 `44px`。
3. **暗色输入框融合消失与硬编码色值**：`openlinkos.css` L362–L366 硬编码 `rgb(15 23 42 / 0.16)`、`rgb(255 255 255 / 0.94)`，而暗色 L958–L960 落到过暗的 `--ol-glass-well-bg` 与低对比边框，9px 模糊法测试中输入框几乎完全不可见。**修复**：引入明确满足 `>= 3.0:1` 的 `--ol-color-border-input` 与双极输入井语义 Token，移除重复暗色覆写块。
4. **`ReadOnly` 态完全未定义样式**：当前 `readOnly` 输入框视觉与可编辑框完全相同，用户容易反复尝试键入受挫。**修复**：补齐 `[readonly]` 专属静默底色与弱边框态。
5. **`Invalid` 态缺少图标冗余与统一焦点防撞**：`field.tsx` L58 `FieldError` 仅有纯红文字无图标；且 `openlinkos.css` L970–L984 暗色聚焦覆盖块覆盖了 L386–L392 的 `[aria-invalid]:focus-visible` 危险环（导致暗色错误输入框一聚焦就变蓝框！）。**修复**：补齐错误图标冗余，并将 `[aria-invalid]` 焦点危险环声明置于暗色常规聚焦之后或统一通过语义变量驱动。

## 自动化验收条件

1. **非文本边框对比度断言**：在 Light（`#f6f7f9` / `#ffffff`）与 Dark（`#090a0d` / `#14171e`）下，断言静态 `Input` 边框与外层卡片背景对比度 `>= 3.0:1`；`ReadOnly` 文本对比度 `>= 4.5:1`。
2. **移动端 16px 防缩放与 44px 热区断言**：Playwright 模拟 iPhone/触控视口（`390×844`, `pointer: coarse`），断言 `<input>` / `<textarea>` 的 `computedStyle.fontSize >= 16px` 且外框 `height >= 44px`，尾部清除/显隐按钮热区 `>= 44×44px`。
3. **`InputGroup` 点击穿透断言**：点击前缀图标或前缀静态文字区域，断言 `document.activeElement` 立即落入内部 `<input>`；点击清除按钮后输入值为空且焦点依然停留在 `<input>`。
4. **暗色错误聚焦色阶断言**：在 Dark 模式下聚焦 `invalid={true}` 输入框，断言边框与光环均保持危险色系（`--ol-color-danger-solid`），绝不跳变为主色蓝。
5. **无障碍关联断言**：`Field` + `FieldLabel` + `FieldError` 渲染后，断言 `<input>` 自动绑定 `aria-invalid="true"` 且 `aria-describedby` 指向错误与描述节点；`axe-core` 零违例。
6. **Strict CSP 断言**：`STRICT_CSP` 下零违例、零 `<style>`、零 JSX `style={{}}`。
