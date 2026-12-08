# 语境轴一：视口包络（Viewport Envelope）

## 唯一职责

本文档唯一负责定义视口包络（Viewport Envelope）这一独立语境轴，规范任意界面宿主容器按可用空间尺寸落入 `Micro`、`Compact`、`Medium`、`Expanded`、`Wall` 五个离散区间时的空间拓扑推导规则。

---

## 第一性原理

1. **容器尺寸优先于物理设备类型**：人眼感知界面密度取决于**当前渲染容器的实际可用逻辑像素包络（Inline Size × Block Size）**，而非硬件营销分类。一块 14 英寸笔记本屏幕上的 360px IDE 侧栏、一个 390px 手机竖屏、一个 380px 浏览器扩展弹窗，在几何拓扑上同属窄幅空间，绝不能用 `navigator.userAgent` 或设备名称决定布局。
2. **阅读测量恒定性（Constant Measure）**：无论容器是 390px 还是 3840px，人类水平扫视单行正文的舒适跨度始终锁定在有限字符区间内（见 [`../visual/typography.md`](../visual/typography.md)）。当包络进入 `Expanded` 与 `Wall` 时，新增宽度应用于**增加并行信息窗格（Multi-Pane）**或**扩展负空间画幅**，严禁将单列正文或表单输入框拉伸至整屏宽度。
3. **双维度包络约束**：虽然多数滚动界面以主轴宽度（`inline-size`）作为首要判据，但高度（`block-size`）同样构成硬性物理边界——横屏手机、桌面底部 Dock 栏、状态栏小组件在高度受限时必须触发垂直压缩与固定 Chrome 退让，防止内容视窗被页头页脚挤占至不可用。
4. **容器查询取代脆弱视口断点**：所有组件与复合区域的布局切换必须默认建立在 CSS Container Queries（`@container`）之上；全局 `@media (width ...)` 仅用于最外层 `Standalone` 视口骨架切换，确保同一组件置入 `Embedded` 侧栏或分屏窗口时无须改写即可自适应。

---

## 坐标取值

下表定义 `Viewport Envelope` 的五个离散区间。阈值采用 CSS 逻辑像素（`px` / `dp`），与 Material Design 3 Window Size Classes 及 Apple HIG 尺寸类别兼容对齐，并补充面向微浮窗与远距大屏的 `Micro`、`Wall` 两端：

| 坐标值 | `inline-size` 区间 | 典型 `block-size` 特征 | 典型物理承载场景（仅作例证，非封闭清单） | 空间拓扑模型 |
| :--- | :--- | :--- | :--- | :--- |
| **`Micro`** | `< 400px`（常见 `240px–399px`）或 `block-size < 320px` | 极度受限，通常单任务短视窗 | 状态栏 Popover、浏览器扩展弹窗、桌面悬浮 Spotlight / HUD、IDE 窄侧栏、Watch / 小组件卡片 | **单焦点单列（Single-Focus Stack）**：禁止持久侧栏，每次只呈现 1 项核心任务流 |
| **`Compact`** | `400px – 599px`（含 `360px–599px` 全屏移动视口） | 竖屏为主，垂直滚动充分 | 竖屏智能手机全屏应用、窄分屏窗口、桌面紧凑伴随窗口 | **单窗格堆叠（Single-Pane）**：底部导航栏或抽屉导航，详情以全屏推入或底部 Sheet 承载 |
| **`Medium`** | `600px – 839px` | 中等宽度，双列开始成立 | 竖屏平板、展开折叠屏、桌面半屏分屏窗口、较宽 IDE 辅助面板 | **窄轨 + 单/双窗格（Rail + 1–2 Panes）**：可折叠导航轨（`56px`，对应 `--ol-size-rail`）或自适应双列主辅视图 |
| **`Expanded`** | `840px – 1919px`（细分为 `840–1199px` 紧展与 `1200–1919px` 宽展） | 桌面标准工作视口 | 笔记本屏幕、横屏平板、标准 1080p/2K/Retina 桌面显示器窗口 | **持久多窗格（Persistent Multi-Pane）**：左侧分组导航栏 + 中央主工作区 + 可选右侧检查器（Inspector） |
| **`Wall`** | `≥ 1920px` 且观看距离 `≥ 1.5m`（或超宽 `≥ 2560px` 监控/展陈视口） | 超宽多屏、远距浏览或全域监控 | 运维监控墙（NOC Wallboard）、会议室看板、4K/5K 全屏展陈、指挥中心大屏 | **分区仪表矩阵（Zoned Macro Grid）**：严禁把单行文本铺满全宽；按最大安全视距放大字阶与状态对比度 |

