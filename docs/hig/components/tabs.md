# 页内标签面板切换器（Tabs）

## 唯一职责

在同一页面上下文内通过水平下划线标签切换彼此互斥的关联内容面板（`role="tabpanel"`），在不触发路由跳转的前提下组织同层级信息视图。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 同一对象详情页的并列信息分区（如主机详情的 *概览 / 指标 / 日志 / 规则*） | **应当使用 `Tabs`** | 具备明确的内容面板归属关系，支持键盘方向键与面板无缝衔接 |
| 切换同一份数据的展示视图、密度或时间窗（如 *15m / 1h / 24h*，*列表 / 看板*） | **严禁使用 `Tabs`** | 无独立内容面板，必须使用 [`SegmentedControl`](./segmented-control.md)（`role="radiogroup"`） |
| 跳转到独立 URL 路由的顶栏或二级页面导航（如 *Code / Issues / Settings*） | **严禁使用 `Tabs`** | 破坏浏览器中键/Cmd+Click 新标签页打开与读屏链接列表，必须使用 [`NavTabs`](./nav-tabs.md)（`<nav><a href>`） |
| 移动端一级应用底部导航或深层多级树形导航 | **严禁使用 `Tabs`** | 应使用底部导航栏或侧栏 `Tree` / `AppShell` 导航 |
| 需要同时展开多个并列区块进行比较 | **严禁使用 `Tabs`** | 应使用 `Accordion` 或多栏网格 |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)

## 结构解剖

```text
Tabs.Root (无视觉包裹，维护 value / activationMode / orientation="horizontal")
├── Tabs.ScrollFrame (relative，承载零 JS 滚动驱动边缘渐隐遮罩 mask-image)
│   └── Tabs.List (role="tablist", aria-orientation="horizontal", 底部 1px inset hairline)
│       ├── Tabs.Trigger[0..n] (button[role="tab"], aria-selected, aria-controls, roving tabindex)
│       │   ├── [Leading Icon] (16px, stroke 1.5px, 降权对比度)
│       │   ├── [Label] (固定 font-weight: 500，零加粗抖动)
│       │   └── [Count Badge] (可选, 11-12px, tabular-nums, 中性弱底)
│       └── Tabs.Indicator (aria-hidden="true", renderBeforeHydration={false}, 2px 底部合成层滑块)
└── Tabs.Panels / TabsStableStack (可选稳定容器 .ol-tabs-stable-grid；启用 stabilizeHeight 时所有面板叠放 grid-area: 1 / 1)
    └── Tabs.Panel[0..n] (role="tabpanel", aria-labelledby, 非激活稳定态挂载 inert + aria-hidden="true" + visibility: hidden)
```

- **唯一表现形态**：OpenLinkOS v3 的 `Tabs` **只保留水平下划线（Underline）形态**。原 `variant="segmented"` 已剥离为独立原语 [`SegmentedControl`](./segmented-control.md)，防止无面板控件滥用 `role="tab"`。
- **材质边界**：`Tabs.List` 与 `Tabs.Panel` 始终位于不透明内容层（L1/L2），**禁止施加 `backdrop-filter`**（见 [材质分层](../visual/material.md)）。

## 微观工艺细则

### 一、语义与激活模型

1. **严格 WAI-ARIA 配对**：`Tabs.List` 设 `role="tablist"`；每个触发器必须是原生 `<button type="button" role="tab">`，绑定 `aria-selected="true|false"` 与 `aria-controls="<panel-id>"`；每个面板设 `role="tabpanel"` 与 `aria-labelledby="<tab-id>"`。
2. **Automatic vs Manual 激活判定**：
   - 当全部面板内容已在客户端内存就绪、切换耗时 `< 50ms` 且无副作用时，采用 `activationMode="automatic"`（`ArrowLeft` / `ArrowRight` / `Home` / `End` 移动焦点同时立即激活）。
   - **只要切换面板会发起网络请求、触发重型图表/表格重渲染、或修改 URL 查询参数，必须强制使用 `activationMode="manual"`**（方向键仅移动焦点，按 `Enter` 或 `Space` 才真正激活），杜绝连按三次右箭头发出三个废弃请求。
