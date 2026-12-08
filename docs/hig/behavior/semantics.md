# 语义角色（Semantics）

## 唯一职责

本规范仅定义原生 HTML 元素选型、WAI-ARIA 角色边界、页面地标区域划分、动态无障碍播报区策略、装饰层辅助技术隐藏规则、标题大纲层级纪律。

本规范不负责键盘焦点游走机制（见 [focus.md](./focus.md)）、十态视觉外观矩阵（见 [states.md](./states.md)）、错误或引导微文案措辞（见 [copy.md](./copy.md)）、具体组件的微观样式细节（见 [tabs.md](../components/tabs.md)、[segmented-control.md](../components/segmented-control.md)、[nav-tabs.md](../components/nav-tabs.md)）。

---

## 第一性原理

1. **ARIA 第一法则：原生 HTML 永远优先于手写 ARIA（First Rule of ARIA）**：能用 `<button>`、`<a>`、`<nav>`、`<main>`、`<input>`、`<table>` 表达语义时，绝不用 `<div role="button">` 拼凑——原生元素免费自带键盘事件、表单参与、中键新开、高对比度映射与零 Bug 无障碍树。
2. **绝不覆盖原生隐式语义破坏预期契约**：给 `<a href>` 强加 `role="tab"` 会抹去它的链接身份，破坏读屏器的链接导航清单与用户的 `Cmd+Click` 心智模型；视觉相似的组件（如横向标签、分段控制器、路由导航条）必须按行为本质严格拆分语义。
3. **语义树即盲人用户的视觉层次（Accessibility Tree as Layout）**：视觉用户靠留白和区块定位页面骨架；读屏器用户靠 Landmark 地标（`<main>`、`<nav>`、`<aside>`）与 `<h1>–<h6>` 标题大纲做 `O(1)` 跳跃浏览。缺失地标或跳级标题等同于把整页内容揉成一团无排版纯文本。
4. **播报节制（Polite by Default, Assertive Only for Emergencies）**：`aria-live="assertive"` 会强行打断读屏器正在朗读的当前句子；除严重阻断报错、会话超时或紧急安全告警外，一切异步状态变化一律使用 `aria-live="polite"`（`role="status"`）。
5. **噪音剔除（Silence Decorative Layers）**：纯装饰图标、光学高光伪元素、网格防抖隐形占位节点、背景粒子 Canvas 必须对无障碍树彻底隐身（`aria-hidden="true"`），防止读屏器读出重复文字或无意义的“图像、斜杠、空群组”。

---

## 量化规范

### 1. 五大高频交互元素语义边界矩阵（零混用铁律）

| 元素 / 角色 | 唯一适用意图 | 必带语义属性 | 原生 / 辅助预期行为 | 绝对禁止误用 |
| :--- | :--- | :--- | :--- | :--- |
| **`<a href>`（Link）** | 改变 URL 路由、跳转页面、下载文件、页内锚点定位（含 **`NavTabs`** 路由标签栏） | 合法 `href`；当前激活路由链接带 **`aria-current="page"`**（勿用 `aria-selected`） | 支持 `Enter` 跳转、`Cmd/Ctrl+Click` 新标签页打开、右键复制链接地址、读屏器归入 Links 列表 | **严禁给 `<a href>` 加 `role="tab"` 或 `role="button"`**；严禁无 `href` 的空 `<a>` 充当按钮 |
| **`<button type="button\|submit">`** | 触发页内动作（提交、打开弹层、复制、展开折叠、切换单个状态） | 明确 `type`（非提交按钮必写 `type="button"` 防表单误提交）；纯图标按钮必带 `aria-label`；切换按钮带 `aria-pressed`；弹层触发器带 `aria-expanded` + `aria-haspopup` | 支持 `Enter` **与** `Space` 双方触发 | 严禁用 `<div onClick>` / `<span onClick>` 替代；严禁用按钮做外链或常规页面导航 |
| **`role="tab"`（Tabs）** | 在**同一页面上下文内**切换互斥内容面板（必须配对真实 `role="tabpanel"`） | 容器 `role="tablist"`（多组时带 `aria-label`）；子项 `<button role="tab" aria-selected aria-controls="panel-id">`；面板 `<div role="tabpanel" aria-labelledby="tab-id">` | Roving `tabindex` + 方向键切焦点，`Tab` 一步进面板 | **无对应 `tabpanel` 时严禁使用 `role="tab"`**（*修复现有 `SlidingGlassTabs` 误用*）；不可将 `<a href>` 设为 `role="tab"` |
| **`role="radio"`（SegmentedControl / RadioGroup）** | 在 2–5 个互斥选项中切换**同一份数据**的视图模式/密度/时间窗，或表单单选 | 容器 `role="radiogroup"` + `aria-label`/`aria-labelledby`；子项 `role="radio" aria-checked="true\|false"`（或独立切换组 `role="group"` + `<button aria-pressed>`） | Roving `tabindex` + 方向键移动并单选 | 不可把路由跳转导航栏做成 `radiogroup`；`SegmentedControl` 超过 5 项须改用 `Select` 或 `Tabs` |
| **`role="menuitem"`（Menu）** | 浮层下拉命令菜单或右键上下文菜单中的单次操作命令 | 容器 `role="menu"`；子项 `role="menuitem"` / `role="menuitemcheckbox"` / `role="menuitemradio"`；分组用 `role="group"` + `aria-labelledby` | 仅存在于弹出的应用菜单上下文；方向键上下选择，`Enter`/`Space` 执行后关闭菜单 | **严禁把站点主导航栏（`<nav>`）写成 `role="menu"` / `role="menubar"`**（桌面应用菜单语义会劫持标准链接浏览行为） |