> [!NOTE]
> **宽度 `360px–399px` 的判定消歧**：当容器处于 `Hosting = Standalone` 全屏移动设备时，即使逻辑宽度为 `375px` 或 `390px`（如常见 iPhone 竖屏），因具备完整屏幕高度（`block-size ≥ 660px`）与持久化导航槽位，其视口包络归入 **`Compact`**；仅当宽度 `< 400px` 且寄生于 `Embedded` / `Overlay` 宿主，或 `block-size < 320px` 时归入 **`Micro`**。

---

## 推导规则

本轴不重复定义视觉或行为原子的具体参数公式，而是通过下表将 `Viewport` 坐标映射至各原子规范的指定档位：

| 目标原子规范 | `Micro` | `Compact` | `Medium` | `Expanded` | `Wall` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[`../visual/grid.md`](../visual/grid.md)** | `1` 列；容器内边距取最小值档；禁用多栏分屏 | `4` 列移动栅格；单主窗格；侧栏折叠为顶层抽屉 | `8` 列栅格；支持 `NavRail + Main` 或 `List + Detail` 双栏 | `12` 列栅格；支持 `Sidebar (220–260px) + Main + Optional Inspector (320–400px)` | 多区块独立子栅格；单个文本或表单容器强制锁定最大宽幅上限（见 `grid.md`） |
| **[`../visual/spacing.md`](../visual/spacing.md)** | 严格维持 `outer_padding >= inner_gap` 的紧凑档，优先保证单屏无多余留白浪费 | 外边距与安全区对齐（`env(safe-area-inset-*)`）；组间留白 `≥ 1.5×` 组内间距 | 标准节奏，窗格间以细边或明度差区隔，禁用双硬分割 | 按 `Intent` 轴选择紧凑运营节奏或宽松叙事节奏 | 放大区块间呼吸河流，使 2 米外 9px 模糊体检依然区块分明 |
| **[`../visual/typography.md`](../visual/typography.md)** | 压缩超大展示标题（Display）；主标题退至工具级字阶；严禁横排超长标签 | 正文维持舒适字阶；移动端输入框字号硬性锁定 `≥ 16px`；标题必启 `text-wrap: balance` | 启用标准完整字阶，正文严格约束 `60–80ch` 行长 | 完整层级可用；表格与 KPI 启用 `tabular-nums` | 整体字阶按视距比例上浮（基准正文 `≥ 18–24px`，KPI 数字 `≥ 48px`），确保远距可读 |
| **[`../visual/shape.md`](../visual/shape.md)** | 外框采用紧凑同心圆角阶梯；全屏内贴边项可收束至直角 | 底部 Sheet 仅顶角圆角；全屏页边不浪费圆角外框空间 | 窗格容器采用标准同心圆角减法 | 遵循三层同心圆角阶梯（`frame → container → control`） | 大尺寸模块适度放大外框圆角并保持同心减法，防止远距观感生硬 |
| **[`../behavior/hit-target.md`](../behavior/hit-target.md)** | 在有限空间内依然严守当前 `Modality` 最小热区下限，通过减少并列按钮数量腾挪空间 | 配合触控模态优先底部拇指热区放置主导航与高频操作 | 兼顾侧轨触控热区与指针紧凑工具条 | 允许高密度工具栏（`32–36px` 行高），满足 WCAG 2.5.8 `≥ 24×24px` | 非交互展示墙可隐藏微操控件；若支持遥控/触控交互则热区放大至 `≥ 56px` |
| **[`../behavior/focus.md`](../behavior/focus.md)** | 列表与输入框开箱即聚焦；水平滚动栏加 `padding-block` 防焦点环裁切 | 抽屉打开时启用焦点陷阱；关闭后归还至触发按钮 | 多窗格间支持地标跳转（Skip Link / 窗格快捷键） | 完整键盘地标跳转、Roving Tabindex 与 `Cmd/Ctrl+K` 全局命令入口 | 若为只读大屏，提供远距高对比焦点指示器用于大屏遥控巡检 |
| **[`../components/tabs.md`](../components/tabs.md) / [`../components/nav-tabs.md`](../components/nav-tabs.md)** | 仅限 2–3 项短标签或改用 `SegmentedControl` / 下拉切换，严禁多行折行 | `Tabs` 启用横向滚动 + 动态边缘渐隐遮罩；`NavTabs` 转为底部栏或滚动条 | `Tabs` 支持滚动遮罩；`NavTabs` 可切换 Priority+ `More` 折叠菜单 | `NavTabs` 默认 Priority+ `More` 折叠；`Tabs` 全量平铺 | 尽量避免深层 Tab 嵌套；用并列分区直接呈现核心视图 |
| **[`../components/data-table.md`](../components/data-table.md)** | 严禁塞入多列宽表；降级为键值紧凑列表（`DescriptionList`）或单指标摘要 | 按列优先级折叠次要列，或切换为结构化卡片列表，禁止整页横向溢出错位 | 保留核心 4–5 列，其余收纳进抽屉详情 | 完整多列数据表，支持粘性表头与批量操作条 | 只展示高优先级状态列，禁用横向滚动条 |

