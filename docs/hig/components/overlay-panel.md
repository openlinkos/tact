# 瞬态悬浮玻璃浮层（OverlayPanel）

## 唯一职责

作为 OpenLinkOS 光学液态玻璃（Optical Liquid Glass）的首要合法栖息地，承载非阻断式悬浮控制面、Spotlight / Command Palette、锚定 Popover、快捷菜单，以极低延迟响应单项聚焦任务并支持轻取消。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| `⌘K` 全局命令面板（`CommandPalette` / Spotlight）、悬浮 AI 快捷 HUD、顶栏外观设置 `Popover`、锚定筛选面板、动作 `Menu` / `ContextMenu` | **应当使用 `OverlayPanel` 规范体系** | 属于悬浮于内容之上的瞬态 Chrome 导航/控制层，完成单项聚焦动作即消散 |
| 常规业务卡片、数据表格、长表单容器、常驻左侧导航栏 | **严禁使用 `OverlayPanel` 或液态玻璃** | 属于内容层（Content Layer），必须使用 L1/L2 不透明表面（遵循 Apple WWDC25 铁律与 [材质分层](../visual/material.md)） |
| 不可逆删除确认或必须强制打断主流程的长任务向导 | **严禁使用轻取消浮层** | 应使用模态阻断原语 [`Dialog`](./dialog.md) / `AlertDialog` |
| 仅展示 1–6 个字的纯文本解释或快捷键提示 | **严禁使用重型 `OverlayPanel`** | 应使用极轻 `Tooltip`（无内部交互控件，带暖机 0ms 相邻切换） |
| 需要在浮层内再展开第二层带 `backdrop-filter` 的大面积玻璃弹窗 | **严禁玻璃叠玻璃** | 子级二级面板/下拉列表若处于玻璃浮层内部，必须降级为高不透明度哑光面或切替视图，杜绝双层模糊发灰 |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[宿主模式](../context/hosting.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)、[交互范式](../context/paradigm.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[间距韵律](../visual/spacing.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间定位](../behavior/placement.md)、[空间高度稳定](../behavior/stability.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)
- 衍生场景范例：[悬浮 HUD 合成示例](../compositions/overlay-hud.md)

## 结构解剖

```text
OverlayPanel (两种空间锚定范式：Viewport-Pinned HUD/Palette vs Trigger-Anchored Popover/Menu/Tooltip)
└── Top-Layer / Portal Positioner (z-[var(--ol-z-dropdown)] 或 z-[var(--ol-z-overlay)]，collisionPadding={12}，collisionAvoidance={{ side: 'flip', align: 'shift' }})
    └── Surface Shell (.ol-glass-regular 或 .ol-glass-thick, .ol-popover-popup / .ol-tooltip-popup, isolation: isolate)
        ├── [Directional Arrow] (PopoverArrow .ol-popover-arrow 16×8px / TooltipArrow .ol-tooltip-arrow 12×6px，1px 非缩放发丝边，信息型浮层默认开启)
        ├── [Specular Fresnel Rim ::before] (1px 单向光源高光细边，严格锁宿主 border-radius)
        ├── [Header / Search Well] (PopoverHeader + PopoverTitle + PopoverDescription 或 CommandPalette 搜索槽)
        ├── [Focused Task Content] (单列列表 listbox/menu、紧凑说明正文或 AI 快捷输入，max-h 内部滚动)
        └── [Footer / Micro Hints] (PopoverFooter 紧凑右对齐次级操作，严禁信息卡放全宽主色 CTA；或桌面键盘微提示)
```

## 微观工艺细则

### 一、光学液态玻璃的核心主战场（材质精度）

1. **三档合法玻璃级别**：
   - **`clear`（轻量悬浮条/Dock）**：低遮挡轻雾玻璃，仅用于图标停靠栏或悬浮微型状态条。
   - **`regular`（`Popover` / `Menu` / `ContextMenu`）**：平衡通透感与文字可读性的常规液态玻璃（`.ol-glass-regular`），背底文字模糊到无法抢读的同时隐约透出底层色调。
   - **`thick`（`CommandPalette` / Spotlight / 悬浮 AI HUD）**：高不透明度厚液态玻璃（`.ol-glass-thick`），确保复杂彩色背景之上 `14px` 列表文案对比度依然稳定超过 WCAG AA `4.5:1`。
2. **严守 Chromium Metal 合成安全（Axiom 8）**：
   - 严禁在挂载了 `backdrop-filter` 的元素上执行 `3D perspective()` 或非等比 `scaleX()` 动画；仅允许极轻的等比 `scale(0.96 → 1)` + `opacity` 过渡或在高频模式下 **0ms 瞬开**。
   - 严禁在 `overflow: clip` 的圆角胶囊内部叠加带大模糊半径的动画 `::after` 阴影。
   - **禁止玻璃叠玻璃**：若 `OverlayPanel` 内含嵌套菜单、分组底条或列表选中行，内部子层严禁再设 `backdrop-filter`，统一采用半透明中性填充（`--ol-color-fill`）与极细高光边（`--ol-rim-control`）。
3. **双极克制边线**：
   - 浅色玻璃采用高明度瓷雾底 + 柔和冷灰外边 + 多层轻接触/环境影（绝不发灰发脏）；
   - 暗色玻璃采用深邃哑光半透墨底 + 顶部 `1px` 微亮内边（`rgba(255,255,255,0.12)`）+ 无彩溢深影，**彻底剔除旧版暗色浮层底部扩散的 `0 28px 64px` 彩色蓝光雾**（见 `openlinkos.css` L891 缺陷）。

### 二、高频零延迟哲学（`0ms–120ms` 体感速度）

4. **操作频率决定进场时长（第一过滤器）**：
   - **快捷键唤起 `CommandPalette`（`⌘K` / `Ctrl+K`）与右键 `ContextMenu`**：属于每日触发数十至上百次的高频动作，**默认必须 `0ms` 瞬开瞬关（Zero Animation）**，复刻 Raycast / macOS Spotlight 级零等待体感。
   - **指针点击触发的 `Popover` / 悬浮 HUD 与下拉 `Select` / `Menu`**：指针触发的 `Popover` / 悬浮 HUD 目标时长为 **`80ms–120ms`**，`Select` / `Dropdown Menu` 展开时长为 **`120ms–180ms`**（全浮层家族硬上限 `<= 180ms`，与 [动效规范](../behavior/motion.md) 完全对齐）；均采用源点感知缩放入场（从 `scale(0.95) + opacity: 0` 沿 `transform-origin: var(--transform-origin)` 展开，缓动 `ease-out`），关闭退场 `80ms–100ms ease-out` 或 `0ms` 瞬闭。
   - **Tooltip 暖机零延迟**：同一 `TooltipProvider` 组内首个 Tooltip 延迟 `300ms` 防扫过误触；一旦进入暖机态，滑向相邻触发器时（Base UI `[data-instant]`）**`0ms` 延迟 + `0ms` 过渡瞬切**。
5. **下拉菜单 `mousedown` 即刻触发**：工具栏下拉 `Menu` 支持在 `pointerdown` / `mousedown` 时立即展开（省去抬指等待），并允许“按下-拖动到目标项-松手即执行”的桌面原生流式手势。

### 三、空间锚定理论、视觉系留、动作比例与轻量级消散（全量对齐 [`placement.md`](../behavior/placement.md)）

6. **容器内聚亲和与避缝防裁切（Containment Affinity & Seam Avoidance）**：
   - 严禁盲目沿用无理论依据的 `side="bottom" align="center"`：宿主容器左 1/3 触发器强制 `align="start"`（严禁悬空吊挂出卡片左侧边界）；右 1/3 强制 `align="end"`；卡片底栏或视口底部 35% 触发器默认 `side="top"` 向容器内部开阔空间展开，严禁骑跨卡片底缝压碎页脚正文。
   - 锚定定位器强制配置 **`sideOffset={8}`**（`Tooltip` 为 `6px`）、**`collisionPadding={12}`** 与 **`collisionAvoidance={{ side: 'flip', align: 'shift' }}`**，确保任意视口角落下四边完整留白且零裁切、零横向滚动条。
   - 每次组件落位均须满足 [`placement.md`](../behavior/placement.md) 的四元组选位论证契约（Trigger Zone / Chosen side+align / Rejected Alternative / Tether & Action）。
7. **四重因果视觉系留（Visual Tether）**：
   - **1px 发丝线方向箭头**：信息说明型 `Popover` 默认启用 `showArrow={true}` 渲染 **`PopoverArrow`**（`.ol-popover-arrow`，`16×8px`，`non-scaling-stroke` `1px` 细边跟随 `[data-side]` 自动旋转）；`Tooltip` 渲染 **`TooltipArrow`**（`.ol-tooltip-arrow`，`12×6px`）；与输入框齐宽的 `Select` / `Combobox` 与贴边 `Menu` 默认省略箭头。
   - **触发器 `[data-popup-open]` 锁定态**：浮层开启期间，宿主触发器（`.ol-overlay-trigger[data-popup-open]`）必须保持清晰可见的激活底色与强化边框，明确标识归属关系。
   - **源点感知缩放**：保持 `transform-origin: var(--transform-origin)`，翻转后依然从触发侧自然长出。
8. **浮层内部动作比例律（Action Proportionality）**：
   - `Popover` 导出语义结构原语 **`PopoverHeader`、`PopoverTitle`、`PopoverDescription`、`PopoverFooter`**。
   - **纯信息/预览/解释型 Popover 严禁在底部渲染全宽（`w-full`）高饱和电光蓝 Primary CTA**；关闭或轻量操作必须置于右对齐 `PopoverFooter` 内并采用紧凑 `size="sm"` `secondary`/`ghost` 按钮。紧凑主色提交按钮仅限显式事务型 Popover（如“应用筛选”）。
9. **Spotlight / CommandPalette 黄金锚点（联动 [`stability.md`](../behavior/stability.md)）**：居中悬浮面板不采用垂直 `50%` 死居中（列表动态增删行时会让顶部输入框上下乱跳），而是将面板顶部**固定锚定在视口上方 `13vh`–`16vh`**（如 `pt-[13vh]`），结果列表只向下自然延展至最大高度（`max-h-[min(360px,55dvh)]`），确保输入行眼睛视线纹丝不动（`|ΔY| === 0px`）。
10. **完整轻取消（Light-Dismiss）与嵌套子菜单安全三角锥**：
    - 点击浮层外部任意位置、按 `Escape` 键、或焦点移出（针对非模态 Popover）时立即无痛关闭，由原生 Top Layer / `@base-ui/react` 管理层级栈，杜绝业务代码 `z-index: 99999` 互踩。
    - 多级 `Menu` 展开次级子菜单时依赖 `@base-ui/react/menu` 悬停意图安全三角锥，防止斜向滑往子菜单途中误关。

### 四、单项聚焦任务约束与键盘人因

10. **单项聚焦任务铁律**：每个 `OverlayPanel` 严禁演变成塞满多级标签页、嵌套表单与复杂表格的“微型网页”；单次浮层只服务 1 项聚焦任务（跳路由、调外观、选标签、发单条 AI 指令），任务超过 1 步或需长期驻留即应升级为 `Drawer` 或独立页面。
11. **虚拟焦点与 IME 完整兼容（CommandPalette）**：
    - 输入框设 `role="combobox"`、`aria-expanded`、`aria-controls`、`aria-activedescendant`，真实键盘焦点留在 `<input>` 供连续打字筛选，同时 `ArrowDown` / `ArrowUp` 循环移动列表高亮项并调用 `option.scrollIntoView({ block: 'nearest' })`。
    - 严禁在 `isComposing || keyCode === 229`（中文输入法选词回车）时误触发 `Enter` 执行命令。
    - 选项悬停采用指针移动判定（避免键盘滚过静止鼠标下方时抢走高亮）。
12. **焦点恢复与热区**：浮层关闭后焦点必须回归原触发元素（`⌘K` 关闭后回归唤起前聚焦控件）；菜单项与列表行在桌面高度 `32px–36px`（零行间死区），在 `@media (pointer: coarse)` 下扩增至 `min-block-size: 44px` 并隐藏底部纯键盘快捷键提示条。
13. **同心圆角减法**：外层浮层圆角 `--ol-radius-overlay`（`16px`）或 `--ol-radius-container`（`12px`）配 `padding: 8px`（`[data-ol-inset="2"]`）→ 内部搜索槽与列表高亮行严格取 `8px` 或 `6px`（`.ol-concentric-child`），内外弧度严丝合缝。
14. **Strict CSP 与无障碍回退**：
    - 零 JSX `style={{}}`、零 `<style>`、零 `setAttribute('style')`；动态锚定坐标由 Base UI CSSOM 写入 `--transform-origin` / 定位变换。
    - `@media (prefers-reduced-transparency: reduce)` 下全面撤除 `backdrop-filter`，回退至高对比实色 `--ol-color-surface-overlay` + 强化边框。
    - `@media (forced-colors: active)` 下隐藏菲涅尔伪元素，启用 `1px solid CanvasText` 边界及 `Highlight` 选中行高亮（且保留内嵌 `<kbd>` 在高亮行中反色可读）。

## 状态矩阵

| 状态 | 触发与时长 | 表面材质 | 焦点与交互 | 轻取消行为 |
| :--- | :--- | :--- | :--- | :--- |
| `Closed` | — | 未挂载 | 正常底层页面 | — |
| `Instant Open` (`⌘K` / 右键 / 暖机) | **`0ms` 零动画** | L3/L4 液态玻璃（非玻璃嵌套） | 焦点立即落入搜索框或首菜单项 | `Escape` / 点击外部即闭 |
| `Pointer Open` (`Popover` / HUD / `Menu`) | `Popover`/HUD `80ms–120ms`，`Select`/`Menu` `120ms–180ms`（均 `ease-out`, `scale 0.95→1`） | L3 `.ol-glass-regular` / L4 `.ol-glass-thick` | 焦点落首交互控件；`Tab` 可遍历内部控件 | `Escape` / 点击外部即闭 |
| `Searching / Async` | 150ms 防抖 + `AbortController` 取消过期请求 | 保持稳态不跳高 | 保留输入焦点，列表内联显示微弱加载态 | 随时可继续键入或 `Escape` 取消 |
| `Item Highlighted` | `0ms–80ms` 瞬切背景 | `--ol-color-fill` 实色/半透中性高亮（零玻璃叠玻璃） | `aria-activedescendant` 同步更新 | `Enter` 执行并关闭 |
| `Reduced Transparency` | 同上 | 实色 `--ol-color-surface-overlay` + 强边框，`backdrop-filter: none` | 同上 | 同上 |

## 现有实现审计（v4 演进记录）

1. **v3 浮层空间锚定与动作比例缺陷（已在 v4 根治）**：v3 `Popover` 曾默认 `side="bottom" align="center"` 且无方向箭头、无 `collisionPadding`，在卡片底栏左侧按钮唤起时悬空探出卡片边界、骑跨底缝压碎页脚，并在说明卡里错用全宽主按钮。**v4 修复**：全量切换至 [`placement.md`](../behavior/placement.md) 契约——默认 `align="start"` + `sideOffset={8}` + `collisionPadding={12}` + `collisionAvoidance={{ side: 'flip', align: 'shift' }}`，新增 `PopoverArrow`、`TooltipArrow`、`PopoverHeader/Title/Description/Footer` 与 `.ol-overlay-trigger[data-popup-open]`，同步加固 `Menu`、`Select`、`Combobox` 定位安全。
2. **高频零延迟与暗色无彩溢玻璃（v3→v4 持续守门）**：保持 `CommandPalette`（`⌘K`）`0ms` 瞬开、指针触发 `Popover` `80ms–120ms` 源点缩放、暗色液态玻璃零彩色外溢光晕、`@media (pointer: coarse)` `44px` 触控行高与 `pointermove` 高亮防抢焦。

## 自动化验收条件

1. **高频零延迟断言（Playwright）**：触发 `Meta+K` 打开 `CommandPalette` 或打开 `ContextMenu`，断言过渡时长计算值为 `0s`（指针触发 `Popover`/HUD 目标 `80ms–120ms`，`Select`/`Menu` 上限 `<= 180ms`），首帧即可键入（`document.activeElement` 为 `[role="combobox"]`）。
2. **垂直锚点零跳动断言**：在 `CommandPalette` 中依次输入查询词使结果数从 `20` 变为 `1` 再变为 `0`，断言输入框 `boundingBox.y` 偏移严格为 `0px`。
3. **空间定位、碰撞翻转与视觉系留断言（对齐 [`placement.md`](../behavior/placement.md)）**：将 `Popover` / `Tooltip` 触发器置于容器底部左侧与视口四角，打开后断言四边完整落在 `[12, viewportWidth - 12] × [12, viewportHeight - 12]` 之内，左侧触发器不悬空越过宿主卡片左缘，触发器具备 `[data-popup-open]` 高亮，且 `.ol-popover-arrow` / `.ol-tooltip-arrow` 正常渲染非零尺寸。
4. **轻取消、动作比例与焦点恢复断言**：点击外部或按 `Escape` 后断言卸载且焦点回到触发器；信息型 `Popover` 内无占据 `>= 80%` 宽度的全宽 Primary 按钮；IME 组合态按 `Enter` 不误触发选中。
5. **零玻璃叠玻璃与偏好断言**：断言 `OverlayPanel` 内部任意子元素的计算 `backdrop-filter === "none"`；`prefers-reduced-transparency: reduce` 下容器自身 `backdrop-filter === "none"` 且 `.ol-popover-arrow-fill` 为实底；`STRICT_CSP` 下零违例。
