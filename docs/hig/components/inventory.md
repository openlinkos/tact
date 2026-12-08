# OpenLinkOS v5 组件全集目录（Component Inventory）

## 唯一职责

建立 OpenLinkOS v5 面向人类工程师、AI 编程代理的唯一权威组件资产台账，以三层分层架构统一定义 62 项可安装 Registry 组件资产的归属层级、底层无头依赖、工程状态、`beacon/frontend` 真实业务需求映射、专属微观规范索引。

## 目录治理原则

1. **纯碳硬件工艺、空间理论、真物理引擎三位一体**：在 v4 完整交付生产原语、空间理论与 6 大真物理引擎的基础上，v5 进一步以 **62 项独立可安装 Registry 包**（涵盖 4 项核心基础 + Tier 1 生产原语含全新 `Slider`/`ScrubSlider` + Tier 2 工作台复合件 + Tier 3 100% MIT 开源单色真物理光学引擎与全新 `SpringCurve`）全面达成 `libraries.dev` × `DialKit` × `Skiper UI` 级硬件质感与零蓝偏纯碳/纯瓷视觉体系。
2. **一原语一语义（单职责铁律）**：标签家族严格分离 [`Tabs`](./tabs.md)（支持 `stabilizeHeight` 垂直零跳动）、[`SegmentedControl`](./segmented-control.md)（默认全胶囊顶光滑块）、[`NavTabs`](./nav-tabs.md)；弹窗家族分离 [`Dialog`](./dialog.md) 与 `AlertDialog`；锚定浮层统一遵守 [`placement.md`](../behavior/placement.md) 空间定位理论与 [`stability.md`](../behavior/stability.md) 垂直空间稳定定律。
3. **无重复双份实现**：全部生产组件、硬件滑块、弹簧曲线器与物理引擎均以 `@openlinkos/tact-registry` 为单一源码源，彻底杜绝展厅重复实现。
4. **严格依赖底座**：所有 Tier 1 原语优先构建于 `@base-ui/react@1.9.0` 对应无头原语之上；所有 62 项资产严格遵守 Strict CSP（`style-src 'self'`，零 JSX `style={{}}`，零 `<style>`，零 `setAttribute('style')`，零 `light-dark()`）、React 19、Tailwind CSS v4、零色偏纯碳/纯瓷令牌（294 枚 DTCG 令牌）、WCAG 2.2 AA、Machado CVD 及 W3C CLREQ 中英双语规范。
5. **100% MIT 开源单色物理工艺（Zero Neon Blue）**：Tier 3 所有 6 款高分屏 Canvas 2D / SVG 真物理引擎（`ThinkingOrb`、`BorderBeam`、`LiquidGooey`、`MetalRing`、`VoiceWave`、`ImageReveal`）及全新 `SpringCurve` 均默认采用高对比单色银白/钛银/黑曜石墨工艺，安放于无网格零水印的纯碳（`#101010`/`#171717`）或纯瓷（`#f0f0f0`/`#efefef`）展柜中，全状态、全参数与一键 Agent Prompt 100% 开源免费。

## 依赖原子规范

- 架构总览：[HIG 索引](../README.md)
- 五维上下文轴：[视口包络](../context/viewport.md)、[宿主模式](../context/hosting.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)、[交互范式](../context/paradigm.md)
- 视觉原子底座：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[栅格系统](../visual/grid.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)、[光学补偿](../visual/optics.md)
- 行为原子底座：[动效规范](../behavior/motion.md)、[空间定位](../behavior/placement.md)、[空间高度稳定](../behavior/stability.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)、[微文案规范](../behavior/copy.md)

## 状态分类定义

| 状态标签 | 含义 | 执行动作 |
| :--- | :--- | :--- |
| `exists-keep` | 现有实现架构干净，仅需接入 v3 语义 Token 微调 | 保留 API，同步消除硬编码色值，补齐工艺验收测试 |
| `exists-refactor` | 现有组件存在明显工艺漏洞、材质越界或状态缺失 | 保持包名兼容或升级 v3 API，按对应微观 Spec 重构 |
| `merge-dedupe` | 存在多份重复实现或语义混淆 | 拆合为单一语义原语，下线冗余文件并迁移消费者 |
| `missing-P0` | `beacon/frontend` 当前生产页面直接阻塞的刚需原语 | Phase 2 首批交付，接入真实业务页面验收 |
| `missing-P1` | 完整设计系统及 AI-Native 生态的核心补齐项 | Phase 2–3 交付，进入官方 Registry 展厅 |

---