### 2. 地标区域（Landmark Regions）与唯一命名规范

每个完整页面必须由清晰且不重叠的语义地标构成，严禁任意正文内容游离于所有地标之外：

| HTML5 元素 | 隐式 ARIA Landmark | 页面配额 | 命名规则 |
| :--- | :--- | :--- | :--- |
| **`<header>`**（`<body>` 直接作用域） | `banner` | 全页最多 **1 个** | 唯一时不强制命名；`<article>`/`<section>` 内部的 `<header>` 不触发 `banner` |
| **`<nav>`** | `navigation` | 按需（主侧栏、顶部导航、面包屑、分页） | **页面存在 `>= 2` 个 `<nav>` 时，每一个都必须提供唯一简洁 `aria-label`**（如 `Primary`、`Breadcrumb`、`Pagination`；**标签文本本身不要重复包含“navigation / 导航”一词**，读屏器会自动追加角色名） |
| **`<main>`** | `main` | 全页严格 **1 个可见 `<main>`** | 页面首位提供跳过导航链接（Skip to main content link），聚焦可见 |
| **`<aside>`** | `complementary` | 0–1 个（如详情 Inspector、目录 TOC） | 与主内容并行互补；多个时必带唯一 `aria-label` |
| **`<footer>`**（`<body>` 直接作用域） | `contentinfo` | 全页最多 **1 个** | 放置版权、法务、全局元信息 |
| **`<search>`**（或 `role="search"`） | `search` | 按需 | 包裹全局站内搜索或 Command 搜索区域 |
| **`<section>`** | 仅在携带 `aria-label`/`aria-labelledby` 时升级为 `region` | 克制使用（全页 `<= 6` 个顶层地标） | 防止把每个普通卡片都标成 `region` 污染地标列表 |

### 3. 动态播报区（Live Regions）铁律

| 属性 / 角色 | 等价行为 | 适用场景 | 强制工程规则 |
| :--- | :--- | :--- | :--- |
| **`aria-live="polite"`** / **`role="status"`** | 等待读屏器播完当前朗读句后依次播报 | 常规 `Toast`、自动保存 `Saved`、表格筛选命中条数变更（`Showing 12 results`）、AI 状态步进（`ThinkingOrb` 阶段切换）、原地复制成功提示 | **容器节点必须在页面加载时预先挂载在 DOM 中为空壳**，仅动态更新其内部文本；绝不可在注入文案的同一帧才挂载 `aria-live` 容器（否则 VoiceOver / NVDA 漏报） |
| **`aria-live="assertive"`** / **`role="alert"`** | 立即打断当前朗读并优先宣读 | 致命系统故障、表单提交失败顶层错误汇总、会话即将强制过期、破坏性操作异常中止 | 严格限流防洪峰；同一表单校验错误切忌同时触发 5 个 `role="alert"` 互相打断；高频流式字符输出（LLM Token 逐字吐出）**严禁**设 `assertive`，须按语义段落或完成态做 `polite` 节流播报 |
| **`aria-atomic="true"`** | 局部节点变动时整段重新朗读 | 短状态条（如 `Step 2 of 4`、`3 items selected`） | 长列表或聊天流禁止 `aria-atomic="true"`（否则每次新增一条消息都会从头重读整段对话） |

### 4. 装饰层隐藏协议（`aria-hidden="true"`）

以下 5 类元素**必须**对辅助技术彻底静默：
1. **伴随明确文本标签的装饰图标**（如按钮左侧 `<Plus aria-hidden="true" />` + `Create monitor`、Toast 状态图标、菜单子项 `ChevronRight`）。
2. **防字重抖动隐形占位节点**（CSS Grid `1 / 1` 预占位节点必须加 `aria-hidden="true"`；CSS 伪元素方案必须带 CSS Content L3 空替代文本 `content: attr(data-content) / ""`）。
3. **光学特效、材质与背景 Canvas**（`OpticalDustCanvas`、`BorderBeam` 流光层、玻璃菲涅尔高光层、分隔斜线 `/`）。
4. **纯指针辅助按钮**（如横向标签栏左右翻滚箭头：同时设 `tabindex="-1"` 与 `aria-hidden="true"`，键盘用户直接用方向键即可滚入视图）。
5. **红线禁忌**：**绝对禁止对任何可聚焦元素或其祖先元素设置 `aria-hidden="true"`**（导致键盘焦点击中“隐形黑洞”，直接触发 `axe-core` `aria-hidden-focus` 严重错误）；隐藏背景内容请改用标准 HTML `inert` 属性。

