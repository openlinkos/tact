# 路由级横向导航栏（NavTabs）

## 唯一职责

提供绑定真实 URL 路由的水平页面级导航条，通过原生超链接语义（`<nav>` + `<a href>` + `aria-current="page"`）在不同页面路由之间跳转，并在视口缩窄时以 Priority+ 折叠菜单优雅收纳溢出导航项。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 应用二级路由或对象子页面导航（如 GitHub *Code / Issues / Pull Requests*，Beacon 设置下的 *General / Email / Alerting / Security*） | **应当使用 `NavTabs`** | 每一项对应可分享、可回退、可右键新标签页打开的独立 URL |
| 同一 URL 页面内的并列内容面板切换（不改变主页面路由） | **严禁使用 `NavTabs`** | 应使用 [`Tabs`](./tabs.md)（`role="tablist"` + `tabpanel`） |
| 同一列表或图表的即时模式/时间窗筛选切换（2–5 项） | **严禁使用 `NavTabs`** | 应使用 [`SegmentedControl`](./segmented-control.md)（`role="radiogroup"`） |
| 包含 10+ 项分组、多层嵌套目录的主应用全局导航 | **严禁使用 `NavTabs`** | 应使用 `AppShell` 左侧可折叠侧栏或 `Tree` |
| 表单内部动作按钮条或批量操作工具条 | **严禁使用 `NavTabs`** | 应使用 `Button` 组合或 `Toolbar` |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[宿主模式](../context/hosting.md)、[输入模态](../context/modality.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)

## 结构解剖

```text
NavTabs.Root (<nav aria-label="Section navigation">, 底部 1px inset hairline)
├── NavTabs.List (<ul>, flex-nowrap, 单行水平排列)
│   ├── NavTabs.Item[0..m] (<li>)
│   │   └── <a href="..." aria-current="page" | undefined> (可接入框架 Router Link via render prop)
│   │       ├── [Leading Icon] (16px, stroke 1.5px, 降权对比度)
│   │       ├── [Label] (固定 font-weight: 500, whitespace-nowrap)
│   │       └── [Count Badge] (可选, 11-12px, tabular-nums, 中性弱底)
│   └── [Active Underline Bar] (2px 底部静态/视图过渡指示条，直接压在 1px 底线上)
└── NavTabs.OverflowMenu (仅在存在溢出项时挂载，位于最末端)
    ├── Trigger (<button aria-haspopup="menu" aria-expanded>, "更多 ▾" / "More ▾")
    └── MenuPopup (@base-ui/react/menu, L3/L4 液态玻璃浮层，承载收纳的 <a href> 链接项)
```

- **原生路由兼容**：支持 `@base-ui/react` 风格的 `render` prop（或 `asChild`），允许无缝注入自定义客户端路由器链接（如 `beacon/frontend` 的 `<Link href>`、React Router、TanStack Router），但最终 DOM **必须输出真实 `<a href>`**。

## 微观工艺细则

### 一、铁律级链接语义与浏览器原生能力

1. **严禁对 `<a href>` 强加 `role="tab"`**：给链接贴上 `role="tab"` 会导致屏幕阅读器将其从“页面链接列表”中抹除，同时破坏用户习惯的 `Tab` 键线性遍历；浏览器对路由导航的标准契约必须是 `<nav aria-label="...">` → `<ul>` → `<li>` → `<a href="..." aria-current="page">`。
2. **保留全部浏览器原生链接行为**：绝不拦截中键点击、`Cmd/Ctrl + Click` 新标签页打开、`Shift + Click` 新窗口打开、右键“复制链接地址”或悬停左下角 URL 状态栏预览。
3. **标准 `Tab` 键盘顺序（禁止 Roving Tabindex）**：与 `Tabs` 不同，路由级导航链接**必须保留全部可见链接在原生 `Tab` 序列中**（`tabindex` 保持默认可聚焦），按 `Enter` 激活跳转；不得拦截 `ArrowLeft`/`ArrowRight` 劫持页面水平滚动或改变用户对链接组的心理预期。
4. **精确 `aria-current="page"` 标记**：仅当前匹配路由的唯一链接携带 `aria-current="page"`；其余链接省略该属性（不得写 `aria-current="false"` 制造冗余属性噪音）。

### 二、Priority+ “更多 ▾”溢出折叠引擎（桌面端黄金模式）

5. **严禁在同一条导航栏混用“横向滚动 + 更多菜单”**：
   - 桌面工作台与宽屏顶栏/二级栏**唯一推荐策略为 Priority+ 折叠菜单**（对标 GitHub Primer `UnderlineNav`），避免鼠标滚轮水平滚动难用或隐藏重要入口。
   - 仅当明确处于移动端紧凑全宽分类条且产品配置 `overflowMode="scroll"` 时，方可切换为单行横向滚动 + CSS Scroll-Driven 渐隐遮罩（与 [`Tabs`](./tabs.md) 同标准）；两者互斥，绝不并存。