## Tier 1：核心生产原语（27 项 · `@base-ui/react@1.9.0` 底座）

聚焦日常 B2B、开发者控制台、表单、导航、浮层、反馈的高频原子件；除显式浮层 Chrome 外，内容层全部强制使用 L1/L2 不透明表面（遵循 [材质分层](../visual/material.md)）。

| # | 组件名 | 领域 | 底层原语 (`@base-ui/react`) | 当前状态 | 现有文件 / 处置 | `beacon/frontend` 真实需求映射 | 专属 Spec |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `Button` | 表单触发 | `@base-ui/react/button` | `shipped-v5` | `button.tsx`：v5 升级全胶囊默认（`shape="pill\|control"`）、紧凑 `32px/36px` 档位、新增 `subtle` 透明微阶与 `tinted` 外科钴蓝胶囊变体、`active:scale-[0.98]` 与 `border: 0` 顶光倒角 | 全站所有操作条、表单提交、危险删除（`ui/bits.tsx`, `monitors.tsx`, `Modal.tsx`） | [button.md](./button.md) |
| 2 | `Input` | 表单输入 | `@base-ui/react/input` + `field` | `shipped-v4` | `field.tsx`：单行/多行、`InputGroup` 点击穿透、移动端 `>= 16px`、v4 新增 `FormField` `reserveMessageSpace` 零跳校验槽 | 全站登录、表单、检索（`signin.tsx`, `monitor-form.tsx`, `vault/editor.tsx`） | [input.md](./input.md) |
| 3 | `InputGroup` | 表单输入 | `@base-ui/react/input` + `field` | `missing-P0` | 新增组合输入壳（前缀图标、后缀清除/显隐密码/一键复制、`kbd` 提示） | `ui/bits.tsx` `SecretInput`（密钥/Token 显隐）、`DataTable` 搜索栏、`vault/generator.tsx` | [input.md](./input.md) |
| 4 | `Textarea` | 表单输入 | `@base-ui/react/field` | `exists-refactor` | 随 `field.tsx` 重构，增加 `field-sizing: content` 渐进增强、字数计数器（`tabular-nums`） | `vault/editor.tsx` 备注、`access/rules.tsx` 策略文本、`monitoring/maintenance.tsx` 说明 | [input.md](./input.md) |
| 5 | `Checkbox` | 表单选择 | `@base-ui/react/checkbox` + `checkbox-group` | `missing-P0` | 新增三态（未选、已选、`indeterminate`）复选框，替代原生 `<input type="checkbox">` | `DataTable` 批量勾选、`access/rules.tsx` 机器多选、`access/templates.tsx` 目标勾选 | 待补 Spec |
| 6 | `RadioGroup` | 表单选择 | `@base-ui/react/radio-group` + `radio` | `missing-P0` | 新增标准单选组、卡片式 `Choicebox` 变体，支持方向键 Roving Tabindex | `access/templates.tsx` 目标范围选择、`monitoring/monitor-form.tsx` 探测类型 | 待补 Spec |
| 7 | `Switch` | 表单选择 | `@base-ui/react/switch` | `exists-refactor` | `switch.tsx`：收敛暗色外发光、统一中性/主色状态、合并 `micro-switch-chip.tsx` 冗余规则 | `platform/settings.tsx` 功能开关、`access/rules.tsx` 规则启停 | 待补 Spec |
| 8 | `Select` | 表单选择 | `@base-ui/react/select` | `shipped-v4` | `select.tsx`：`collisionPadding={12}`、`flip/shift`、`origin-[var(--transform-origin)]`、`[data-popup-open]` 触发高亮 | `access/cluster.tsx` Namespace 下拉、`DataTable` 移动端排序、`monitoring/monitor-form.tsx` | [overlay-panel.md](./overlay-panel.md) |
| 9 | `Combobox` | 表单选择 | `@base-ui/react/combobox` + `autocomplete` | `shipped-v4` | `combobox.tsx`：升级为生产级多选可删 Chip（`multiple`）、分组选项（`group`）、清空/加载/空态与 `collisionPadding={12}` 定位 | `monitoring/monitors.tsx` 标签/节点筛选、`access/rules.tsx` 主机与用户组检索 | [overlay-panel.md](./overlay-panel.md) |
| 10 | `NumberField` | 表单输入 | `@base-ui/react/number-field` | `missing-P1` | 新增带步进按钮、单位后缀、`tabular-nums` 对齐、键盘微调的数值输入 | `monitoring/monitor-form.tsx` 探测间隔/超时/重试次数、`vault/generator.tsx` 密码长度 | 待补 Spec |
| 11 | `OtpInput` | 表单输入 | `@base-ui/react/otp-field` | `missing-P0` | 新增 6/8 位分段验证码输入，支持自动粘贴拆分、`autocomplete="one-time-code"` | `platform/twofactor.tsx` TOTP / 邮件验证码、`platform/signin.tsx` 二步验证 | 待补 Spec |
| 12 | `Tabs` | 导航切换 | `@base-ui/react/tabs` | `shipped-v4` | `tabs.tsx`：专职页内下划线面板切换（24 项微观工艺），v4 新增 `stabilizeHeight` + `TabsPanels` / `TabsStableStack` Grid `1 / 1` 垂直零跳动 | `access/machines.tsx` 主机详情子面板、`platform/account.tsx` 账户分页签 | [tabs.md](./tabs.md) |
| 13 | `SegmentedControl` | 导航切换 | `@base-ui/react/radio-group` / `toggle-group` | `merge-dedupe` | 合并 `tabs.tsx(segmented)` + `sliding-glass-tabs.tsx` + `SlidingSegmentedTrack`，消灭暗色发光蓝胶囊 | `shell.tsx` `ThemeToggle`、`monitoring/monitors.tsx` 时间窗 `1h/3h/6h/24h/7d`、`access/templates.tsx` | [segmented-control.md](./segmented-control.md) |
| 14 | `NavTabs` | 导航切换 | 原生 `<nav><a>` + `@base-ui/react/menu` | `missing-P0` | 新增路由级水平导航栏，原生 `aria-current="page"` + Priority+ `More` 折叠菜单 | `platform/settings.tsx` 设置子路由、`access/cluster.tsx` 集群资源视图导航 | [nav-tabs.md](./nav-tabs.md) |
| 15 | `Breadcrumb` | 导航定位 | 原生 `<nav aria-label="Breadcrumb"><ol>` | `missing-P1` | 新增层级面包屑，窄屏自动中段省略菜单，末项 `aria-current="page"` | `shell.tsx` 顶栏分组路径、`access/cluster.tsx` 集群 → 命名空间 → Pod 路径 | 待补 Spec |
| 16 | `Pagination` | 导航翻页 | 原生 `<nav>` + `Button` | `missing-P0` | 从 `data-table.tsx` 中抽离为独立原语，支持页码跳转、总条数 `tabular-nums`、简洁移动端模式 | `DataTable` 列表分页、`platform/logs.tsx` 审计日志翻页、`access/records.tsx` | 待补 Spec |
| 17 | `Dialog` | 浮层模态 | `@base-ui/react/dialog` | `exists-refactor` | `dialog.tsx`：拆分 `useConfirm` 至独立 `AlertDialog`、补移动端底部抽屉自适应与关闭按钮 44px 触控热区 | `ui/Modal.tsx`、`access/templates.tsx` 编辑表单、`platform/twofactor.tsx` 2FA 向导 | [dialog.md](./dialog.md) |
| 18 | `AlertDialog` | 浮层模态 | `@base-ui/react/alert-dialog` | `missing-P0` | 独立危险操作确认原语（禁用点击遮罩误关、焦点默认落安全取消项、高危操作强制输入名称） | `ui/Modal.tsx` `useConfirm`、删除集群/密钥/撤销 Token/停用 2FA | [dialog.md](./dialog.md) |
| 19 | `Drawer` | 浮层模态 | `@base-ui/react/drawer` | `exists-keep` | `drawer.tsx`：收紧 L4 玻璃边线、接入 `260ms` 入场上限、补底部安全区 `env(safe-area-inset-bottom)` | `ui/Modal.tsx` `Drawer`、`access/machines.tsx` 详情抽屉、`vault/editor.tsx` | 待补 Spec |
| 20 | `Popover` | 浮层瞬态 | `@base-ui/react/popover` | `shipped-v4` | `popover.tsx`：接入 `placement.md` 全套锚定理论，内置 `collisionPadding={12}`、`flip/shift`、`PopoverArrow`、`PopoverHeader/Title/Description/Footer` 与 `[data-popup-open]` | 顶栏外观设置面板、筛选条件弹窗、卡片内说明气泡 | [overlay-panel.md](./overlay-panel.md) |
| 21 | `Menu` | 浮层瞬态 | `@base-ui/react/menu` | `shipped-v4` | `menu.tsx`：`collisionPadding={12}`、`flip/shift`、多级子菜单安全三角锥、`[data-popup-open]` 触发高亮与 `Kbd` 快捷键右对齐 | `ui/bits.tsx` `Menu`（“…” 更多操作）、行级操作菜单 | [overlay-panel.md](./overlay-panel.md) |
| 22 | `ContextMenu` | 浮层瞬态 | `@base-ui/react/context-menu` | `missing-P1` | 右键上下文菜单，0ms 瞬开（高频动作过滤），严格跟随指针锚点防视口溢出 | `access/terminal.tsx` 终端右键、`vault/items.tsx` 条目快捷操作、`Tree` 节点右键 | [overlay-panel.md](./overlay-panel.md) |
| 23 | `Tooltip` | 浮层瞬态 | `@base-ui/react/tooltip` | `shipped-v4` | `tooltip.tsx`：`TooltipProvider` 暖机 0ms 瞬切、`collisionPadding={12}`、`TooltipArrow` 1px 方向箭头与 `[data-popup-open]` | `shell.tsx` 折叠侧栏图标提示、数据表截断单元格、快捷键提示 | [overlay-panel.md](./overlay-panel.md) |
| 24 | `Toast` | 系统反馈 | `@base-ui/react/toast` | `exists-keep` | `toast.tsx`：保持 L3 Regular 玻璃材质（`.ol-glass-regular`）、队列堆叠上限 `<= 4`（默认 3–4 条）、错误态常驻不自动消失、支持撤销按钮 | `ui/Toasts.tsx` 全站操作回执、复制成功、批量操作撤销 | 待补 Spec |
| 25 | `Alert` | 系统反馈 | 原生 `role="status"` / `role="alert"` | `missing-P0` | 新增行内提示条 / Callout / 顶部阻断 Banner（4 语义色阶、图标降权、可选关闭/修复 CTA） | `shell.tsx` SSH 暂停告警条、`platform/twofactor.tsx` 邮箱未配置告警、表单顶栏错误 | 待补 Spec |
| 26 | `Card` | 结构容器 | 原生语义容器 | `shipped-v5` | `card.tsx`：v5 升级无边框 5 层顶光纯碳/纯瓷倒角面（`variant="bezel\|surface\|stage\|inspector"`），严格不透明（`backdrop-filter: none`、零菲涅尔伪元素） | `platform/signin.tsx`、`platform/account.tsx`、`monitoring/overview.tsx` | 待补 Spec |
| 27 | `Slider` (`ScrubSlider`) | 表单调节 | 严格 CSP 原生 WAI-ARIA `role="slider"` + SVG 几何 | `shipped-v5` | `slider.tsx`：v5 新增 `32px` 无边框填充硬件滑动条（`variant="scrub\|track"`、`tone="monochrome\|accent"`）、SVG `<rect>` 零内联填充、微刻度、2px 抓手、`tabular-nums` 读数与指针捕获 | Studio 参数检视器（`Speed`/`Scale`/`Stiffness`/`Damping`/`Bounce`/`Duration`）、精密连续数值调节 | [slider.md](./slider.md) |