### 5. 标题大纲纪律（Heading Outline Discipline）

- **全页有且仅有 1 个 `<h1>`**，代表当前路由/视图的核心主题（页面主标题），不把导航栏左上角小 Logo 强标为 `<h1>`（仪表盘与内页中 Logo 为 `<a href="/">`）。
- **严格单调递增，严禁跳级**：`<h1> -> <h2> -> <h3> -> <h4>`，严禁为了追求较小字号从 `<h1>` 直接跳到 `<h4>`——视觉字号由排版语义类与令牌（见 [typography.md](../visual/typography.md)）解耦控制，语义层级仅由文档信息结构决定。
- **模态框内标题独立成树**：打开 `Dialog` / `AlertDialog` 时，对话框标题（如 `<h2>`）经 `aria-labelledby` 关联至 `[role="dialog"]`。

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **路由横向标签栏** | `<nav aria-label="Repository"><a href="..." aria-current="page">` | 把路由跳转标签写成 `role="tablist"` + `<a role="tab">` |
| **无面板模式切换** | `SegmentedControl` 使用 `role="radiogroup"` + `role="radio"`（或 `aria-pressed`） | 没有 `tabpanel` 却套用 `role="tablist"` / `role="tab"` |
| **图标按钮可访问名** | 纯图标按钮配 `aria-label="Close dialog"`，内部 `<svg aria-hidden="true" />` | 裸图标 `<button><X /></button>` 导致读屏器只报“按钮” |
| **Live Region 挂载** | 提前挂载空 `<div role="status" aria-live="polite" className="sr-only">` 再注入更新文本 | 条件渲染 `{copied && <span role="status">Copied</span>}` 导致部分读屏器漏播 |
| **焦点与 `aria-hidden`** | 对背景惰性容器使用原生 `inert` 属性 | 给含 `<button>` 的抽屉或弹窗外部加 `aria-hidden="true"` 却未移除焦点能力 |
| **标题选型** | 按大纲选 `<h2>`/`<h3>`，用样式类控制字号 | 因为 `<h4>` 默认字小，在 `<h1>` 下面直接写 `<h4>` 破坏大纲层级 |

---

## 可机检不变量

1. **`axe-core` 零违例门禁（Playwright E2E）**：在所有 Showcase 路由、组件矩阵与交互展开态（Dialog/Menu/Popover 打开态）运行 `axe-core`（WCAG 2.2 AA 规则集），断言 `violations.length === 0`，重点守卫 `aria-allowed-role`、`aria-hidden-focus`、`button-name`、`link-name`、`landmark-one-main`、`landmark-unique`、`heading-order`、`region`。
2. **三语义标签族静态断言**：
   - `[role="tab"]` 的节点标签名不得为 `A`（禁止 `<a role="tab">`），且必须存在匹配的 `aria-controls` 指向真实 `[role="tabpanel"]`；
   - `SegmentedControl` 根节点不得出现 `role="tablist"`；
   - `NavTabs` 内部激活项必须存在 `aria-current="page"` 且位于 `<nav>` 内。
3. **无孤立点击容器检查（Lint / AST）**：扫描 `packages/registry/src/components/`，禁止给 `<div>` / `<span>` 直接绑定 `onClick` 而不具备合法原生按钮/链接或完整键盘+角色契约。
4. **标题单调性与唯一 `<h1>` 断言**：任意页面可见 DOM 中 `document.querySelectorAll('h1').length === 1`，相邻可见标题层级差满足 `nextLevel <= prevLevel + 1`。
5. **非空可访问名覆盖率 100%**：所有 `<button>`、`<a href>`、`<input>`、`<select>`、`[role="dialog"]` 的 Computed Accessible Name 均非空且不重复冗余角色词（如避免 `aria-label="Primary navigation"` 中的 `navigation`）。

---

## 一手参考

- **W3C WAI-ARIA 1.2 Specification**：<https://www.w3.org/TR/wai-aria-1.2/>
- **W3C Using ARIA — Five Rules of ARIA**：<https://www.w3.org/TR/using-aria/>
- **W3C WAI-ARIA Authoring Practices Guide (APG) — Landmarks, Tabs, Radio Group, Menu, Alert & Status**：<https://www.w3.org/WAI/ARIA/apg/>
- **W3C WCAG 2.2 — SC 1.3.1 Info and Relationships & SC 4.1.2 Name, Role, Value & SC 4.1.3 Status Messages**：<https://www.w3.org/TR/WCAG22/>
- **Base UI — Accessibility Architecture**：<https://base-ui.com/>
