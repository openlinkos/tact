# 焦点路由（Focus）

## 唯一职责

本规范仅定义键盘焦点在页面、复合控件、浮层之间的流转、渲染、隔离、恢复契约，涵盖 `:focus-visible` 判别、游走焦点（Roving Tabindex）、模态焦点陷阱、关闭焦点还原、溢出裁切防护、复合焦点委托（`[data-ol-focus-delegated]`）、`Escape` 层级撤销栈。

本规范不负责通用十态外观矩阵（见 [states.md](./states.md)）、组件 ARIA 角色选型（见 [semantics.md](./semantics.md)）、RTL 方向键语义镜像（见 [directionality.md](./directionality.md)）、高对比度模式下焦点色系统覆写（见 [preferences.md](./preferences.md)）。

---

## 第一性原理

1. **键盘即一等公民（Keyboard Parity）**：页面上所有可通过鼠标完成的功能，必须能仅靠键盘完整闭环；焦点位置必须时刻可见、可预测、绝不神秘丢失至 `document.body`。
2. **输入模态感知（`:focus-visible` vs `:focus`）**：鼠标点击普通按钮或标签时，指针本身已提供空间定位，弹出厚重焦点环属于视觉噪音；键盘 `Tab` / 方向键切入、或点击文本输入框准备键入时，必须立即呈现高对比度焦点环。
3. **单一 Tab 停靠点原则（Composite Tab Stop）**：复合控件（Tabs、Toolbar、Menu、Tree、RadioGroup、DataTable 网格）在整页 `Tab` 顺序中只占 **1 个停靠点**，内部由方向键通过 Roving Tabindex（或 `aria-activedescendant`）游走，避免键盘用户连续按几十次 `Tab` 才能越过一个列表。
4. **焦点生命周期闭环（Trap & Restore）**：模态浮层打开时，焦点必须被捕获于浮层内部并隔离背景惰性树（`inert`）；浮层因任意原因（`Escape`、点击遮罩、提交完成）关闭时，焦点必须精准退回触发它的原始元素（若原元素已销毁，则退回最近的合法逻辑容器）。
5. **逃逸键分层出栈（LIFO Escape Stack）**：按下 `Escape` 一次只取消**最顶层、最局部**的瞬态上下文（例如先取消输入框内自动补全弹出项 -> 再关闭 Popover -> 最后才关闭外层 Dialog），严禁一次 `Escape` 穿透摧毁多层上下文。

---

## 量化规范

### 1. `:focus-visible` 焦点环几何与对比度标准

| 参数 | 规范值 / Token | 标准依据 |
| :--- | :--- | :--- |
| **焦点环线宽** | **`2px`**（`--ol-focus-width`） | WCAG 2.2 SC 2.4.13 Focus Appearance |
| **焦点环外偏移** | 常规元素 **`2px`**（`--ol-focus-offset`）；紧邻溢出裁剪边界或表格行 **`-2px`**（内嵌） | 防外环撞边并清晰分离元素边缘 |
| **焦点环对比度** | 对相邻表面 **`>= 3.0:1`**（`--ol-color-focus-ring`） | WCAG 2.2 SC 1.4.11 & SC 2.4.11 Focus Not Obscured |
| **文本输入例外** | `<input type="text|search|email|password">`、`<textarea>`、`<select>` 无论鼠标点击还是键盘切入，浏览器均命中 `:focus-visible`，必须显示清晰轮廓 | 明确键入光标落点 |
| **严禁规则** | 绝对禁止全局写 `*:focus { outline: none; }` 而不提供高对比度 `:focus-visible` 替代 | WCAG 2.4.7 Focus Visible |

### 2. Roving Tabindex 与 `aria-activedescendant` 选型矩阵

| 模式 | 机制契约 | 适用组件 | 关键键盘行为 |
| :--- | :--- | :--- | :--- |
| **Roving Tabindex（首选）** | 复合控件内**有且仅有 1 个**活跃子项为 `tabindex="0"`，其余所有兄弟项为 `tabindex="-1"`；方向键移动时动态交换 `0/-1` 并调用 `.focus()` | `Tabs`、`SegmentedControl`（`radiogroup`）、`Toolbar`、`Tree`、`Menu`、`RadioGroup` | `Arrow` 键内部移动，`Home`/`End` 跳首尾，`Tab` 直接离开整组；`Tabs` 切换到面板时，若面板首子元素不可聚焦，给 `role="tabpanel"` 设 `tabindex="0"` |
| **`aria-activedescendant`（虚拟焦点）** | DOM 焦点保留在输入控件或列表容器上，通过容器 `aria-activedescendant="<option-id>"` 指向当前高亮项 | `Combobox`、`CommandPalette`、虚拟滚动超长 `Listbox` | 用户可边在输入框打字筛选、边按 `ArrowUp/ArrowDown` 移动候选项高亮；高亮项变化时须执行 `scrollIntoView({ block: 'nearest' })` |
| **标准顺序 `Tab`** | 每项保留原生可聚焦性 | `NavTabs`（`<nav><a href>`）、表单字段序列、独立按钮组 | 遵守 DOM 阅读顺序，绝不设大于 `0` 的正整数 `tabindex` |