> [!NOTE]
> 以下轻量化 Tier 1 基础辅助原语归属 Tier 1 扩展子集（共补齐 4 项轻量基础原子，合计 Tier 1 覆盖完整表单/布局基元）：`Separator`（`@base-ui/react/separator`，`missing-P0`）、`Accordion` / `Collapsible`（`@base-ui/react/accordion` + `collapsible`，`missing-P1`，用于 `shell.tsx` 可折叠侧栏组与 `monitors.tsx` 分组折叠）、`ScrollArea`（`@base-ui/react/scroll-area`，`missing-P1`，用于细滚动条与渐隐边缘）、`Badge` / `StatusPill`（`exists-keep`，`badge.tsx` + `status-pill.tsx`，统一标签移除按钮以覆盖 `beacon` `Tag`）、`Avatar`（`@base-ui/react/avatar`，`missing-P1`，用于 `shell.tsx` 账户头像与 `platform/people.tsx`）、`Skeleton`（`missing-P0`，用于 `ui/bits.tsx` `SkeletonRows` 与表格/卡片流式占位）、`Progress` / `Spinner`（`@base-ui/react/progress` + `meter`，`missing-P1`，用于上传/导入/配额进度条）、`Kbd`（`missing-P0`，从 `openlinkos.css` `.ol-kbd` 升级为正式组件）。上述 8 项与主表 26 项共同构成生产原语全集；为保持三层 52 项总账清晰，下表将它们与复合数据件按业务层次清晰落位。