3. **Roving Tabindex 焦点流**：整个 `tablist` 仅占 1 个 `Tab` 键停靠位（当前激活 Tab `tabindex="0"`，其余 `-1`）。用户从激活 Tab 按一次 `Tab` 键必须直接进入当前可见 `tabpanel` 的首个可聚焦控件；若面板内无可聚焦控件，则 `tabpanel` 自身必须拥有 `tabindex="0"`。
4. **禁用项跳过与可达性**：禁用项设 `disabled`（或 `aria-disabled="true"`），默认键盘方向键跳过；严禁在禁用态响应 `pointerdown` 或触发滑块移动。

### 二、零布局抖动与排版光学

5. **零 Bold Layout Shift（首选方案）**：激活态**严禁切换 `font-weight`**，静息、悬停、激活全程锁定 `font-weight: 500`，仅通过墨水对比度（`--ol-color-fg-muted` → `--ol-color-fg`）与底部 `2px` 激活指示条建立清晰层级。中英文零宽度变化、零 DOM 冗余。
6. **如需字重强调的唯一合法降级**：若特定业务品牌定制确需激活加粗至 `600`，必须采用 CSS Grid `1 / 1` 隐形预占位节点（`visibility: hidden; height: 0; overflow: hidden; font-weight: 600; aria-hidden="true"`），或采用带空替代文本的 CSS Content L3 伪元素 `content: attr(data-content) / ""`，严禁裸改 `font-weight`。
7. **图标、文字、计数徽章光学节奏**：
   - 图标（`16px`、`1.5px` 线宽）与 `14px` 标签文字间距 `6px–8px`；图标在静息态使用 `--ol-color-icon-subtle` 降权，避免模糊法（Blur Test）下形成抢眼噪点（见 [光学补偿](../visual/optics.md)）。
   - 标签文字与计数徽章间距 `6px`；徽章字号 `11px–12px`，背景采用低存在感中性填充（`--ol-color-fill-subtle`），红点/警示色仅留给紧急未读告警。
   - **所有计数徽章强制启用 `font-variant-numeric: tabular-nums`**，防止数字由 `19` 变为 `20` 时引起横向宽度跳动并牵连滑块偏移。
8. **悬停胶囊与底线的呼吸间隙**：悬停态（仅包裹在 `@media (hover: hover)` 内）在标签文字周围呈现柔和圆角底色（`border-radius: var(--ol-radius-sm)` 即 `6px`），其底边与底部 `2px` 激活下划线之间保持 **`4px–6px` 纵向呼吸间隙**（通过内层 `.ol-tab-pill` 胶囊或垂直 `padding-block` 隔离），严禁悬停矩形块直接顶撞底线。
9. **底线 Hairline 重叠而非堆叠**：`Tabs.List` 全局 `1px` 底线通过 `box-shadow: inset 0 -1px 0 var(--ol-color-border)` 绘制，而 `2px` 激活指示条定位在 `inset-block-end: 0` 直接覆盖压在 `1px` 底线之上；不额外增加 `1px` 高度，也不出现 `3px` 脏缝或负 margin 错位。

### 三、滑块几何测量与纯合成层动效

10. **Strict CSP 零内联架构**：必须基于 `@base-ui/react/tabs`，且 `TabsIndicator` 强制锁定 `renderBeforeHydration={false}`（同时在 Props 类型层 `Omit` 掉该属性），确保零 `<style>` 注入、零 JSX `style={{}}`、零 `setAttribute('style')`。
11. **纯 GPU 合成层滑块动画**：滑块位置与宽度通过 CSSOM 自定义属性（`--active-tab-left`、`--active-tab-width`）写入，动画**仅允许驱动合成层 `transform: translate3d(var(--active-tab-left), 0, 0) scaleX(...)`（或固定单位宽基元的 `translate3d + scaleX`）与 `opacity`**；禁止对 `left`、`right`、`width` 执行 `transition` 触发布局重排（Reflow）。
12. **坐标归一化精度**：若在自定义测量路径中读取位置，`offsetLeft` / `offsetWidth` 不受祖先 `transform: scale()` 干扰且天然处于滚动坐标系但精度为整数像素；若改用 `getBoundingClientRect()` 获取亚像素精度，必须做 `(tabRect.left - listRect.left) + list.scrollLeft` 并除以祖先缩放因子归一化。
13. **首帧禁动画防飞入**：首次挂载或 SSR 水合完成当帧同步完成几何测量并保持 `data-animate="false"`（`transition: none`）；仅在下一帧 `requestAnimationFrame` 后切换 `data-animate="true"`，杜绝指示条从 `0px` 起点横飞入场的闪动。
14. **字体与兄弟宽度漂移防线**：
    - 订阅 `document.fonts.ready`，在 Geist / CJK 字体加载回流后重新触发一次无动画几何校准。
    - 使用 `ResizeObserver` 同时监听 `Tabs.List` 容器**以及全部兄弟 `role="tab"` 节点**——当左侧非激活 Tab 的计数徽章从 `9` 涨到 `100` 时，激活 Tab 自身宽度不变但 `offsetLeft` 右移，指示条必须同步重算不滞后。
