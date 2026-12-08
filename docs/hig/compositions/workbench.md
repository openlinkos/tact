# 推导示例：运营工作台（Operational Workbench）

> [!NOTE]
> **非封闭分类声明**：本文档不是"五大产品形态"之一，而是 [`../README.md`](../README.md) 中**五轴正交推导算法**的一组具体求解实例。当业务界面坐标发生变化（例如同一产品被压缩到窄屏手机或挂载自主排障 AI 代理），只需变更对应轴坐标并重新推导，无需新建产品大类。

## 唯一职责

本文档作为五轴正交推导算法的实证范例，唯一负责演示坐标元组 `(Expanded, Standalone, Keyboard+FinePointer, Operational, Deterministic)` 如何机械推导出高信噪比生产运维工作台的完整界面架构（非封闭产品分类）。

---

## 一、输入坐标元组

| 语境轴 | 坐标取值 | 规范引用 | 本例语境说明 |
| :--- | :--- | :--- | :--- |
| **Viewport Envelope** | `Expanded`（`1200–1919px`） | [`../context/viewport.md`](../context/viewport.md) | 桌面显示器主窗口，支持持久三窗格骨架 |
| **Hosting Mode** | `Standalone` | [`../context/hosting.md`](../context/hosting.md) | 独占浏览器标签页或独立桌面窗口，拥有完整 L0 画布与路由主权 |
| **Input Modality** | `Keyboard`（主）+ `Fine Pointer`（并列主） | [`../context/modality.md`](../context/modality.md) | 键鼠双优：全键盘快捷键、悬停预显、紧凑精确指针操控 |
| **User Intent** | `Operational` | [`../context/intent.md`](../context/intent.md) | 高频监控、筛选、排障、密钥管理与系统配置，追求极致信噪比 |
| **Interaction Paradigm** | `Deterministic` | [`../context/paradigm.md`](../context/paradigm.md) | 确定性直接操控工作流，即时反馈与清晰持久化保存契约 |

**现实工程锚点（只读对照）**：以 OpenLinkOS 旗舰产品 `beacon/frontend` 为真实业务参照，包括全局应用壳（`beacon/frontend/src/shell.tsx`）、双栏监控列表与详情页（`beacon/frontend/src/areas/monitoring/monitors.tsx`）、密钥库（`beacon/frontend/src/areas/vault/items.tsx`）及权限规则与设置页（`beacon/frontend/src/areas/platform/settings.tsx`）。

---

## 二、机械推导矩阵（5 轴 → 视觉与行为原子）

按 [`../README.md`](../README.md) 第四节算法，将五元组坐标逐项映射到原子规范：

| 推导槽位 | 驱动轴 | 推导结果 | 引用原子规范 |
| :--- | :--- | :--- | :--- |
| **窗口骨架与多窗格** | `Expanded` + `Standalone` | 三段持久骨架：`Collapsible Sidebar (232–256px)` + `Top Utility Bar (48px)` + `Main Workspace`（主区可二次拆分为 `Master List + Detail Inspector` 双窗格，如 `monitors.tsx` 左列表右详情）；全局提供 `Skip to content` 锚点 | [`../visual/grid.md`](../visual/grid.md) · [`../visual/spacing.md`](../visual/spacing.md) |
| **表面阶梯与材质边界** | `Standalone` + `Operational` | **95% 面积为 100% 不透明实色平面**：暗色 L0 `#090a0d` → L1 侧栏/凹槽 → L2 卡片/表格（HSB 明度差 `≤ 12%`）；浅色 L0 `#f6f7f9` → L2 纯白 `#ffffff`（HSB 明度差 `≤ 7%`）。**严禁**对 `Card`、`DataTable`、表单、监控图表容器使用 `backdrop-filter`。`L3/L4` 液态玻璃严格收口到 `Cmd+K` 命令面板、Popover、Dialog 与 Toast | [`../visual/surface.md`](../visual/surface.md) · [`../visual/material.md`](../visual/material.md) · [`../visual/elevation.md`](../visual/elevation.md) |
| **色彩预算与焦点纪律** | `Operational` + `Deterministic` | 顶栏、侧栏分组、时间窗 `SegmentedControl`（如 `1h / 3h / 6h / 24h / 7d`）、主题三态开关在明暗双模式下**全部保持中性灰表面**（暗色高一阶中性灰 + 顶部细微内高光，绝无亮蓝发光胶囊）；唯一 Primary CTA（如"新建监控项"）独享主强调色；告警状态色仅用于业务健康度徽章（`Up / Degraded / Down`） | [`../visual/color.md`](../visual/color.md) · [`../visual/optics.md`](../visual/optics.md) |
| **排版密度与数字对齐** | `Expanded` + `Operational` | 页面标题紧凑 `20–24px`（字重 `500–600`，`text-wrap: balance`）；所有可用率百分比、延迟 `ms`、证书剩余天数、计数徽章强制 `font-variant-numeric: tabular-nums` 且表内数值右对齐；正文说明行长 `≤ 80ch`；中文遵循 W3C CLREQ `1.5–1.8` 行高与 `0` 字距 | [`../visual/typography.md`](../visual/typography.md) · [`../visual/shape.md`](../visual/shape.md) |
| **键盘优先与热区人因** | `Keyboard` + `Fine Pointer` | 桌面标准控件高度 `32–36px`（高于 WCAG 2.5.8 `24px` 下限）；导航项与表格行零死区；全局快捷键 `Cmd/Ctrl+K` 瞬开命令面板、`/` 聚焦页内 `[data-page-search]`（输入态自动放行）；侧栏折叠组与筛选条完整支持 Roving Tabindex 与 `:focus-visible` | [`../behavior/hit-target.md`](../behavior/hit-target.md) · [`../behavior/focus.md`](../behavior/focus.md) |
| **频率过滤动效** | `Operational` + `Keyboard` | `Cmd+K` 命令面板打开、右键菜单、主题切换、筛选切换严格 **`0ms` 无动画**；常规 Popover / Select `≤ 180ms ease-out`；`SegmentedControl` 滑动胶囊纯 `transform: translate3d()`（零重排、零字重抖动） | [`../behavior/motion.md`](../behavior/motion.md) · [`../behavior/states.md`](../behavior/states.md) |
| **反馈与保存契约** | `Deterministic` + `Operational` | 列表筛选与时间窗切换 `≤ 100ms` 即时响应，URL 同步状态（如 `/monitors/shop?status=down&tag=env:prod`）；异步拉取使用局部 `Skeleton` 代替整页转圈；危险批量删除走 `AlertDialog` 并指名具体资源数量与名称 | [`../behavior/feedback.md`](../behavior/feedback.md) · [`../behavior/copy.md`](../behavior/copy.md) |