---

## Tier 2：复合数据、工作台、开发者套件（14 项）

面向高密度 B2B 工作台、运维控制台、代码与密钥管理场景的复合组件；全部采用 L1/L2 不透明内容底面（仅 `CommandPalette` 属于 L4 悬浮玻璃 Chrome）。

| # | 组件名 | 领域 | 依赖底座 | 当前状态 | 现有文件 / 处置 | `beacon/frontend` 真实需求映射 | 专属 Spec |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 27 | `AppShell` | 页面骨架 | 响应式 CSS Grid + `@container` + Popover API | `missing-P0` | 将 `apps/showcase` 硬编码壳层与 `beacon/frontend/src/shell.tsx` 抽象为标准 4 区域骨架（Sidebar / Topbar / Main / Inspector） | `shell.tsx` 全站主框架（侧栏分组、移动端抽屉、顶栏、页脚、全局 `/` 聚焦搜索） | 待补 Spec |
| 28 | `PageHeader` | 页面骨架 | 语义 `<header>` + `Button` + `Menu` | `missing-P0` | 标准化页面标题、状态徽章、一行副标题、次级 “…” 菜单、右侧唯一主操作外锚布局 | `ui/bits.tsx` `PageHeader`（几乎 100% `beacon` 页面使用） | 待补 Spec |
| 29 | `DataTable` | 数据展示 | 语义 `<table>` + `Checkbox` + `Pagination` + `InputGroup` | `exists-refactor` | `data-table.tsx`：移除外层玻璃 `.ol-surface-card` 模糊、补全粘性表头发丝线、替换原生 Checkbox 为组件、补 `EmptyState` / `Skeleton` 槽位 | `ui/DataTable.tsx`（`monitors`, `machines`, `databases`, `rules`, `logs`, `vault/items`, `people`） | [data-table.md](./data-table.md) |
| 30 | `CommandPalette` | 悬浮指令 | `@base-ui/react/dialog` + `OverlayPanel` | `exists-refactor` | `command-palette.tsx`：快捷键 `⌘K` 唤起改为 **0ms 瞬开**（高频过滤）、补输入拼音 IME 保护与高亮匹配 | `ui/CommandPalette.tsx` + `shell.tsx` 全局跳转与异步资源搜索 | [overlay-panel.md](./overlay-panel.md) |
| 31 | `StatCard` | 指标展示 | `Card` + `tabular-nums` | `exists-refactor` | `stat-card.tsx`：回归 L2 不透明卡片、强制 `tabular-nums`、增加可选微型趋势折线（Sparkline）槽位 | `ui/bits.tsx` `StatCard`（`monitoring/overview.tsx`, `monitors.tsx` 可用率/延迟指标） | 待补 Spec |
| 32 | `HeartbeatBar` | 运维遥测 | 语义状态列表 + `Tooltip` 暖机 | `exists-keep` | `heartbeat-bar.tsx`：补键盘左右键焦点巡检、高对比度色盲纹路冗余、接入 Tooltip 暖机 0ms 切换 | `ui/HeartbeatBar.tsx`（`monitors.tsx` 30 格心跳状态条） | 待补 Spec |
| 33 | `Tree` | 层级导航 | WAI-ARIA `tree` / `treeitem` | `exists-keep` | `tree.tsx`：保留 `[data-ol-tree-depth]` Strict CSP 缩进方案，补全搜索过滤高亮与 RTL 方向键反转 | `ui/Tree.tsx`（`access/cluster.tsx` K8s 资源分类树、`vault/collections.tsx` 目录树） | 待补 Spec |
| 34 | `ChartBridge` | 数据图表 | OKLCH + Machado CVD 8 色系 | `exists-keep` | `chart-bridge.tsx`：保持 8 序列色盲安全距离 $\Delta E \ge 8$，补图表工具提示 `tabular-nums` 与暗房底板对比度校验 | `ui/Chart.tsx` / `chart-uplot.tsx`（`monitors.tsx` 多地域响应延迟曲线） | 待补 Spec |
| 35 | `DescriptionList` | 详情视图 | 语义 `<dl><dt><dd>` + `Mono` 复制 | `missing-P0` | 新增键值对详情列表，支持单列/双列 `@container` 自适应、等宽值原地一键复制 | `access/machines.tsx` 节点属性、`platform/account.tsx` 账户信息、`vault/items.tsx` 密钥详情 | 待补 Spec |
| 36 | `CodeBlock` | 开发者展示 | 语法高亮 + 原地复制微反馈 + 行号 `tabular-nums` | `missing-P0` | 新增代码块、行内可复制命令条（覆盖 `beacon` `Mono`）与恢复码网格 | `ui/bits.tsx` `Mono`、`platform/twofactor.tsx` 恢复码、`access/connect.tsx` SSH/kubectl 命令 | 待补 Spec |
| 37 | `EmptyState` | 状态模板 | 语义引导容器 + 降权图标 + 唯一主操作 | `missing-P0` | 标准化零数据、无搜索结果、无权限三种空态模板，文案遵循 [微文案规范](../behavior/copy.md) | `ui/bits.tsx` `EmptyState`、`shell.tsx` `NotFound` / `NotYours`、全站空列表 | 待补 Spec |
| 38 | `DateRangePicker` | 表单选择 | `@base-ui/react/popover` + 日历网格 | `missing-P1` | 新增日期与时间范围选择器（预设快捷窗 `1h / 24h / 7d / 30d` + 精确起止输入） | `access/rules.tsx` 生效时间窗、`monitoring/silences.tsx` 静默时段、`monitoring/maintenance.tsx` | 待补 Spec |
| 39 | `Skeleton` | 加载占位 | 纯 CSS 合成层脉冲 + 匹配目标骨架几何 | `missing-P0` | 新增文本、头像、表格行、卡片骨架屏原语，`prefers-reduced-motion` 下退化为静态微灰块 | `ui/bits.tsx` `SkeletonRows`、`DataTable` 加载态、`monitors.tsx` 列表加载 | 待补 Spec |
| 40 | `FeedbackPrimitives` (`Badge` / `StatusPill` / `Kbd` / `Avatar` / `Separator` / `Progress` / `Accordion` / `ScrollArea`) | 基础辅助套件 | `@base-ui/react` 对应原语 + `openlinkos.css` | `exists-refactor` | 补齐缺失的 `Kbd`、`Avatar`、`Separator`、`Progress`、`Accordion`、`ScrollArea` 独立导出，保留并精简 `Badge`、`StatusPill` | `ui/bits.tsx` `Tag`、`shell.tsx` 头像与快捷键徽章、可折叠分组与进度条 | 待补 Spec |

