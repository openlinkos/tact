# 高密度业务数据表格（DataTable）

## 唯一职责

在不透明内容层上承载结构化多列业务记录的检索、排序、批量勾选、键盘巡检、移动端响应式降维呈现，保障高频运维控制台的数据扫描精度。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 需横向跨行比较多个同类对象属性的运维/业务列表（监控项、集群节点、数据库、权限规则、审计日志、密钥条目） | **应当使用 `DataTable`** | 原生 `<table>` 网格对齐语义，支持列排序、等宽数字对齐、批量勾选与行钻取 |
| 单个对象的 2 列静态键值对详情属性（如单台机器的 IP、内核版本、运行时长） | **严禁使用重型 `DataTable`** | 应使用语义 `<dl>` 的 `DescriptionList`（结构更轻，窄屏天然可读） |
| 具有多级父子嵌套折叠关系的资源目录或文件树（如 K8s 资源分类树、密钥集合目录） | **严禁硬套扁平 `DataTable`** | 应使用 WAI-ARIA `Tree`（`role="tree"` / `treeitem`） |
| 卡片墙、媒体画廊或仅有 1–2 个非对比字段的极简条目清单 | **严禁使用 `DataTable`** | 应使用语义列表或响应网格 `Card` |
| 需要在线 Excel 式单元格编辑、自由跨格拖拽选区、公式计算的电子表格 | **超出 `DataTable` 范围** | 需专用 `role="grid"` 虚拟化电子表格引擎，不可混用只读浏览表语义 |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[栅格系统](../visual/grid.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[书写方向](../behavior/directionality.md)、[微文案规范](../behavior/copy.md)
- 衍生场景范例：[工作台合成示例](../compositions/workbench.md)、[移动运维合成示例](../compositions/mobile-ops.md)

## 结构解剖

```text
DataTable.Root (flex-col gap-3.5, 零玻璃纯内容容器)
├── DataTable.Toolbar (工具栏：左侧 InputGroup 搜索框 [data-page-search] + 筛选器；右侧动作按钮外锚)
├── [DataTable.BulkBar] (selected.length > 0 时浮现，tabular-nums 计数 + 批量操作 + 取消全选按钮)
├── [DataTable.ErrorAlert] (请求/操作失败时的行内 role="alert" 提示条)
├── DataTable.Frame (L1/L2 不透明容器，rounded-container 12px，1px 半透明细边，严禁 backdrop-filter)
│   ├── [Mobile Control Strip] (max-sm / @container 窄态显示：本页全选 + 排序字段下拉 + 升降序切换)
│   └── ScrollViewport (overflow-x: auto，宽表横向可滚且不撑破页面)
│       └── <table className="w-full border-collapse">
│           ├── <thead sticky top-0> (不透明底色 + box-shadow: inset 0 -1px 0 发丝线防滚丢)
│           │   └── <tr> → <th scope="col" aria-sort="ascending|descending|none">
│           └── <tbody divide-y>
│               ├── [SkeletonRows] (loading=true：按列宽比例对齐的合成层占位骨架)
│               ├── [EmptyState] (零数据 vs 零筛选结果分轨展示，后者提供一键重置筛选)
│               └── <tr tabindex={onRowClick ? 0 : undefined}> → <td ...>
└── DataTable.Pagination (独立 Pagination 原语：页码/总条数 tabular-nums + 上一页/下一页)
```

## 微观工艺细则

### 一、内容层不透明铁律（彻底清除表格玻璃模糊）

1. **严禁对 `DataTable` 施加 `backdrop-filter`**：高密度数据表承载密集数字、等宽主机名、状态徽章与微细行分割线，是典型的 Content Layer（遵循 Apple WWDC25 铁律与 [材质分层](../visual/material.md)）。外框必须回归干净的 **L1/L2 不透明表面**（浅色 `#ffffff` 坐落于 `#f6f7f9` 画布，明度差 `+2.35% <= 7%`；暗色 `#14171e` 坐落于 `#090a0d` 暗房底，明度差 `+6.66% <= 12%`），搭配 `1px` 半透明发丝外框 `--ol-color-border`，彻底杜绝玻璃折射模糊引发的文字发灰与滚动重绘掉帧。
2. **严禁双硬分割叠加**：表格外框已有 `1px` 细边，内部行与行之间仅用低对比度横向微分割线（`divide-border/60`），**绝不绘制竖向网格牢笼线**（除非特殊金融对账场景）；表头底色仅比表体微沉一阶（`--ol-color-bg-subtle`），不套额外内框。

### 二、列对齐、数字排版与扫描效率

3. **严格列对齐语义**：
   - **文本列（名称、主机、路径、描述）**：逻辑起始侧对齐（`text-start`）。
   - **数值、延迟、金额、百分比、时间戳、计数列**：**强制逻辑末端对齐（`text-end`）+ `font-variant-numeric: tabular-nums`**，**且表头 `<th>` 必须与单元格 `<td>` 保持完全一致的右对齐方向**，确保小数点与数量级竖直成线，肉眼一扫即可比较大小。
   - **单图标/状态点/勾选框列**：居中对齐（`text-center`），锁定固定窄列宽（勾选列 `w-10`）。
   - **行末动作列**：逻辑末端对齐，静息态按钮采用低噪 `ghost` 图标或 “…” `Menu`，避免每行挂满实色按钮造成视觉噪音。
4. **长文本截断与可读性**：单行主机名、UUID、URL 启用 `font-mono` + `truncate` 并保留 `title` 或暖机 `Tooltip` 展示完整值；单元格上下内边距在默认紧凑态为 `10px–12px`（行高 `40px–44px`），高密度运维态可收敛至 `36px`，绝不挤压至文字贴线。

### 三、粘性表头发丝线与排序工艺

5. **Sticky Header 不丢边线铁律**：在 `border-collapse: collapse` 表格中，给 `<thead>` 设 `border-bottom` 后向下滚动时，原生边框经常被浏览器吞掉或与正文文字糊在一起。粘性表头（`position: sticky; inset-block-start: 0; z-index: 2`）必须具备**完全不透明背景色（`--ol-color-bg-subtle`）**，并用 **`box-shadow: inset 0 -1px 0 var(--ol-color-border)`** 绘制底部 `1px` 发丝线，确保任意滚动位置下表头边界锐利不透字。
6. **三态可逆排序与空值沉底**：
   - 可排序列头内置 `<button type="button">` 并在宿主 `<th>` 上声明标准 `aria-sort="ascending" | "descending" | "none"`。
   - 点击按 `未排序 → 升序 → 降序 → 未排序`（或业务显式两态）循环；排序图标激活态高亮 `--ol-color-accent-text`，未排序态以极低透明度双箭头提示可排。
   - **空值沉底定律**：`null`、`undefined`、`""`、`NaN` 在升序与降序下**永远排在列表最末尾**，绝不让空白记录霸占降序第一页。
   - 字符串排序使用 `Intl.Collator(locale, { numeric: true, sensitivity: 'base' })` 实现自然序（`node-2` 排在 `node-10` 之前）。

### 四、检索过滤、批量勾选条与键盘行交互

7. **工具栏与全局 `/` 检索快捷键**：内置搜索框复用 [`Input`](./input.md) 的 `InputGroup`（前导放大镜图标 + 可一键清除按钮 + 右侧 `<kbd>/</kbd>` 提示），并标记 `data-page-search=""` 对接 `AppShell` 全局 `/` 键聚焦；键入检索或切换排序时自动重置页码回第 1 页。
8. **三态批量勾选与浮现操作条**：
   - 勾选框必须使用设计系统 `Checkbox` 组件（`@base-ui/react/checkbox`），支持全选、未选、半选（`indeterminate`）三态，且在数据行更新或删除后自动清理失效选中键（Selection Pruning），杜绝操作已删行。
   - `selected.length > 0` 时在表顶呈现 `BulkBar`（带 `aria-live="polite"` 播报选中数、`tabular-nums` 计数、批量动作按钮外锚排布，**以及必备的“取消选择 / Clear”退出按钮**，支持按 `Escape` 快速清空勾选）。
   - 批量条底色使用克制的 `--ol-color-accent-bg` 淡色条或高阶中性条，不发光、不压过页面主操作。
9. **整行键盘交互与子控件冒泡隔离**：
   - 当配置 `onRowClick` 时，`<tr>` 设 `tabindex="0"` 与 `cursor-pointer`；悬停态仅在 `@media (hover: hover)` 下施加极轻 `--ol-color-fill-subtle`，切换时长 `80ms`（高频扫视近瞬态反馈）。
   - 键盘按 `Enter` 或 `Space` 触发 `onRowClick(row)`，且**必须保留完备的 `INTERACTIVE_CHILD_SELECTOR` 守卫**——当事件源位于行内复选框、链接、按钮、输入框或下拉菜单上时绝不误触行点击。
   - 焦点环使用 **`outline-offset: -2px` 内嵌轮廓**（防止被表格外框 `overflow: hidden` 裁掉左右两边）。
   - 语义最佳实践：若行操作实质为路由跳转详情页，优先在主键列内渲染真实 `<a href>`（保留中键新标签页打开能力），而非仅靠 JS `onRowClick` 模拟链接。

### 五、移动端列优先级降维与加载/空态细节

10. **响应式手机视图与列优先级**：
    - 每列显式声明 `primary?: boolean`（主标识列，手机卡片置顶加粗展示）与 `phone?: 'show' | 'hide'`（窄屏非核心辅助列可声明隐藏，优先保留状态、主键、关键指标与操作）。
    - 在窄容器（优先 `@container (max-width: 640px)`，兼容 `max-sm`）自动降维为**高可读键值堆叠卡片列表**，并在顶部呈现手机专属控制条（本页全选 + 排序列选择 + 升降序按钮，全部控件满足 `>= 44px` 触控热区与 `>= 16px` 输入字号）。
11. **按列比例对齐的骨架屏（Skeleton）**：
    - `loading={true}` 时**严禁只画一整条贯穿全宽的 `colSpan` 灰条**（会让用户失去列宽心理锚点）；应当渲染与真实 `columns` 列数一致的骨架单元格（按文本列 `60%–80%`、数字列右对齐短块、状态列圆胶囊区分几何形状），并在 `@media (prefers-reduced-motion: reduce)` 下静止不闪烁。
    - 已有数据在后台刷新（Refetching）时保持旧数据可见，仅在表头顶部渲染极细 `2px` 进度微线，绝不清空表格闪屏。
12. **双轨空态区分**：
    - **真实零数据**（`rows.length === 0`）：展示业务化 `EmptyState`（降权图标 + 一句话价值说明 + 首个创建 CTA）。
    - **搜索/筛选无结果**（`rows.length > 0 && filtered.length === 0`）：明确区分提示“没有匹配当前筛选条件的记录”，并提供**一键“重置筛选”按钮**，避免用户误以为全部数据被删。
13. **独立分页原语解耦**：表底分页迁移为独立 `Pagination` 组件，页码与总数使用 `font-mono tabular-nums`，按钮遵循 [`Button`](./button.md) 规范，页码在触控端满足 44px 热区。
14. **Strict CSP 与无障碍回退**：零 JSX `style={{}}`、零 `<style>`；`<table>` 必须具备可访问名称（`aria-label` 或关联 `<caption>`）；`@media (forced-colors: active)` 下保持 `1px solid CanvasText` 边界、内嵌 `-2px` `Highlight` 行焦点框与显式勾选态。

## 状态矩阵

| 状态 | 外框材质 | 表头状态 | 表体呈现 | 工具栏与批量条 |
| :--- | :--- | :--- | :--- | :--- |
| `Default` | L1/L2 实底 + `1px` 细边 | Sticky 实底 + `inset` 底部发丝线 | 数据行 + 微弱横向 `divide-y` | 搜索 + 筛选 + 右侧动作 |
| `Row Hover` (`hover: hover`) | 不变 | 不变 | `--ol-color-fill-subtle` (`80ms` 瞬切) | 不变 |
| `Row Selected` | 不变 | Checkbox `indeterminate` 或 `checked` | 极淡主色选中底 `--ol-color-accent-bg/45` | 浮现 `BulkBar`（含清除按钮） |
| `Row Focus-Visible` | 不变 | 不变 | `2px solid --ol-color-focus-ring` (`outline-offset: -2px`) | 不变 |
| `Sorted` | 不变 | 激活列 `aria-sort="ascending|descending"` + 箭头高亮 | 空值沉底、自然序排列 | 不变 |
| `Loading (Initial)` | 不变 | 保持可见表头结构 | 分列比例对齐的 `Skeleton` 占位行 | 搜索/排序控件保持稳定不跳位 |
| `Empty (Zero / Filtered)` | 不变 | 保持可见表头 | `EmptyState`（筛选无果附带重置按钮） | 保留筛选栏以便即时修改 |
| `Error` | 不变 | 保持 | 顶部呈现行内 `role="alert"` 报错与重试入口 | 保留已有上下文 |

## 现有实现审计

审计 `packages/registry/src/components/ui/data-table.tsx`（L1–L561）：

1. **内容表误用玻璃材质**：`data-table.tsx` L281 外壳使用了 `.ol-surface-card`，而当前 `openlinkos.css` L80–L88 将 `.ol-surface-card` 写成了 `backdrop-filter: blur(26px)` + `::before/::after` 菲涅尔双伪元素，导致整张高密度数据表覆盖在重度模糊玻璃上。**修复**：随 `.ol-surface-card` 去玻璃重构彻底回归 L1/L2 不透明面。
2. **表内原生表单控件未接入组件库**：L229 手写裸 `<input type="search">` 加硬编码 `pr-7 pl-8`，L286/L369/L495 使用原生 `<input type="checkbox">`，L299 手机端排序使用原生 `<select>`，视觉跨平台割裂且在触控端远小于 44px。**修复**：全面替换为 `InputGroup`（带清除按钮）、`Checkbox` 与 `Select`。
3. **骨架屏过于简陋**：L425–L438 仅用单个 `colSpan` 通栏 `<div className="h-4 w-full" />` 重复 3 次，缺乏列结构感。**修复**：按 `columns` 渲染分列对齐骨架单元格。
4. **缺少筛选零结果与取消全选出口**：L440–L449 对“原数据为空”和“搜索无匹配”统一显示 `empty`；L252–L270 的 `BulkBar` 缺少一键清空已选按钮。**修复**：区分双轨空态并在 `BulkBar` 增加清除选择按钮。
5. **数字列表头与表体缺少明确语义绑定**：L394 与 L513 虽在 `align === 'right'` 时加了 `tabular-nums`，但缺少 `scope="col"` 语义属性与 `<table>` 级 `aria-label`（对比 `beacon/frontend` `DataTable` 已传 `label` prop）。**修复**：补齐 `label`/`aria-label`、`<th scope="col">` 与 sticky 表头 `inset` 发丝线。
6. **移动端 `max-sm` 依赖视口而非容器查询，且触控控件偏小**：L283–L361 在窄侧栏分屏下无法按容器自适应，排序按钮高 `xs (24px)` 不满足移动端 44px 标准。**修复**：迁移至 `@container` 渐进自适应并把移动端控件扩至 `44px` + `16px` 字号。

## 自动化验收条件

1. **内容层零玻璃断言（Playwright）**：断言 `DataTable` 外框、表头、行单元格的 `computedStyle.backdropFilter === "none"`。
2. **右对齐与等宽数字断言**：对声明 `align: 'right'` 的数值列，断言 `<th>` 与对应 `<td>` 的 `textAlign` 均为 `right`（RTL 下为 `left` / 逻辑末端）且 `fontVariantNumeric` 包含 `tabular-nums`。
3. **空值沉底与自然排序断言**：切换升序与降序，断言含 `null`/`""` 的行始终位于最后，且 `"node-2"` 排在 `"node-10"` 之前。
4. **键盘交互与冒泡防误触断言**：聚焦可点击行后按 `Enter` 触发 `onRowClick`；点击或聚焦行内复选框/操作按钮并按 `Space`/`Enter` 时，断言 `onRowClick` 调用次数为 `0`；焦点环 `outlineOffset === "-2px"` 无裁切。
5. **移动端降维与热区断言**：在 `390×844` 触控视口下，断言 `phone: 'hide'` 列不可见，移动端全选、排序下拉、翻页按钮热区均 `>= 44px` 且搜索框 `fontSize >= 16px`。
6. **无障碍与 Strict CSP 断言**：`<table>` 具名、`<th>` 带 `scope="col"` 与正确 `aria-sort`、`axe-core` 零违例、`STRICT_CSP` 下零违例与零 `<style>`。