*补充：`Tabs` 激活策略须按副作用区分——本地零延迟面板（`< 50ms` 无网络请求）用 **Automatic**（方向键即切换）；触发异步请求、重渲染或 URL 路由变更时必须使用 **Manual**（方向键仅移焦点，`Enter`/`Space` 激活）。*

### 3. 溢出裁切防护（`overflow-x: auto` Focus-Ring Clipping Guard）

依据 CSS Overflow 规范，为容器设置 `overflow-x: auto`（如横向滚动标签栏、横向表格容器）时，浏览器会隐式将 `overflow-y: visible` 计算为 `auto`，直接切掉子项外扩 `outline-offset: 2px` 的上下焦点环。

强制采用以下两种防护之一（严禁放任裁切）：
1. **外扩预留通道（横向滚动容器首选）**：容器显式增加 **`padding-block: 4px`**（至少 `>= focus-width + focus-offset = 4px`），并按需配合负外边距 `margin-block: -4px` 保持外部布局高度不变，使 `outline` 完整落在滚动盒视口内。
2. **内嵌焦点环（高密度表格行/卡片列表首选）**：对 `tr[tabindex]:focus-visible` 或紧贴滚动边缘的选项设置 **`outline-offset: -2px`**，或使用 `box-shadow: inset 0 0 0 2px var(--ol-color-focus-ring)`（`forced-colors: active` 下自动回退 `2px solid Highlight` `outline-offset: -2px`）。

同时，所有被粘性顶栏（`--ol-size-topbar`）或滚动阴影遮罩覆盖的聚焦目标，必须配置 **`scroll-margin-block`** / **`scroll-margin-inline: 32px`**，满足 WCAG 2.2 SC 2.4.11（Focus Not Obscured）。

### 4. 复合焦点委托（`[data-ol-focus-delegated]`）

针对包含前缀图标、内部裸 `<input>`、后缀清除/复制按钮的复合控件（如 `.ol-search-well`、`InputGroup`、`Combobox` 输入壳），采用 OpenLinkOS 标准委托协议（详见 [csp-and-accessibility.md](../../csp-and-accessibility.md) 与 `openlinkos.css`）：

```css
/* 内部裸控件剥离浏览器默认焦点外框，避免双环嵌套 */
[data-ol-focus-delegated],
[data-ol-focus-delegated]:focus,
[data-ol-focus-delegated]:focus-visible {
  outline: none;
  box-shadow: none;
}

/* 外层复合容器承接完整同心轮廓焦点环 */
.ol-search-well:has([data-ol-focus-delegated]:focus-visible) {
  outline: var(--ol-focus-width, 2px) solid var(--ol-color-focus-ring);
  outline-offset: var(--ol-focus-offset, 2px);
}
```

规则约束：
- 内部后缀小按钮（如“清除”“显示密码”）**不得**挂 `[data-ol-focus-delegated]`，它们被键盘聚焦时必须独立显示自身清晰焦点环，不可误标成整个输入框聚焦。
- 必须同时在 `@media (forced-colors: active)` 下保持宿主容器的 `Highlight` 轮廓可见。

### 5. 模态焦点陷阱、关闭焦点还原与 `Escape` 撤销栈

#### A. 模态焦点陷阱（Focus Trap）
- 打开 `Dialog` / `AlertDialog` / 模态 `Drawer` 时：
  1. 背景主文档自动进入惰性状态（原生 `<dialog>.showModal()` Top-Layer 或 `@base-ui/react` 写入 `inert` / `aria-hidden="true"`），阻断键盘 `Tab` 与读屏器穿透背景。
  2. 初始焦点落点规则：
     - 普通 `Dialog`（含表单）：聚焦第一个可编辑字段或模态内容标题容器（`tabindex="-1"`）；
     - 破坏性 `AlertDialog`：**必须优先聚焦安全取消按钮（Cancel）或对话框容器本身**，严禁默认聚焦危险确认按钮防误敲 `Enter` 酿成事故。
  3. 模态内到达最后一个可聚焦元素再按 `Tab` 环回首位；首位按 `Shift+Tab` 环回末位。

#### B. 焦点还原（Focus Restoration）
- 浮层（`Dialog`、`Popover`、`Menu`、`CommandPalette`）关闭后，焦点必须同步归还至打开前的触发器元素（`previousActiveElement`）。
- **已销毁触发器降级策略**：若浮层操作直接删除了触发按钮所在行（例如在列表行菜单中执行“删除该条目”），必须显式将焦点移交至**下一相邻行 -> 上一相邻行 -> 列表容器/空态主按钮**，严禁任由焦点跌落 `<body>`。