> [!TIP]
> 第 40 项在 Registry 分发清单 `dist/r/registry.json` 中拆分为独立可按需安装的原子包（`badge`、`status-pill`、`kbd`、`avatar`、`separator`、`progress`、`accordion`、`scroll-area`）；叠加 v4 交付的 4 项真物理光学引擎（`liquid-gooey`、`metal-ring`、`voice-wave`、`image-reveal`）、v5 新增的 2 项精密控制件（`slider`、`spring-curve`）及基础设施包，OpenLinkOS v5 `dist/r/registry.json` 共计分发 **62 项独立可安装 Registry 包**（闭合 DAG 零悬空依赖）。

---

## Tier 3：开源 AI-Native 单色真物理光学与动效工作室套件（14 项 · 超越 `libraries.dev` × `DialKit`）

严格遵循“纯碳/纯瓷无色偏 · 98% 单色银白工艺 · 2% 外科强调”原则：所有高分屏物理光学特效与弹簧曲线器均默认呈现克制单色银白/钛银/黑曜石墨质感，安放于无网格零水印的锁高光学展柜（`OpticalChamber`：`#101010`/`#171717` 纯碳暗室或 `#f0f0f0`/`#efefef` 纯瓷舞台）或 Studio 检视器中，绝不洒满常规工作台背景。全部 100% MIT 开源、零外部 WebGL/Three.js 重依赖、零付费墙、双极性适配、严格 Strict CSP 与 `prefers-reduced-motion` 静态降级。