6. **零闪烁双轨测量算法**：使用 `ResizeObserver` 监测 `<nav>` 可用宽度与每一项的自然宽度（包含固定预留给“更多 ▾”触发器的安全宽度槽位），将放不下的末尾项按序收进 `More` 下拉菜单；同时订阅 `document.fonts.ready` 防字体回流误判溢出阈值。
7. **当前激活项自动晋升规则（Active-Item Promotion）**：
   - **当用户当前所在路由对应的导航项因窗口变窄被收进 `More` 菜单时，系统必须二选一明确显露位置**：
     - **默认首选（晋升）**：自动将当前激活项晋升替换到可见列表的最后一个可见槽位，而被顶替的普通项退入 `More` 菜单顶部，确保用户始终一眼看清当前所在页面；
     - **次选（触发器激活指示）**：若固定顺序不可重排，必须令 `More` 触发器显示当前激活项标题或点亮底部 `2px` 激活指示线，并在展开菜单中将激活链接置顶高亮（`aria-current="page"`）。
8. **渐进增强防 SSR 布局跳变**：SSR 首屏渲染默认输出全量可见链接并设 `overflow: hidden` 单行锁定高度，水合后首个 `useLayoutEffect` 完成溢出裁剪，杜绝首屏出现两行折行再塌缩的 CLS 跳动。
9. **下拉菜单玻璃材质与轻取消**：`More` 折叠菜单本身属于瞬态浮层 Chrome，挂载于 `@base-ui/react/menu` 之上并采用 L3/L4 液态玻璃（见 [`OverlayPanel`](./overlay-panel.md)）；菜单内各项依然渲染为原生 `<a href>`，支持 `ArrowDown` / `ArrowUp` 切换、`Enter` 跳转、`Escape` 关闭并恢复焦点至 `More` 触发器。

### 三、视觉层次、光学微调与零抖动工艺

10. **绝对禁止折行**：`NavTabs.List` 强制 `flex-wrap: nowrap`，所有导航项 `white-space: nowrap`。
11. **激活态零字重抖动**：与 `Tabs` 同理，激活项**全程锁定 `font-weight: 500`**，通过墨水对比度（`--ol-color-fg-muted` → `--ol-color-fg`）+ 底部 `2px` 激活指示线区分当前路由，严禁激活态改 `font-weight: 600` 引发导航条整体右移或误触发 Priority+ 临界点抖动。
12. **图标、标签、计数徽章光学对齐**：
    - 图标 `16px`（`1.5px` 线宽）与 `14px` 文字间距 `6px–8px`，静息态使用 `--ol-color-icon-subtle` 降权；激活态图标提升至 `--ol-color-fg`（严禁整排图标涂成亮蓝抢焦）。
    - 计数徽章（如未解决告警数、PR 数量）位于标签右侧 `6px`，字号 `11px–12px`，**强制 `font-variant-numeric: tabular-nums`**，默认使用中性弱填充 `--ol-color-fill-subtle`，数字变化不牵连导航项宽跳动，也不频繁触发 Priority+ 重排。
13. **悬停胶囊与底线呼吸间隙**：`@media (hover: hover)` 下悬停链接时，文字周围出现圆角 `6px` 柔和底胶囊（`--ol-color-fill-subtle`），底边与底部 `2px` 激活下划线之间保持 **`4px–6px` 纵向呼吸间隙**，不粘连、不顶撞底线。
14. **底线 Hairline 重叠架构**：整栏 `1px` 底线采用 `box-shadow: inset 0 -1px 0 var(--ol-color-border)`；激活项 `2px` 下划线以 `inset-block-end: 0` 直接覆盖压在 `1px` 底线上（高度无增减、无 `3px` 脏边）。
15. **跨路由平滑过渡（渐进增强）**：常规路由切换时激活线即时落位（`0ms` 高频路由切换优先响应速度，避免切换页面后看滑块慢悠悠飘过来）；在支持 Same-Document View Transitions 的 SPA 环境下，允许以短促 `120ms–160ms ease-out` 共享 `view-transition-name` 过渡指示线，并受 `prefers-reduced-motion` 自动关闭。
16. **色彩预算克制**：顶栏与二级路由导航条的激活下划线默认采用高对比中性墨色 `--ol-color-fg` 或收敛的 `--ol-color-accent-solid`（仅 2px 细线，无背景蓝块、无外发光），在 9px 模糊法检验下让位于页面主标题与唯一 Primary CTA。

### 四、热区、焦点、RTL 与 Strict CSP