15. **频率与可中断动效约束**：指示条切换使用可中断 CSS `transition`（时长 `160ms–200ms`，严格 `<= 200ms`，缓动 `ease-out` 或 `bounce: 0` 阻尼曲线），连续快点 Tab 1 → 3 → 2 时必须从当前帧位置无缝折返；在 `@media (prefers-reduced-motion: reduce)` 下时长折叠为 `0.01ms` 瞬间落位。
16. **杜绝双线重叠**：当启用滑动 `Tabs.Indicator` 时，`Tabs.Trigger` 自身**严禁**再写 `border-b-2 data-[active]:border-accent-solid` 静态下划线；仅在 `@media (forced-colors: active)` 高对比模式下隐藏装饰指示条并由激活项自身显示 `Highlight` 实底与边框。

### 四、溢出治理、焦点环护栏与多模态适配

17. **绝对禁止折行（Hard Anti-Pattern）**：`Tabs.List` 强制 `flex-wrap: nowrap`，所有标签强制 `white-space: nowrap`。横向标签折成两行会彻底破坏文件夹隐喻、斩断底线连续性并破坏一维方向键直觉。
18. **横向滚动与零 JS 边缘渐隐遮罩**：
    - 当标签总宽超出容器宽度时，`Tabs.List` 启用 `overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none;`。
    - 边缘渐隐遮罩**仅在对应侧确实存在溢出内容时显示**（滚到起点左侧遮罩为 `0px`，滚到终点右侧遮罩为 `0px`）。采用 Baseline 的 CSS Scroll-Driven Animations（`animation-timeline: scroll(self inline)` 驱动 `@property --ol-fade-start` / `--ol-fade-end` 合成 `mask-image: linear-gradient(to inline-end, ...)`），实现零 JS、零滚动监听器的 60/120fps 渐隐。
19. **滚动安全入视与防跳动**：键盘聚焦或程序选中溢出区域外的 Tab 时，调用 `tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior })`——**强制 `block: 'nearest'`** 防止触发整页垂直跳动；同时为每个 `Tabs.Trigger` 设置 `scroll-margin-inline: 32px`，防止被渐隐边缘遮罩吃掉半个字。
20. **可选左右滚动箭头**：如在极窄桌面分栏启用辅助左右箭头按钮，必须在 `@media (pointer: coarse)` 触控端自动隐藏，且标记 `tabindex="-1"` 与 `aria-hidden="true"`，防止污染键盘 Tab 键序。
21. **焦点环防裁切护栏**：按 CSS Overflow 规范，`overflow-x: auto` 会隐式把 `overflow-y` 计算为 `auto`，直接切掉外扩 `2px` 的 `:focus-visible` outline。必须在 `Tabs.List` 预留 `padding-block: 4px` 焦点安全区，或对 `Tabs.Trigger:focus-visible` 使用 `outline-offset: -2px` 内嵌焦点环，确保四边焦点轮廓完整可见。
22. **桌面紧凑与触控 44px 热区**：桌面精确指针下标签高度为 `32px–36px`（满足 WCAG 2.5.8 `>= 24px`），相邻标签间无点击死区；在 `@media (pointer: coarse)` 下自动扩增至 `min-block-size: 44px`（满足 WCAG 2.5.5 与 Apple HIG），同时隔离 `:hover` 样式防移动端点击后粘滞。
23. **完整 RTL 逻辑属性与键盘镜像**：全部内边距、边距、底线、遮罩方向采用 CSS 逻辑属性（`padding-inline`、`inset-block-end`、`inset-inline-start`、`scroll-margin-inline`）；在 `dir="rtl"` 下 `ArrowLeft` 向前、`ArrowRight` 向后，指示条坐标计算兼容 Chromium / WebKit 的负 `scrollLeft` 坐标系。
24. **高对比度与无障碍回退**：在 `@media (prefers-contrast: more)` 下加粗底线与焦点框至 `2px`；在 `@media (forced-colors: active)` 下采用 `Highlight` / `HighlightText` 系统色高亮激活标签，保证视觉辨识不依赖色彩微差。