| # | 组件名 | 对标 2026 标杆项 | 能力定位（单职责） | 当前状态 | 现有文件 / v5 工艺亮点 | 专属 Spec |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 41 | `ThinkingOrb` | `libraries.dev` `Thinking orbs`（部分态付费） | 9 态 AI 代理纯白/石墨 3D 斐波那契粒子物理光学球 | `shipped-v5` | `thinking-orb.tsx`：v5 升级默认 `tone="monochrome"` 锐利纯白/银灰（暗）与石墨（浅）点阵球体，零霓虹蓝光晕，支持 `cursorGravity`、`tone="accent"` 可选与离屏休眠 | [thinking-orb.md](./thinking-orb.md) |
| 42 | `BorderBeam` | `libraries.dev` `Border beam`（Pro 锁） | 活跃 AI 容器 1px 珠光银彗尾流光边框 | `shipped-v5` | `border-beam.tsx`：v5 收敛默认 `thickness="1"`、`tone="pearl"` 极细光学珠光彗尾，保留 `rotate\|pulse` × `glow\|dither\|mono` 纯 GPU 合成层动画 | [border-beam.md](./border-beam.md) |
| 43 | `OverlayPanel` | 浮层控制面板 / Spotlight | L4 纯碳/纯瓷无边硬件浮层与浮动底部 Dock 壳层 | `shipped-v5` | 接入 `.ol-floating-surface` / `.ol-dock-floating` 5 层顶光硬件影、`placement.md` 锚定理论、0ms–120ms 瞬开、碰撞 `flip/shift`、`PopoverArrow` 与 `PopoverFooter` | [overlay-panel.md](./overlay-panel.md) |
| 44 | `LiquidGooey` | `libraries.dev` `Liquid dots` | SVG `feGaussianBlur` + `feColorMatrix` 黑曜银单色元球融合指示器 | `shipped-v5` | `liquid-gooey.tsx`：v5 默认 `tone="monochrome"` 实底黑曜银雕塑元球（暗/浅双极高保真穿透 `feColorMatrix` 阈值），`useId()` 隔离 100% Strict CSP | [liquid-gooey.md](./liquid-gooey.md) |
| 45 | `MetalRing` | `libraries.dev` `Metal` | HiDPI Canvas 2D 发丝级各向异性拉丝钛银金属高光环 | `shipped-v5` | `metal-ring.tsx`：v5 精细收敛 `1.5px–3.25px` 发丝级各向异性钛银拉丝环、深核与暖白针尖高光，支持指针方位角反射追踪 | [metal-ring.md](./metal-ring.md) |
| 46 | `VoiceWave` | `libraries.dev` `Voice` / `Voice ring` | HiDPI Canvas 2D / Web Audio 无彩银白多阶谐波语音波形与径向声环 | `shipped-v5` | `voice-wave.tsx`：v5 默认 `tone="monochrome"` 无彩银白双形态声波（`edge` / `ring`），支持真实 `AnalyserNode` 音频流与确定性包络回退 | [voice-wave.md](./voice-wave.md) |
| 47 | `ImageReveal` | `libraries.dev` `Pixelated image` | HiDPI Canvas 2D 银盐单色多分辨率像素矩阵显影容器 | `shipped-v5` | `image-reveal.tsx`：v5 默认 `tone="monochrome"` 建筑级单色像素矩阵微光显影至银盐几何雕塑，固定舞台防跳动 | [image-reveal.md](./image-reveal.md) |
| 48 | `OpticalChamber` | Double-Bezel Stage | 双层同心无边纯碳/纯瓷光学展柜舞台（`auto` / `darkroom` / `well` / `stage` / `ceramic` / `pearl` / `porcelain`） | `shipped-v5` | `optical-chamber.tsx`：v5 默认 `grid={false}` 零网格、零角落技术水印、锁高 `sm=240px / md=340px / lg=420px` 与 `24px / 14px` 5 层顶光硬件双倒角 | [surface.md](../visual/surface.md) |
| 49 | `SpringCurve` | `DialKit` Spring Curve | 严格 CSP 阻尼谐振弹簧阶跃响应 SVG 轨迹绘制器 | `shipped-v5` | `spring-curve.tsx`：v5 新增解析二阶弹簧 SVG 曲线器（`mode="physics\|time"`、`evaluateSpring`、`springDurationBounceToPhysics`、`interactive` 峰值拖拽、`showMetrics`） | [spring-curve.md](./spring-curve.md) |
| 50 | `LiquidGlassLens` | 液态折射透镜 | 展厅与媒体检视场景的物理级折射放大镜片 | `exists-keep` | `liquid-glass-lens.tsx`：单一源码源，限定展示层使用 | 待补 Spec |
| 51 | `KineticSlider` | `Liquid slider` | 带刻度阻尼、拖拽惯性缩放、零重排 GPU 填充条的展示型参数滑块 | `exists-keep` | `kinetic-slider.tsx`：基于 WAI-ARIA `role="slider"` 无障碍模型与双极性 Token | 待补 Spec |
| 52 | `MagneticDock` | `Magnetic` | 底部磁吸缩放快捷停靠栏（仅用于桌面浮层导航或展厅） | `exists-keep` | `magnetic-dock.tsx`：严格维持 Axiom 8 静态玻璃底层与缩放前景分离，触控端退化为平铺 44px 工具条 | 待补 Spec |
| 53 | `OpticalTelemetryCard` | 精密交互折线卡片 | 带 CTM 锁定 GPU 十字准星与光晕探针的高刷新率遥测图表卡片 | `exists-keep` | `optical-telemetry-card.tsx`：外框为 L2 哑光卡片，光晕探针锁在绘图暗室内 | 待补 Spec |
| 54 | `OpticalDustCanvas` | 光学微尘画布 | 仅限独立暗室画廊展柜或品牌 Hero 局部舞台的低频环境微尘背景 | `exists-keep` | `optical-dust-canvas.tsx`：**严禁铺满工作台全屏**；强制限制在显式 `.ol-optical-chamber` 内并受 `IntersectionObserver` + `rAF` 休眠约束 | 待补 Spec |

