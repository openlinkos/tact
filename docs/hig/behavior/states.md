# 交互状态机（States）

## 唯一职责

本规范仅定义可交互控件的有限状态机集合、状态优先级合成规则、视觉区分维度、零布局抖动不变量，涵盖 `Rest`、`Hover`、`Active/Pressed`、`Focus-Visible`、`Selected/Checked`、`Indeterminate`、`Disabled`、`Loading`、`Invalid`、`ReadOnly` 十种交互状态。

本规范不负责焦点路由规则（见 [focus.md](./focus.md)）、动效曲线预算（见 [motion.md](./motion.md)）、指针热区尺寸（见 [hit-target.md](./hit-target.md)）、色阶数值定义（见 [color.md](../visual/color.md)）。

---

## 第一性原理

1. **状态是控件与用户之间的双向契约**：每一个可交互元素在任意时刻都必须处于确定且可辨识的状态，使用户无需猜测“这里能不能点”“当前是否生效”“为什么点不动”“正在提交还是已卡死”。
2. **正交状态必须可叠加，互斥状态必须严格隔离**：`Selected` 控件依然可以进入 `Hover`、`Active` 或 `Focus-Visible`；`Invalid` 输入框依然可以 `Focus-Visible`；但 `Disabled` 阻断交互、`Loading` 冻结重复提交，状态优先级必须确定无歧义。
3. **零布局抖动不变量（Zero Layout Shift Invariant）**：任何状态切换（`Rest -> Hover -> Active -> Selected -> Loading -> Invalid`）都绝不允许引起自身或兄弟节点的几何尺寸跳变（宽度、高度、基线偏移严格 `0px`）。
4. **多通道冗余表达（Non-Color-Only）**：依据 WCAG 2.2 SC 1.4.1，任何语义状态（尤其是 `Selected`、`Invalid`、`Indeterminate`、`Disabled`）不得仅靠单一色相变化表达，必须叠加形状、图标、边框明度阶跃、文字或 ARIA 属性至少两种信号。
5. **状态源统一（Single Source of Truth）**：状态由 `@base-ui/react` 或原生 HTML 属性（`:hover`、`:active`、`:focus-visible`、`[disabled]`、`[readonly]`、`[aria-invalid]`、`[data-checked]`、`[data-indeterminate]`、`[data-loading]`）驱动，严禁通过内联 `style={{}}` 覆写状态样式（守住 Strict CSP `style-src 'self'`）。

---

## 量化规范

### 1. 十态完整状态机契约矩阵