### 五、垂直空间高度稳定（`stabilizeHeight` · 对齐 [`stability.md`](../behavior/stability.md)）

25. **Grid `1 / 1` 零垂直跳动协议（Tier B）**：
    - `Tabs` 根组件提供 **`stabilizeHeight?: boolean`**（以及显式容器 **`TabsPanels` / `TabsStableStack`**），用于卡片内认证切换（`Password` vs `Passkey & 2FA`）、紧凑设置页签与检查器面板。
    - 启用后，通过 `.ol-tabs-root-stable` / `.ol-tabs-stable-grid` 与 `.ol-tabs-stable-panel` 将全部同级 `TabsContent` 保持挂载并叠放在同一 CSS Grid 单元格（`grid-area: 1 / 1`），由浏览器原生锁定高度为 `max(panel heights)`，彻底消除 JS 测量闪跳与内联 `style={{ height }}`。
    - 非激活面板标记 `[data-ol-stable-hidden="true"]`（`visibility: hidden; opacity: 0; pointer-events: none`）并**强制附加 `inert` 与 `aria-hidden="true"`**，确保隐藏面板绝不劫持键盘 `Tab` 焦点或读屏遍历。
    - 高度比超过 `2.5` 的超长面板组（如 Registry `Preview | Install | Source | Spec`）遵循 [`stability.md`](../behavior/stability.md) Tier C，采用统一固定高度盒 + `overflow-y: auto; scrollbar-gutter: stable` 局部滚动。

## 状态矩阵

| 状态 | 文本墨水 | 图标墨水 | 悬停底胶囊 | 底部 2px 指示条 | 焦点环 (`:focus-visible`) | 布局宽变化 |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `Rest` (未选) | `--ol-color-fg-muted` | `--ol-color-icon-subtle` | 透明 | 无 | 无 | `0px` |
| `Hover` (`hover: hover`) | `--ol-color-fg` | `--ol-color-fg-muted` | `--ol-color-fill-subtle` (`radius 6px`, 距底线 `4px`) | 不移动 | 无 | `0px` |
| `Active` (按压) | `--ol-color-fg` | `--ol-color-fg` | `--ol-color-fill` | 待松手/切换 | 无 | `0px` |
| `Selected` (激活) | `--ol-color-fg` (`500`) | `--ol-color-fg` | 透明（悬停可叠加微底） | `--ol-color-accent-solid`（或高克制 `--ol-color-fg`） | 无 | `0px` |
| `Focus-Visible` | 保持当前态 | 保持当前态 | 保持当前态 | 保持当前态 | `2px solid --ol-color-focus-ring` (`outline-offset: -2px`) | `0px` |
| `Disabled` | `opacity: 0.45` | `opacity: 0.45` | 无 | 不可落位 | 不可聚焦 | `0px` |
| `Forced-Colors` | `CanvasText` / 激活 `HighlightText` | 随文本 | 无 | 隐藏，改激活项 `Highlight` 实底 | `2px solid Highlight` | `0px` |

## 现有实现审计

审计 `packages/registry/src/components/ui/tabs.tsx`（L1–L177）与 `packages/registry/src/styles/openlinkos.css`（L530–L576），确认以下 **7 项必须重构的缺陷**：