---

## 退役、合并与清理清单

| 现有文件 / 项 | 处置结论 | 替代归宿 |
| :--- | :--- | :--- |
| `packages/registry/src/components/ui/sliding-glass-tabs.tsx` | **废弃并合入**（`merge-dedupe`） | 迁移至 [`SegmentedControl`](./segmented-control.md)，消除 `left/top/width` 重排与 `role="tablist"` 语义误用 |
| `packages/registry/src/components/ui/micro-switch-chip.tsx` | **并入 `Switch` / `Toggle`**（`merge-dedupe`） | 作为 `Switch` 的紧凑胶囊变体或 `Toggle` 原语，避免状态样式三套分裂 |
| `packages/registry/src/components/ui/liquid-jewel-orb.tsx` | **重构演化**（`exists-refactor`） | 保留 6 宝石配色槽用于主题选择器微缩珠，主干演化为 9 态 [`ThinkingOrb`](./thinking-orb.md) |
| `apps/showcase/src/benchmark/*.tsx`（6 个组件） | **删除重复源码**（`merge-dedupe`） | 全部改为直接导入 `@openlinkos/tact-registry` 组件，杜绝双份漂移 |
| `packages/registry/src/components/ui/dialog.tsx` 内置 `useConfirm` | **拆分独立**（`merge-dedupe`） | 拆为独立 `AlertDialog`（基于 `@base-ui/react/alert-dialog`），与普通 `Dialog` 彻底解耦 |