| 状态 | 触发条件 / 标准选择器 | 视觉区分规则 | 交互与焦点权限 | 语义属性映射 |
| :--- | :--- | :--- | :--- | :--- |
| **1. `Rest`** | 静默基线态 | 中性 Chrome 默认表面与 1px 半透明细边（见 [surface.md](../visual/surface.md)）；主色仅保留给主 CTA 与状态指示 | 可接收指针与键盘聚焦 | 默认语义角色 |
| **2. `Hover`** | 仅限 `@media (hover: hover)` 内 `:hover` 或 `[data-highlighted]` | 表面按 10 阶色阶抬升 1 档（如 Step 2 -> Step 3）或叠加 `--ol-color-fill-hover`，边框升 1 档；**严禁改 `font-weight`、严禁改变盒模型边框宽度** | 提示可操作性；不改变已选数据 | 无额外 ARIA 变更 |
| **3. `Active/Pressed`** | `:active` 或 `[data-pressed]` / 键盘 `Space` 按下期间 | 表面再深 1 档（Step 4）；按钮类控件微压 `scale(0.96–0.97)`（`160ms ease-out`）；大容器卡片禁缩放，仅压暗表面 | 正在执行物理按压；抬起前可拖离取消 | 瞬态按压 |
| **4. `Focus-Visible`** | `:focus-visible` 或宿主 `:has(:focus-visible)` | 独立外环 `2px` `--ol-color-focus-ring`（对比度 `>= 3:1`）+ `outline-offset: 2px`（溢出容器内改 `-2px`）；**正交叠加于其他任意态之上，绝不替代 `Selected`** | 键盘导航定位态；响应 `Enter`/`Space`/方向键 | 原生焦点或 `aria-activedescendant` |
| **5. `Selected/Checked`** | `:checked`、`[aria-selected="true"]`、`[aria-pressed="true"]`、`[aria-current="page"]`、`[data-checked]`、`[data-active]` | 高对比度墨水（`--ol-color-fg`）+ 明确物理标记（滑块、2px 底线、勾选图标、高一阶中性胶囊）；遵循**中性激活原则**，工具栏/分段器暗色模式不用刺眼实心亮蓝 | 仍允许叠加 `Hover`、`Focus-Visible`、`Active` | `aria-selected` / `aria-checked="true"` / `aria-pressed="true"` / `aria-current` |
| **6. `Indeterminate`** | `[data-indeterminate]` / `:indeterminate`（Checkbox 树父节点、批量表头全选、不确定进度条） | 渲染明确横杠（Minus 图标）替代勾选对勾，视觉权重与 `Checked` 对等但图形完全可区分 | 点击后按确定规则切至 `Checked`（全选）或 `Unchecked`（全不选） | `aria-checked="mixed"`（复选框）或省略 `aria-valuenow`（进度条） |
| **7. `Disabled`** | `[disabled]` 或 `[aria-disabled="true"]` | 前景与背景整体降权（推荐专用禁用 Token，或统一降不透明度至 **`0.40–0.50`**），取消阴影、去除指针手型（`cursor: not-allowed` 或 `default`）；**不要求满足 WCAG 4.5:1，但须一眼可辨且不彻底隐身** | 原生 `[disabled]` 移出 Tab 序；**需要 Tooltip 解释“为何不可用”时，改用 `aria-disabled="true"` 保留焦点并拦截 `onClick`** | `disabled` 或 `aria-disabled="true"` |
| **8. `Loading`** | `[data-loading="true"]` + `aria-busy="true"` | **锁定按钮/控件既有宽度**（隐藏原文字用 `opacity: 0` 保留占位，绝对居中叠放 Spinner，严禁替换文案导致按钮突然变窄或变宽）；表单提交中禁用二次触发但保持按钮可聚焦 | 阻断重复提交（幂等保护）；避免移走当前键盘焦点导致焦点回落 `<body>` | `aria-busy="true"` + `aria-disabled="true"`（必要时配合 `aria-live="polite"` 播报） |
| **9. `Invalid`** | `[aria-invalid="true"]` 或 `[data-invalid]` | 边框切换至危险语义色（对比度 `>= 3:1`）+ 内联错误图标与说明文字（经 `aria-describedby` 关联）；聚焦时焦点环保持危险色系或外置双环可辨识 | 允许继续输入修正；输入首次修正有效后即刻解除 `Invalid`（失焦校验 + 实时解错） | `aria-invalid="true"` + `aria-errormessage` / `aria-describedby` |
| **10. `ReadOnly`** | `[readonly]` 或 `[data-readonly]` | **必须与 `Disabled` 明确区分**：保持完整正文墨水对比度（`>= 4.5:1`，不可灰暗降透明度），去编辑态 Hover 边框反馈，可采用微降背景槽或虚线/极弱边标示“只读可复制” | **可聚焦、可选中文本、可复制（`Cmd+C`）**，仅拒绝编辑修改与表单改写 | `readonly` / `aria-readonly="true"` |

### 2. 状态合成优先级栈（State Precedence）

当多个状态同时激活时，背景填充与边框按以下确定顺序裁决，焦点环始终独立叠加在最外层（`outline`）：

```text
Layer A (外围独立层，永不被覆盖):
  Focus-Visible (outline / contour halo)

Layer B (控件主体表面与边框优先级，高优先级胜出):
  1. Disabled  >  2. Loading  >  3. Invalid (边框槽位)  >  4. Active/Pressed  >  5. Selected / Indeterminate  >  6. Hover  >  7. ReadOnly  >  8. Rest
```

关键合成细则：
- `Invalid` 占据边框通道，但不抹除 `Focus-Visible` 外环，也不禁止 `Hover`。
- `Disabled` 与 `Selected` 同时出现（如“已选中但当前锁定不可改的复选框”）：必须同时保留勾选图形与禁用降权，不可丢失已选状态！
- `Loading` 按钮若为 Primary 变体，保持 Primary 背景色与锁定宽度，仅微降亮度或加微弱 Spinner，不可突变回灰色 `Disabled` 外观造成闪烁。

### 3. 零布局抖动不变量（Zero Layout Shift Invariant）

以下 4 类经典状态切换抖动源必须通过架构级 CSS 彻底根除：

1. **字重切换零抖动（No Bold Layout Shift）**：
   - **默认首选解法**：`Hover` / `Selected` / `Active` 全程锁定同一 `font-weight`（如 `500`），仅用墨水对比度 + 指示器区分激活态。
   - **确需加粗时的唯一合法解法**：采用 CSS Grid `1 / 1` 隐形加粗占位节点（`font-weight: 600; visibility: hidden; height: 0; overflow: hidden; user-select: none; pointer-events: none;` + `aria-hidden="true"`）或带空替代文本的伪元素 `content: attr(data-content) / ""`。
2. **边框加粗零抖动（No Border-Width Shift）**：
   - 控件 `Rest` 为 `1px` 边框、激活或报错需 `2px` 视觉边时，严禁修改 `border-width: 1px -> 2px` 导致宽高涨大 `2px`；必须保留固定 `1px` 实体边框，叠加 **`box-shadow: inset 0 0 0 1px <color>`** 或外置 `outline`。