#### C. `Escape` 层级撤销栈（LIFO Stack）
全局与组件协调严格遵循后进先出栈序，单次 `Escape` 仅消费栈顶一层：

```text
最高优先级（最先响应并拦截事件传播）:
  1. 正在进行的 IME 组合输入（event.isComposing === true 时，严禁消费 Escape 关闭任何浮层！）
  2. 控件内瞬态子弹出（Dialog 内 Select/Combobox 下拉列表、日期选择器弹层）
  3. 非模态顶层瞬态层（Tooltip、ContextMenu、Popover、Menu）
  4. 当前激活的顶层模态层（AlertDialog / Dialog / Drawer / CommandPalette）
  5. 局部编辑态或选中态（表格行内编辑取消、画布多选清空）
最低优先级（不阻断页面）
```

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **焦点样式** | 使用 `:focus-visible` 呈现 `2px` `--ol-color-focus-ring` 外环 | 写 `outline: none` 消除默认焦点环却不提供同等对比度替代，或用 `:focus` 导致鼠标点击按钮残余亮框 |
| **Tab 顺序** | 仅使用 `tabindex="0"` 与 `tabindex="-1"`，按语义流排布 DOM | 使用 `tabindex="1"`、`tabindex="99"` 等正整数破坏全局自然 Tab 顺序 |
| **溢出容器** | 给 `overflow-x: auto` 的 `tablist` 留 `padding-block: 4px` 或用内嵌 `outline-offset: -2px` | 直接给紧贴滚动容器边缘的 Tab 设外扩 `outline`，导致上下焦点环被切成半截 |
| **鼠标拦截焦点** | 让点击自然更新焦点或显式配合键盘模型 | 在 `onPointerDown` 无条件调用 `e.preventDefault()` 阻断标准焦点流转（*现有 `sliding-glass-tabs.tsx` 须修复*） |
| **IME 与 Escape** | 判断 `!event.isComposing && event.keyCode !== 229` 后才触发 `Escape` 关闭浮层 | 中文拼音/日文假名输入法选词期间按 `Escape` 取消候选词，结果把整个弹窗关掉并丢失表单数据 |
| **破坏性弹窗默认焦点** | 危险 `AlertDialog` 默认聚焦 `Cancel` 按钮 | 默认聚焦红色 `Delete` 按钮，导致用户连敲空格/回车误删生产资源 |

---

## 可机检不变量

1. **焦点可见性与非遮挡断言（Playwright E2E）**：模拟全键盘 `Tab` 遍历页面，每个聚焦目标必须满足：Computed `outlineWidth >= 2px`（或其父级委托容器满足），`outlineColor` 对背景对比度 `>= 3.0:1`，且目标中心与外环不被粘性 `header` 或滚动容器裁切（WCAG 2.4.11）。
2. **Roving Tabindex 计数不变量**：在 `Tabs`、`SegmentedControl`、`Menu`、`Tree` 内部 DOM 查询 `[tabindex="0"]`，任意时刻数量严格 **`=== 1`**；非活跃子项均为 `tabindex="-1"`；严禁出现 `tabindex > 0` 的正整数节点。
3. **模态焦点陷阱与还原断言**：打开 `Dialog` 后连续按 `Tab` 超过子元素数量，`document.activeElement` 始终位于 `[role="dialog"]` 子树内；按下 `Escape` 后，`document.activeElement` 严格等于打开前的触发器节点。
4. **嵌套 `Escape` 逐层出栈断言**：在 `Dialog` 内部打开 `Select`/`Popover` 弹出层，首次按下 `Escape` 后仅子弹出层关闭且 `Dialog` 仍保持挂载与焦点；第二次按下 `Escape` 才关闭 `Dialog`。
5. **IME 组合键保护测试**：在弹窗输入框派发 `compositionstart` / `isComposing: true` 的 `Escape` 键盘事件，断言弹窗保持打开状态。

---

## 一手参考

- **W3C WAI-ARIA Authoring Practices Guide (APG) — Developing a Keyboard Interface**：<https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/>（Roving Tabindex、`aria-activedescendant`、模态陷阱）
- **W3C WCAG 2.2 — SC 2.4.7 Focus Visible / SC 2.4.11 Focus Not Obscured / SC 2.4.13 Focus Appearance**：<https://www.w3.org/TR/WCAG22/>
- **MDN — `:focus-visible` & HTML `inert` attribute**：<https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible>
- **Base UI — Focus Management & Top-Layer Primitives**：<https://base-ui.com/>
- **OpenLinkOS CSP & Accessibility (`[data-ol-focus-delegated]`)**：[csp-and-accessibility.md](../../csp-and-accessibility.md)