17. **零死区热区与触控 44px**：每个 `<a href>` 链接撑满导航栏全高（桌面端 `40px–44px`，紧凑子栏 `36px`，在 `@media (pointer: coarse)` 下强制 `min-block-size: 44px`），相邻链接间不留无法点击的空洞缝隙。
18. **焦点环完整防裁切**：链接 `:focus-visible` 采用 `2px solid var(--ol-color-focus-ring)` 搭配 `outline-offset: -2px`（或容器预留 `4px` 上下安全区），即便开启 `overflow: hidden` 单行保护也不会削掉焦点框上下边。
19. **RTL 完整镜像**：使用 `padding-inline`、`margin-inline-start`、`inset-block-end` 等全逻辑属性；`dir="rtl"` 下导航从右向左排布，`More` 按钮自动锚定在最左侧末端，下拉菜单向右对齐内扩防溢出视口。
20. **Strict CSP 零内联样式**：Priority+ 隐藏溢出项采用 `hidden` / `data-ol-overflow="hidden"`（由外部 CSS 规则控制 `display: none` 或移出可见列表仅在菜单渲染），**禁止**写 `style={{ display: 'none' }}` 或 `style={{ visibility: 'hidden' }}`；测量宽度用离屏克隆或 `offsetWidth` 读取，零运行时 `<style>` 标签。
21. **中英双语排版兼容**：`:lang(zh)` 下禁用负字距（`letter-spacing: 0`），避免中文 2–4 字短标签被压扁；英文导航采用首字母大写短词（1–2 词，见 [微文案规范](../behavior/copy.md)），降低窄屏触发 `More` 折叠的概率。
22. **高对比度与强制色适配**：`@media (forced-colors: active)` 下为 `[aria-current="page"]` 应用 `Highlight` 实底 + `HighlightText` 文字 + `2px` 轮廓；`@media (prefers-contrast: more)` 下加粗底线与边框至 `2px`。

## 状态矩阵

| 状态 | 链接文本 | 图标墨水 | 悬停底胶囊 | 底部 2px 下划线 | 焦点环 (`:focus-visible`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Rest` (非当前页) | `--ol-color-fg-muted` (`500`) | `--ol-color-icon-subtle` | 透明 | 无 | 无 |
| `Hover` (`hover: hover`) | `--ol-color-fg` | `--ol-color-fg-muted` | `--ol-color-fill-subtle` (`radius 6px`, 距底线 `4px`) | 无 | 无 |
| `Active` (按下) | `--ol-color-fg` | `--ol-color-fg` | `--ol-color-fill` | 无 | 无 |
| `Current Page` (`aria-current="page"`) | `--ol-color-fg` (`500`) | `--ol-color-fg` | 透明（悬停可叠加微底） | `2px` 压覆底线（`--ol-color-accent-solid` 或 `--ol-color-fg`） | 无 |
| `Focus-Visible` | 保持当前态 | 保持当前态 | 保持当前态 | 保持当前态 | `2px solid --ol-color-focus-ring` (`outline-offset: -2px`) |
| `Overflowed (in More)` | 菜单项文本 `--ol-color-fg` | `--ol-color-fg-muted` | 菜单行高亮 `--ol-color-fill-subtle` | 激活项前导勾选或竖条；`More` 按钮晋升或标激活 | 菜单内标准 `focus-visible` |
| `Disabled` (无权限路由) | 渲染为 `<span aria-disabled="true">` (`opacity: 0.45`)，不输出 `href` | `opacity: 0.45` | 无 | 无 | 不可聚焦 |

## 现有实现审计

审计当前 `packages/registry/src/components/ui/` 与 `apps/showcase`：

1. **原语完全缺失**：`@openlinkos/tact-registry` 目前仅有 `tabs.tsx` 与 `sliding-glass-tabs.tsx`，完全没有独立的路由级 `NavTabs` 组件。
2. **业务侧误用风险**：在 `apps/showcase` 顶栏与部分业务页面中，路由导航直接手写零散 `<a>` 链接，缺乏统一的底部发丝线、悬停呼吸胶囊、计数徽章 `tabular-nums` 对齐，更没有 Priority+ 溢出折叠保护（窄屏下直接挤压溢出或硬性隐藏）。
3. **演进动作**：在 Phase 1 交付独立包 `nav-tabs`（`packages/registry/src/components/ui/nav-tabs.tsx`），内置 Priority+ `ResizeObserver` 引擎、激活项自动晋升、Base UI `Menu` 折叠弹层及路由 `render` prop 适配。

## 自动化验收条件

1. **原生链接语义断言**：Playwright 断言根元素为 `<nav>`，每个可见项为 `<a href>`，当前项带 `aria-current="page"`，且整棵子树中 **零** `role="tablist"` / `role="tab"` 节点；`axe-core` 零违例。
2. **Priority+ 溢出与激活晋升断言**：将包含 7 个导航项的容器从 `1024px` 缩至 `420px` 时，断言可见项不折行（所有可见 `<a>` 的 `top` 坐标误差 `<= 1px`）、`More` 触发器出现；若当前激活项原为第 7 项，断言其已晋升为可见区末项或 `More` 触发器带激活状态标记。
3. **零字重抖动断言**：切换不同路由激活态时，断言所有未变更导航项的 `width` 变化严格为 `0px`，计数徽章更新数值（`9 → 10` 或 `19 → 20`）时字宽符合 `tabular-nums` 等宽特征。
4. **键盘与热区断言**：通过连续按 `Tab` 键可依次聚焦全部可见链接及 `More` 按钮；在 `pointer: coarse` 模拟环境下，每个可见链接及 `More` 触发器高度 `>= 44px`。
5. **Strict CSP 断言**：在 `STRICT_CSP` 下动态缩放容器触发 Priority+ 折叠与展开，断言 `securitypolicyviolation === 0`、零 `<style>` 标签、零元素 `[style]` 属性。