1. **职责混杂**：`tabs.tsx` L13–L126 内置了 `variant?: 'line' | 'segmented'` 及一整套 `MutationObserver` + `ResizeObserver` 胶囊定位逻辑，导致 `Tabs`、`SlidingGlassTabs`、`SlidingSegmentedTrack` 三套代码并存。**修复**：从 `tabs.tsx` 彻底移除 `segmented` 变体，迁移至 [`SegmentedControl`](./segmented-control.md)。
2. **双下划线重叠冲突**：`tabs.tsx` L141 在 `TabsTrigger` 上硬编码了 `in-[[data-variant="line"]]:-mb-px in-[[data-variant="line"]]:border-b-2 in-[[data-variant="line"]]:data-[active]:border-accent-solid`，同时 L149–L168 又导出了滑动 `TabsIndicator`。消费者同时挂载两者时会出现静态线与滑动线重叠打架。**修复**：移除 `TabsTrigger` 静态下划线，统一由 `TabsIndicator` 承载（并在 `forced-colors` 下切换系统高亮）。
3. **滑块动画触发布局重排**：`tabs.tsx` L162 对 `TabsIndicator` 写了 `transition-[transform,width,opacity,background-color]`（其中 `width` 触发 Layout 重排），且使用 `ease-spring`（含 `1.45` 超调弹性）。**修复**：改为合成层 `transform: translate3d(...) scaleX(...)` 动画 + `bounce: 0` 平滑阻尼，时长严控 `<= 200ms`。
4. **激活态加粗布局抖动**：`openlinkos.css` L562 与 L573 在激活态将 `font-weight` 改为 `600` 而未预占位。**修复**：全态锁定 `font-weight: 500`。
5. **缺少溢出滚动与边缘渐隐**：`tabs.tsx` L109 仅用 `inline-flex items-center`，超宽时撑破父容器或直接裁切，缺失 `overflow-x: auto`、CSS Scroll-Driven 边缘渐隐、`scrollIntoView({ block: 'nearest' })` 与 `scroll-margin-inline: 32px`。**修复**：新增 `TabsScrollFrame` 并在焦点/激活变更时执行安全入视。
6. **缺少 `document.fonts.ready` 与焦点环防裁切**：Web 字体异步落盘后指示条宽度漂移；开启横向滚动后 `:focus-visible` 外扩环会被 `overflow-y: auto` 切掉上下边。**修复**：订阅 `document.fonts.ready` 重测，改用 `outline-offset: -2px` 内嵌焦点环。
7. **缺少悬停胶囊呼吸间距与触控 44px 适配**：`TabsTrigger` 高度固定 `h-[var(--ol-size-control-sm)]`（`28px`），触控端不满足 44px 标准；悬停态仅改字色，缺乏与底线留有 `4px–6px` 间隙的柔和胶囊底。**修复**：加入 `@media (pointer: coarse)` `min-block-size: 44px` 与 `@media (hover: hover)` 悬浮微胶囊。

## 自动化验收条件

1. **横向与垂直双维度零布局抖动断言（Playwright）**：依次点击或键盘切换全部 Tab，断言任意兄弟 Tab 的 `getBoundingClientRect().left` 与 `width` 变化量严格等于 `0px`（浮点误差 `< 0.1px`）；在启用 `stabilizeHeight={true}` 的 2 行 ↔ 6 行面板组中往返切换，断言面板容器高度与下方提交按钮/页脚的 `y` 坐标变化严格为 **`0px`**（`|ΔH| === 0px`, `|ΔY| === 0px`），且所有非激活面板携带 `[inert]` 与 `aria-hidden="true"`。
2. **合成层动画断言**：校验 `TabsIndicator` 计算样式中 `transition-property` **绝不包含** `left`、`right`、`top`、`width`、`height`，且首帧渲染后 `data-animate` 初始为 `false`，切换后才转为 `true`。
3. **焦点环无裁切断言**：在窄容器（`width: 240px` 触发横向溢出）键盘导航至每个 Tab，校验 `:focus-visible` 外接框完全落在 `Tabs.List` 可视裁切区之内，同时 `window.scrollY` 在 `scrollIntoView` 后变化为 `0px`。
4. **触控热区断言**：在 Playwright 模拟 `pointer: coarse` 移动端视口下，断言每个 `[role="tab"]` 的 `boundingBox.height >= 44`。
5. **激活模式与无障碍树断言**：验证 `activationMode="manual"` 时按 `ArrowRight` 仅移动 `document.activeElement` 而不改变 `aria-selected="true"`，按 `Enter`/`Space` 后才切换；`axe-core` 检查零违例。
6. **Strict CSP 断言**：在 `STRICT_CSP`（`style-src 'self'`）下运行完整切换流程，断言 `securitypolicyviolation === 0`、`document.querySelectorAll('style').length === 0`，源码构建校验无 JSX `style={{}}` 与 `renderBeforeHydration={true}`。