3. **Loading 宽度锁定（No Loading Width Collapse）**：
   - 按钮进入 `Loading` 时，文字包裹层保持在文档流中仅设 `visibility: hidden`（或 `opacity: 0`），Spinner 通过绝对定位 `inset: 0; margin: auto;` 居中叠放，确保按钮宽高变动严格 `0px`。
4. **内联报错防整页弹跳（Predictable Error Slot）**：
   - 单行高频紧凑表单项可预留稳定提示行高度或仅在表单底部独立错误区展开；展开时使用明确区块归属，严禁将报错塞进无 `min-height` 的横向工具栏挤压相邻按钮换行。

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **Hover / 激活字重** | 固定字重，用墨水对比度或 Grid `1 / 1` 隐形占位保宽 | 在 `:hover` 或 `[data-active]` 直接切 `font-weight: 500 -> 600` 导致相邻标签横向抖动 |
| **边框状态变粗** | 固定 `border: 1px solid`，用内阴影 `box-shadow: inset 0 0 0 1px` 模拟 `2px` 强调边 | 在 `:focus` / `[data-invalid]` 切换 `border-width: 1px -> 2px` 造成内容跳动 2px |
| **Disabled 解释性** | 用户需知“为何禁用”时使用 `aria-disabled="true"` + Tooltip 解释，并允许键盘聚焦读取说明 | 用原生 `disabled` 把按钮变成“哑巴死区”，导致鼠标与键盘用户均看不到禁用原因 |
| **ReadOnly vs Disabled** | `ReadOnly` 保持 `>= 4.5:1` 清晰可读、允许选字复制（如 API Key、实例 ID） | 把只读字段渲染成 `opacity: 0.4` 灰暗不可选中，让用户无法复制只读值 |
| **Loading 焦点保持** | 提交中给按钮设 `aria-busy="true"` + `aria-disabled="true"` 并锁定原尺寸与焦点 | 提交中卸载按钮或加原生 `disabled` 把键盘焦点踢回 `document.body` |
| **聚焦与选中区分** | `Focus-Visible` 用外环 `outline`，`Selected` 用内部填充/底线/勾选，二者清晰共存 | 用 `background-color` 同时表示聚焦与选中，导致键盘游走时分不清哪项已激活 |

---

## 可机检不变量

1. **零布局抖动几何断言（Playwright E2E）**：对每个注册表基础控件（`Button`、`Tabs`、`SegmentedControl`、`NavTabs`、`Input`、`Switch`、`Checkbox`）依次触发 `Rest -> Hover -> Active -> Focus-Visible -> Selected -> Loading -> Invalid`，采集元素自身及所有紧邻兄弟节点的 `getBoundingClientRect()`，断言 `|deltaWidth| <= 0.1px`、`|deltaHeight| <= 0.1px`、兄弟节点 `|deltaX| <= 0.1px`、`CLS === 0`。
2. **十态选择器完整性检查（CSS / Storybook Matrix）**：组件验收测试必须覆盖 `Rest`、`Hover`、`Active`、`Focus-Visible`、`Selected`、`Indeterminate`（适用控件）、`Disabled`、`Loading`、`Invalid`、`ReadOnly` 全部适用态；`Disabled + Selected` 组合态须保留选中指示。
3. **ReadOnly 对比度与可选中测试**：自动化断言 `[readonly]` 输入控件文本对比度 **`>= 4.5:1`**，且 `window.getSelection()` / `focus()` 成功生效。
4. **Loading 幂等与焦点保留测试**：模拟异步点击 `Button` 进入 `Loading` 后再次触发 `click` / `Enter` 回调调用次数增量 `=== 0`，且 `document.activeElement` 仍为该按钮本身。
5. **非纯色彩冗余断言（a11y）**：`[aria-invalid="true"]` 必须关联非空错误描述节点（`aria-describedby` 或 `aria-errormessage`）；`[aria-checked="mixed"]` 必须存在区别于勾选态的图形标识。

---

## 一手参考

- **W3C WCAG 2.2 — SC 1.4.1 Use of Color & SC 1.4.11 Non-text Contrast**：<https://www.w3.org/TR/WCAG22/>
- **W3C WAI-ARIA 1.2 — Widget States & Properties (`aria-disabled`, `aria-invalid`, `aria-busy`, `aria-readonly`, `aria-checked="mixed"`)**：<https://www.w3.org/TR/wai-aria-1.2/>
- **Base UI — Styling & State Data Attributes (`data-active`, `data-checked`, `data-indeterminate`, `data-highlighted`, `data-disabled`, `data-invalid`)**：<https://base-ui.com/react/overview/quick-start>
- **Rauno Freiberg — Web Interface Guidelines (No Layout Shift on State Change)**：<https://github.com/raunofreiberg/interfaces/blob/main/README.md>
- **Adobe Spectrum 2 — Component States Anatomy**：<https://spectrum.adobe.com/>
