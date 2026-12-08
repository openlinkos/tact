# 书写方向（Directionality）

## 唯一职责

本规范仅定义界面在从左到右（LTR）至从右到左（RTL）书写方向切换时的布局镜像、CSS 逻辑属性强制约束、方向性图标翻转判定、RTL 方向键语义反转、跨浏览器负 `scrollLeft` 坐标归一化规则。

本规范不负责中英混排字距行高规范（见 [typography.md](../visual/typography.md)）、界面双语微文案措辞原则（见 [copy.md](./copy.md)）、常规焦点游走模态陷阱机制（见 [focus.md](./focus.md)）、网格断点尺寸规则（见 [grid.md](../visual/grid.md)）。

---

## 第一性原理

1. **书写方向是流式拓扑翻转，而非手工重写两套样式**：在 RTL 语言（阿拉伯语、希伯来语、波斯语等）中，行首（Inline Start）位于物理右侧，行尾（Inline End）位于物理左侧。只要全部组件自诞生之初即使用 CSS 逻辑属性（Logical Properties），`dir="rtl"` 即可零成本自动完成 90% 的镜像适配。
2. **仅镜像表征阅读流或前进方向的图标，严禁镜像物理惯例与普世符号**：时间流逝方向（时钟顺时针）、音视频播放物理符号（播放/快进键）、对勾（Checkmark）与数字序列在人类物理直觉中独立于文字方向，强行水平镜像反而违背直觉。
3. **键盘方向键服从视觉空间与语义起止**：一维横向游走组件（`Tabs`、`SegmentedControl`、`Slider`、`Menu` 子菜单展开）在 `dir="rtl"` 下，`ArrowLeft` 必须对应语义“下一项 / 增加”，`ArrowRight` 必须对应语义“上一项 / 减少”，与用户眼中“从右向左推进”的空间感严格一致。
4. **物理 DOM 坐标必须屏蔽浏览器 RTL 滚动分歧**：遵循 CSSOM View 规范，现代 Chromium/Firefox/Safari 在 `dir="rtl"` 容器中的 `scrollLeft` 从行首（最右端）`0` 向行尾（最左端）递增为**负值**（`0 -> -(scrollWidth - clientWidth)`），而部分旧 WebKit 实现从最大正值递减至 `0`。任何滑块测量、溢出渐隐遮罩或程序化滚动均不得假设 `scrollLeft >= 0`。
5. **Strict CSP 下纯静态逻辑适配**：方向适配完全由 CSS 逻辑属性、`:dir(rtl)`（或 Tailwind `rtl:` 变体）与标准 DOM API 驱动，严禁通过运行时内联 `style={{ left / right }}` 拼凑镜像偏移。

---

## 量化规范

### 1. CSS 逻辑属性强制替换映射表

所有 `@openlinkos/tact-registry` 样式与组件类名必须采用逻辑轴（`inline` 对应书写行方向，`block` 对应块堆叠方向），全面取代物理方向词：