## 分期落地路线

1. **v3 基座里程碑（微观标杆与 56 项生产原语）**：完成 `Tabs`、`SegmentedControl`、`NavTabs`、`Button`、`Input` / `InputGroup`、`Card`（去玻璃）、`Dialog` / `AlertDialog`、`OverlayPanel`、`DataTable` 与 18 项 `beacon/frontend` P0 生产原语，清零 `openlinkos.css` 硬编码色值。
2. **v4 理论与物理引擎大重构（60 项 Registry 资产）**：
   - 确立 [`placement.md`](../behavior/placement.md) 浮层空间定位理论与 [`stability.md`](../behavior/stability.md) 垂直空间高度稳定定律，全面升级 `Popover`（`PopoverArrow` / `PopoverFooter` / `collisionPadding`）、`Tooltip`（`TooltipArrow`）、`Menu`、`Select`、`Combobox`（多选 Chip / 分组）、`Tabs`（`stabilizeHeight` Grid `1 / 1` 零跳动）、`FormField`（`reserveMessageSpace`）；
   - 将 `ThinkingOrb`、`BorderBeam` 升级为真 HiDPI Canvas 2D 物理引擎与双层彗尾流光，新增 `LiquidGooey`、`MetalRing`、`VoiceWave`、`ImageReveal` 四大开源物理引擎并升级 `OpticalChamber` 固定高度 + 浅色石墨/霜珠双极展柜；
   - 将 `apps/showcase` 重构为 Split Studio 左右分栏零垂直跳动交互画廊，全链路门禁锁定 `|ΔY| <= 1px`。
3. **v5 纯碳硬件质感与 `libraries.dev` × `DialKit` Studio 全面重塑（62 项 Registry 资产、47 份原子 HIG、294 枚 DTCG 令牌）**：
   - 彻底清零冷蓝灰偏色，确立 100% 零色偏纯碳暗底（`#101010`–`#2a2a2a`）与纯瓷浅底（`#ebebeb`–`#ffffff`）及 5 层顶光无边框硬件倒角（`--ol-shadow-bezel-outer` / `-inner` / `-pill` / `-inspector` / `-floating`）与外科钴蓝（`#006bfc`）2% 克制强调律；
   - 新增 [`Slider` / `ScrubSlider`](./slider.md)（32px 严格 CSP SVG 硬件填充滑动条）与 [`SpringCurve`](./spring-curve.md)（`DialKit` 级解析阻尼谐振 SVG 曲线绘制器），全量 6 款真物理引擎升级单色银白/钛银/黑曜石墨默认工艺；
   - 展厅升级为无底边透明 `68px` 顶栏、浮动底部触感微声效 Dock（可选 Web Audio 12ms 阻尼点击，默认关闭）与全 62 项零跳动无边框 Studio。