---

## 三、空间骨架与组件实例化蓝图

```mermaid
flowchart LR
    subgraph Shell["Standalone AppShell (Opaque L0/L1)"]
        SB["Sidebar (L1 实色, 240px)\n折叠业务分组: Monitoring / Machines / Vault / Audit / Admin\n底部账户卡 + 退出按钮"]
        subgraph Content["Main Workspace"]
            TB["Top Bar (48px, 中性低噪)\n当前分组上下文 · ⌘K 命令触发 · 外观 Popover"]
            subgraph Panes["Two-Pane Operational Split (monitors.tsx 范式)"]
                LP["Left Master Pane (340–420px, L2 实色)\n页内搜索 (/) · 状态 Chips · 标签筛选\n高危优先排序列表 + HeartbeatBar + 批量操作条"]
                RP["Right Detail Pane (Fluid, L2 实色)\n对象状态头 + 1 个 Primary CTA\nStatCard 行 (tabular-nums) + 时间窗 SegmentedControl\n延迟折线图 + 节点结果 DataTable + 事件历史 Tabs"]
            end
        end
    end
    CMD["CommandPalette (Overlay L4 Thick Glass)\nCmd/Ctrl+K 0ms 瞬开 · Escape 恢复焦点"]

    TB -.->|"Cmd/Ctrl+K"| CMD
    SB --> Content
    TB --> Panes
```

### 关键组件微观契约映射

1. **顶部区域路由与分组导航**：遵循 [`../components/nav-tabs.md`](../components/nav-tabs.md) 与 [`../behavior/semantics.md`](../behavior/semantics.md)，侧栏及顶栏路由项严格使用 `<nav>` + `<a href aria-current="page">`，支持中键/Cmd+Click 新标签页打开，绝不误用 `role="tab"`。
2. **时间窗与密度切换（`1h / 3h / 6h / 24h / 7d`）**：实例化 [`../components/segmented-control.md`](../components/segmented-control.md)（`role="radiogroup"` + 同心圆角 `R_outer - pad` + 自隐内分割线 + 明暗双极中性抬升滑块）。
3. **右侧详情子面板（概览 / 节点结果 / 变更事件 / 维护窗口）**：实例化 [`../components/tabs.md`](../components/tabs.md)（`role="tablist"` + `tabpanel`；因部分面板可能按需请求接口，触发网络请求的标签页强制使用 `manual` 激活避免方向键连发废弃请求）。
4. **节点结果与审计明细表**：实例化 [`../components/data-table.md`](../components/data-table.md)（不透明 `L2` 实色表面、粘性表头 `1px` 半透细边、数值列等宽右对齐、键盘行聚焦与批量选择条）。
5. **全局 `Cmd/Ctrl+K` 命令面板**：坐标局部切换为 `Micro × Overlay × Keyboard × Utility`，实例化 [`../components/overlay-panel.md`](../components/overlay-panel.md)（`L4 Thick Glass`，`0ms` 唤起，关闭归还焦点）。
6. **高危操作确认（暂停全部监控、吊销密钥、删除规则）**：实例化 [`../components/dialog.md`](../components/dialog.md) 的 `AlertDialog` 变体，要求指名目标对象且主危险按钮位于外锚位置。

---

## 四、本例专属验收清单

- [ ] **9px 模糊法体检通过**：暗色与浅色模式下，首屏无超过 1 块高饱和亮蓝主焦点；左侧列表、右侧详情、顶部控制条三个色域在模糊后清晰分离，无多余重边框叠罗汉。
- [ ] **内容层零毛玻璃**：`Sidebar`、监控列表卡片、`StatCard`、`DataTable` 计算样式均为 `backdrop-filter: none`。
- [ ] **零布局抖动**：切换时间窗 `SegmentedControl`、切换详情 `Tabs`、监控心跳更新数字时，相邻兄弟节点 `offsetLeft` 位移严格为 `0px`。
- [ ] **全键盘闭环**：不碰鼠标仅用 `Tab`、`Cmd/Ctrl+K`、`/`、方向键、`Enter`、`Escape` 即可完成"搜索监控项 → 选中查看详情 → 切换 24h 时间窗 → 打开并安全取消删除确认"。
- [ ] **Strict CSP 零违规**：零 JSX `style={{}}`、零 `<style>` 标签、零 `light-dark()`，全部动态状态经由 `data-*` 属性与 Token CSS 变量驱动。