### 高度受限退让规则（Short-Viewport Fallback）

当任意包络出现 `block-size < 480px`（例如横屏手机、桌面分屏底栏、超扁 HUD）：

1. 所有 `position: sticky` 顶栏/页脚必须自动收缩高度或取消粘性固定，保障内容可读区占比 `≥ 65%`；
2. 模态 [`../components/dialog.md`](../components/dialog.md) 内部自动切换为固定头尾 + 中间独立滚动体（`max-block-size: calc(100dvb - 32px)`），防止确认按钮被推出视口外。

---

## 防范红线（Do / Don't）

| 维度 | Do（强制遵循） | Don't（严禁踩踏） |
| :--- | :--- | :--- |
| **响应机制** | 用 `@container (inline-size >= ...)` 驱动组件内部重排，让同一组件在 `Expanded` 主区与 `Micro` 侧栏都自然成立 | 用 `window.innerWidth` 或 JS User-Agent 字符串判断"是不是手机"再条件渲染两套 DOM |
| **宽度利用** | 在 `Expanded` / `Wall` 中通过多窗格、检查器面板、最大行宽容器消化富余宽度 | 把表单输入框、正文段落或 Dialog 卡片无限制横向拉宽至 `1600px+` |
| **窄屏表格** | 在 `Compact` / `Micro` 中按列优先级折叠或切换紧凑列表视图 | 让 10 列宽表格撑破视口导致整页出现双滚动条或不可点击的溢出列 |
| **标签栏换行** | 在窄视口下采用横向滚动遮罩或 Priority+ `More` 菜单（见 [`../components/tabs.md`](../components/tabs.md)） | 允许横向标签栏折成两行，破坏面板空间附着隐喻 |
| **微视口导航** | `Micro` 视口保持单层轻导航或返回栈，把全部像素留给核心任务 | 在 `360px` 扩展弹窗或 HUD 内硬塞左侧 Sidebar + 顶栏 + 面包屑三层骨架 |

---

## 可机检不变量

1. **零整页横向溢出（Zero Horizontal Overflow）**：在 `320px`（`Micro`）、`390px`（`Compact`）、`768px`（`Medium`）、`1280px`（`Expanded`）、`2560px`（`Wall`）五个标准回归宽度下，`document.documentElement.scrollWidth <= document.documentElement.clientWidth` 必须恒为真。
2. **容器查询优先声明**：组件级样式不得依赖 `min-device-width` 或 JS `navigator.userAgent` 分支；`packages/registry` 中布局自适应类优先绑定 `@container` 与逻辑属性（`inline-size` / `block-size`）。
3. **正文行宽硬上限**：所有流式长正文段落（`p`, `.ol-prose`）在 `Expanded` 与 `Wall` 视口下的计算渲染宽度不得超过 `80ch`（对应 [`../visual/typography.md`](../visual/typography.md)）。
4. **短视口可用面积下限**：在 `block-size = 420px` 回归测试中，所有固定顶栏与底栏高度之和不得超过视口高度的 `35%`，且模态框主操作按钮必须位于可视视口内可点击。
5. **微视口无持久侧栏**：当容器标注 `data-ol-viewport="micro"` 或容器宽 `< 400px` 时，持久侧边栏元素不得以 `display !== 'none'` 且占用静态文档流宽度的方式渲染。
6. **严格 CSP 合规**：所有基于视口或容器的尺寸标记均通过 CSS `@container`、`@media` 或静态 `data-ol-viewport` 属性驱动，零 JSX `style={{}}` 动态写入像素宽高。

---

## 一手参考

- [Material Design 3 — Applying Layout & Window Size Classes](https://m3.material.io/foundations/layout/applying-layout/window-size-classes)
- [Apple Human Interface Guidelines — Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [W3C CSS Containment Module Level 3 (Container Queries)](https://www.w3.org/TR/css-contain-3/)
- [MDN — CSS Container Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
- [W3C WCAG 2.2 — Success Criterion 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