| 物理属性（禁止用于流式布局） | 强制逻辑属性（CSS） | Tailwind v4 对应类 | 典型用例 |
| :--- | :--- | :--- | :--- |
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | `ms-*` / `me-*` | 图标与文字外边距、操作组外推 |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` | `ps-*` / `pe-*` | 树形缩进（`[data-ol-tree-depth]`）、输入框前置图标留白、按钮单侧光学裁剪 |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | `start-*` / `end-*` | Toast 视口定位（*须修复 `toast.tsx` 中的物理 `right-5` 为 `end-5`*）、Drawer 锚定、绝对定位后缀按钮 |
| `border-left` / `border-right` | `border-inline-start` / `border-inline-end` | `border-s-*` / `border-e-*` | 侧边栏分隔边、Callout 左侧强调条、表格首尾列边 |
| `border-top` / `border-bottom` | `border-block-start` / `border-block-end` | `border-t-*` / `border-b-*` | 标签栏底线（`border-block-end`）、粘性表头底线 |
| `border-top-left-radius` 等 | `border-start-start-radius` / `border-end-end-radius` | `rounded-ss-*` / `rounded-ee-*` | 拼接式 `InputGroup` 首尾圆角、侧边抽屉单侧圆角 |
| `text-align: left \| right` | `text-align: start \| end` | `text-start` / `text-end` | 表单标签对齐、表格数值列行尾对齐 |
| `scroll-margin-left/right` | `scroll-margin-inline` / `scroll-padding-inline` | `scroll-mx-*` / `scroll-px-*` | 横向滚动 `Tabs` 防遮罩裁切（`scroll-margin-inline: 32px`） |
| `width` / `height`（逻辑约束） | `inline-size` / `block-size` / `min-block-size` | 按需配合逻辑流 | 触控 `min-block-size: 44px`、满宽菜单项 `inline-size: 100%` |

*唯一允许保留物理方向（`left`/`right`）的场景：明确的物理坐标系（如地理地图、屏幕绝对像素光标坐标 `clientX`、与方向无关的居中 `translate(-50%, -50%)`）。*

### 2. 图标镜像分类判别表（Mirror vs Non-Mirror）

通过统一语义类（如 `.ol-icon-directional` 或 Tailwind `rtl:-scale-x-100`）精准控制镜像，严禁对整个 `<svg>` 图标库一刀切翻转：

| 类别 | 处理策略 | 具体图标清单 | 判定原因 |
| :--- | :--- | :--- | :--- |
| **必须水平镜像（Mirror：`scaleX(-1)`）** | 随 `dir="rtl"` 自动左右镜像 | 后退/前进箭头（`ArrowLeft`/`ArrowRight`、`ChevronLeft`/`ChevronRight` 导航与子菜单展开指示）、返回/重做（`Undo`/`Redo`）、文本左对齐/缩进图标、带方向进度条、侧栏收起展开图标、登出/外部跳转箭头（`ExternalLink` / `LogOut`）、步骤条流向箭头 | 这些图形直接编码了“起点 -> 终点”的文本阅读或导航流向（*须修复 `menu.tsx` 中 `MenuSubTrigger` 的 `ChevronRight` 补齐 `rtl:rotate-180` / `rtl:-scale-x-100`*） |
| **严禁镜像（Do Not Mirror）** | 保持原始几何方向不变 | **时钟与计时器**（`Clock`、`History`、`Timer`、`RefreshCw` 顺时针语义）、**音视频媒体控制**（`Play`、`Pause`、`FastForward`、`Rewind`、`SkipForward`、`Volume`）、**勾选对勾**（`Check`、`CheckCircle2`）、**品牌 Logo / 字符字形**（OpenLinkOS 几何徽标、字母图标、问号 `?` 除非采用阿拉伯语专属 `؟` 字符）、**通用静物与状态符号**（放大镜 `Search`、锁 `Lock`、眼睛 `Eye`、警告三角 `AlertTriangle`、垃圾桶 `Trash`） | 时钟顺时针、磁带/播放物理方向、对勾与品牌标志属于普世或物理惯例，翻转后会产生错觉甚至损毁品牌识别 |

### 3. RTL 键盘方向键反转契约

组件读取宿主计算方向（`getComputedStyle(el).direction === 'rtl'` 或 `@base-ui/react` `DirectionProvider`）后，按以下矩阵映射横向键位（纵向 `ArrowUp`/`ArrowDown` 保持不变）：

| 组件类型 | LTR 行为 | RTL 行为（强制反转） |
| :--- | :--- | :--- |
| **横向 `Tabs` / `SegmentedControl` / `Toolbar`** | `ArrowRight` = 下一项，`ArrowLeft` = 上一项 | **`ArrowLeft` = 下一项（向行尾推进），`ArrowRight` = 上一项（向行首回退）** |
| **嵌套子菜单（`MenuSubTrigger`）** | `ArrowRight` = 展开右侧子菜单，`ArrowLeft` = 关闭并返回父菜单 | **`ArrowLeft` = 展开左侧子菜单，`ArrowRight` = 关闭并返回父菜单** |
| **树形列表（`Tree`）** | `ArrowRight` = 展开节点或进入首子节点，`ArrowLeft` = 折叠节点或返回父节点 | **`ArrowLeft` = 展开/进入，`ArrowRight` = 折叠/返回** |
| **横向滑块（`Slider` / `KineticSlider`）** | `ArrowRight` = 步进增加，`ArrowLeft` = 步进减少 | **`ArrowLeft` = 步进增加，`ArrowRight` = 步进减少** |
| **水平平移位置与 `Home` / `End`** | `Home` = 最左首项，`End` = 最右末项 | `Home` = 最右首项（逻辑第一项），`End` = 最左末项（逻辑最后一项） |

### 4. RTL 负 `scrollLeft` 坐标归一化与双向文本隔离

#### A. 负 `scrollLeft` 归一化公式
现代浏览器（Chromium 85+、Firefox、Safari 15.4+，符合 CSSOM View 规范）在 `dir="rtl"` 横向滚动容器中遵循 **Negative `scrollLeft`** 模型：
- 位于逻辑起点（最右侧）时：`scrollLeft === 0`；
- 向逻辑终点（左侧）滚动距离 $d$ 时：`scrollLeft === -d`（最小值为 `-(scrollWidth - clientWidth)`）。

凡需测量滚动偏移、判断是否到达起止边缘或计算横向滑块位移（如 `Tabs` 指示条、滚动渐隐阴影 JS 回退）的代码，必须使用统一归一化偏移量 `logicalScrollOffset`（恒为 `[0, maxScroll]` 非负数）：

```ts
// 兼容现代 Negative 模型（Chromium/Firefox/Safari）与历史正值降序模型
function getLogicalScrollStart(el: HTMLElement): number {
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  if (maxScroll === 0) return 0;
  const isRtl = getComputedStyle(el).direction === 'rtl';
  if (!isRtl) return el.scrollLeft;
  // 现代规范引擎下 RTL scrollLeft <= 0；取绝对值即距行首的逻辑距离
  return el.scrollLeft <= 0 ? Math.abs(el.scrollLeft) : maxScroll - el.scrollLeft;
}
```

- **边缘滚动首选零 JS 方案**：横向标签栏边缘渐隐遮罩优先采用 **CSS Scroll-Driven Animations**（`animation-timeline: scroll(self inline)`），天然遵循逻辑 `inline` 轴，自动适配 LTR 与 RTL 且零 `scrollLeft` 兼容负担。
- **滑块绝对位置计算**：在 `dir="rtl"` 下计算激活 Tab 相对于 `tablist` 逻辑起点的位移时，须以 `getBoundingClientRect()` 差值配合逻辑轴 `inset-inline-start` 或以 `right` 基准换算 `translate3d(-offset, 0, 0)`，绝不可直接把 LTR 的 `offsetLeft` 当作 RTL 坐标。

#### B. 双向混排文本隔离（BiDi Isolation）
当 RTL 界面中嵌入 LTR 技术标识符（URL、代码片段、文件路径、邮箱、版本号、带负号或连字符的指标如 `-12.4ms`、电话号码）时：
- 使用 `<bdi>` 标签或 CSS `unicode-bidi: isolate` + `dir="ltr"` 包裹技术标识符，防止标点与负号在双向算法（Unicode UAX #9）下错位跑到右侧（如避免 `-12ms` 被错排成 `12ms-`）。

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **间距与定位属性** | 全面使用 `padding-inline`、`margin-inline`、`inset-inline-start`、`border-block-end` | 在组件样式中硬编码 `pl-4`、`right-5`、`border-l-2`、`text-left` 导致切换 `dir="rtl"` 布局错乱 |
| **方向性图标** | 给导航箭头、子菜单 `ChevronRight`、`Undo/Redo` 加 `rtl:-scale-x-100` | 让所有图标在 RTL 下纹丝不动（子菜单向左展开却挂着向右箭头），或把时钟/播放/对勾强行左右翻转 |
| **横向键盘导航** | 按 `direction === 'rtl'` 反转 `ArrowLeft` / `ArrowRight` 语义 | 在 `dir="rtl"` 中写死 `ArrowRight` 跳到下一项，让用户按右箭头焦点却往左走（*须修复 `sliding-glass-tabs.tsx` 缺少 RTL 反转的问题*） |
| **RTL 滚动测量** | 使用 `Math.abs(el.scrollLeft)` 归一化或纯 CSS `scroll(self inline)` | 写 `if (el.scrollLeft > 0)` 判断已滚动（现代引擎 RTL 滚动后 `scrollLeft` 为负数，该判断永远为 `false`！） |
| **技术字符混排** | 对代码、URL、带符号数值（`-4.2%`）、CLI 命令应用 `<bdi>` 或 `dir="ltr"` 隔离 | 让负号、版本号或路径斜杠在 RTL 段落里被 BiDi 算法颠倒顺序 |

---

## 可机检不变量

1. **物理方向属性静态 Lint**：扫描 `packages/registry/src/components/` 与 `packages/registry/src/styles/`，针对流式定位/间距/单边圆角/文本对齐，禁止新增非白名单的物理类名（`ml-*`、`mr-*`、`pl-*`、`pr-*`、`left-*`、`right-*`、`text-left`、`text-right`、`border-l-*`、`border-r-*`、`rounded-l-*`、`rounded-r-*`），强制改用对应逻辑属性。
2. **RTL 键盘镜像 E2E 断言（Playwright）**：在 `<html dir="rtl">` 页面上聚焦 `Tabs`、`SegmentedControl`、`Tree`、`Menu` 首位子项，派发 `ArrowLeft`，断言焦点移动至逻辑第 2 项（DOM 索引 `+1`）；派发 `ArrowRight` 返回逻辑第 1 项。
3. **RTL 横向溢出滚动与滑块对齐断言**：在 `dir="rtl"` 窄视口横向滚动 `Tabs` 中点击各 Tab，断言激活滑块几何中心与目标 Tab 中心水平偏差 `<= 1px`，且 `scrollLeft` 处于合法范围并无水平溢出截断。
4. **图标镜像分类断言**：审计所有带 `ChevronRight` / `ArrowRight` 的组件（如 `MenuSubTrigger`、`Breadcrumb`、`Pagination`）在 `dir="rtl"` 下 Computed `transform` 包含水平翻转或已替换为对应方向变体；同时断言 `Check` / `Clock` / `Play` 图标在 `dir="rtl"` 下 Computed `transform === 'none'`。
5. **BiDi 数值隔离测试**：在 `dir="rtl"` 容器内渲染带负号监控指标与 URL 路径，验证 DOM 节点包含 `<bdi>` 或 `unicode-bidi: isolate` 保护。

---

## 一手参考

- **W3C CSS Logical Properties and Values Level 1**：<https://www.w3.org/TR/css-logical-1/>
- **W3C CSSOM View Module — `scrollLeft` in RTL**：<https://drafts.csswg.org/cssom-view/#dom-element-scrollleft>
- **Apple HIG — Right to Left (Mirroring vs Non-Mirrored Icons & Clocks/Media)**：<https://developer.apple.com/design/human-interface-guidelines/right-to-left>
- **Material Design — Bidirectionality (Mirroring Rules)**：<https://m2.material.io/design/usability/bidirectionality.html>
- **Unicode Standard Annex #9 (UAX #9) — Bidirectional Algorithm & HTML `<bdi>`**：<https://unicode.org/reports/tr9/>
- **Base UI — `DirectionProvider`**：<https://base-ui.com/react/utils/direction-provider>
