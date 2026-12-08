# 推导示例：移动运维终端（Mobile Operations Console）

> [!NOTE]
> **非封闭分类声明**：本文档不是"移动端 App"这一封闭品类规范，而是 [`../README.md`](../README.md) 五轴正交推导算法将 [`workbench.md`](./workbench.md) 的同一运维业务迁移至"窄视口 + 粗触控模态"坐标后的机械重推导验证。对比两份文档可清晰看到：仅变换 `Viewport`（`Expanded → Compact`）与 `Modality`（`Keyboard+FinePointer → CoarseTouch`）两轴，其余三轴（`Standalone × Operational × Deterministic`）的色彩、材质与确定性反馈不变量全部原样继承。

## 唯一职责

本文档作为五轴正交推导算法的实证范例，唯一负责演示坐标元组 `(Compact, Standalone, CoarseTouch, Operational, Deterministic)` 如何机械推导出单手高可靠移动运维界面的完整界面架构（非封闭产品分类）。

---

## 一、输入坐标元组

| 语境轴 | 坐标取值 | 规范引用 | 本例语境说明 |
| :--- | :--- | :--- | :--- |
| **Viewport Envelope** | `Compact`（`360–599px` 竖屏全屏视口） | [`../context/viewport.md`](../context/viewport.md) | 单窗格堆叠，优先拇指可达区，严禁持久侧栏与宽表横溢 |
| **Hosting Mode** | `Standalone` | [`../context/hosting.md`](../context/hosting.md) | 移动浏览器全屏应用或安装态 PWA，适配刘海与底部手势安全区 |
| **Input Modality** | `Coarse Touch`（主）+ 兼容外接 `Keyboard` | [`../context/modality.md`](../context/modality.md) | 单手拇指高容错操作，零悬停依赖，防误触防页面缩放 |
| **User Intent** | `Operational` | [`../context/intent.md`](../context/intent.md) | 随身值班（On-Call）快速确认告警、静默维护、检查服务健康度与重启节点 |
| **Interaction Paradigm** | `Deterministic` | [`../context/paradigm.md`](../context/paradigm.md) | 确定性运维处置动作，每一步变更具备即时确认与防误操作保护 |

---

## 二、机械推导矩阵（5 轴 → 视觉与行为原子）

| 推导槽位 | 驱动轴 | 推导结果 | 引用原子规范 |
| :--- | :--- | :--- | :--- |
| **单窗格与拇指可达域** | `Compact` + `Coarse Touch` | 取消持久左侧边栏，采用**顶栏精简上下文 + 单主滚动区 + 底部固定导航栏（3–5 项核心域，如 告警 / 监控 / 机器 / 密钥）**；全量分组菜单收纳入顶层侧抽屉（参考 `beacon/frontend/src/shell.tsx` 的 `popover="auto"` 抽屉机制）；全部贴边固定栏适配 `env(safe-area-inset-top / bottom)` | [`../visual/grid.md`](../visual/grid.md) · [`../visual/spacing.md`](../visual/spacing.md) |
| **表面与材质继承（与桌面工作台一致）** | `Standalone` + `Operational` | **完整继承不透明内容层铁律**：告警列表卡、监控摘要卡、日志块全部 100% 实色平面（浅 `#f6f7f9 → #ffffff` `≤ 7%`；暗 `#090a0d → elevated` `≤ 12%`），严禁玻璃叠玻璃；仅底部固定导航栏或弹出式 Action Sheet 可克制使用 `L3/L4` 玻璃（在 `prefers-reduced-transparency` 下瞬间实色回退） | [`../visual/surface.md`](../visual/surface.md) · [`../visual/material.md`](../visual/material.md) · [`../visual/elevation.md`](../visual/elevation.md) |
| **触控热区与防误触铁律** | `Coarse Touch` | 所有按钮、状态筛选芯片、列表操作项、关闭叉号、底部导航项强制 **`min-block-size: 44px` 且 `min-inline-size: 44px`**（视觉紧凑图标采用透明 `::before` 扩展热区）；相邻危险与安全按钮间留足防误触间距；全部 `:hover` 样式严格锁死在 `@media (hover: hover)` 内杜绝点击粘滞态 | [`../behavior/hit-target.md`](../behavior/hit-target.md) · [`../behavior/states.md`](../behavior/states.md) |
| **移动端排版与防自动缩放** | `Compact` + `Coarse Touch` + `Operational` | 搜索框、过滤输入框、2FA OTP 槽计算字号强制 **`≥ 16px`**（杜绝 iOS Safari 聚焦强行放大）；隐藏桌面 `Kbd` 快捷键角标减噪；核心状态延迟与停机时长使用 `tabular-nums` 清晰对齐；正文与告警消息遵守 W3C CLREQ 中文 `1.5–1.8` 行高 | [`../visual/typography.md`](../visual/typography.md) · [`../visual/optics.md`](../visual/optics.md) |
| **表格自动折叠降维** | `Compact` + `Operational` | 桌面端 8 列 [`../components/data-table.md`](../components/data-table.md) 依据列优先级自动降维为**高扫读卡片行**：首行 `服务名 + StatusPill`（状态色 + 文字双通道），次行 `最近 30 次微型 HeartbeatBar + 关键延迟/地区摘要`，点击整行进入全屏详情页或拉起底部 Sheet 查看完整字段 | [`../components/data-table.md`](../components/data-table.md) · [`../visual/color.md`](../visual/color.md) |
| **横向标签与溢出处理** | `Compact` + `Coarse Touch` | 详情页次级分类使用 [`../components/tabs.md`](../components/tabs.md) 的**横向滚动 + 零 JS 动态边缘渐隐遮罩**（`scroll-margin-inline: 32px` + `block: 'nearest'`，严禁折成两行）；时间窗选择采用 3–5 项 [`../components/segmented-control.md`](../components/segmented-control.md) 全宽等分槽 | [`../components/tabs.md`](../components/tabs.md) · [`../components/segmented-control.md`](../components/segmented-control.md) |
| **跟手手势与防误操确认** | `Coarse Touch` + `Deterministic` | 底部 Sheet 支持随指拖拽关闭并衔接 `bounce: 0` 弹簧落位，同时必配显式顶部关闭按钮（满足 WCAG 2.5.1 指针手势替代）；随身值班场景下的高危操作（重启生产节点、解除告警静默、撤销会话）改用底部弹出的 `AlertDialog` Sheet，明确写出目标主机/服务名称，防止颠簸通勤中误点 | [`../behavior/motion.md`](../behavior/motion.md) · [`../behavior/feedback.md`](../behavior/feedback.md) · [`../behavior/copy.md`](../behavior/copy.md) |

---

## 三、单手运维空间拓扑

```mermaid
flowchart TD
    TOP["紧凑顶栏 (48px + safe-area-top · 中性实色)\n[抽屉菜单 44px] · 页面标题 (如 告警) · [快捷搜索 44px]"]
    FILTER["筛选与视图条 (水平可滚 + 动态渐隐遮罩 · 0 折行)\n状态芯片: [全部] [故障 2] [降级 1] [维护中] · 44px 触控行高"]
    LIST["单列高扫读实色列表 (L0 画布 → L2 实色卡片 · 零玻璃)\n每行整块可点击 (零死区): 严重级双通道标识 + 服务名 + 延迟(tabular-nums) + HeartbeatBar"]
    SHEET["按需弹出底部 Sheet / AlertDialog (L4 顶角圆角)\n• 故障详情 + 节点日志 + 1 个底部拇指区 Primary 处置按钮\n• 高危操作 (静默/重启/删除) 显式指名目标对象确认"]
    NAV["底部固定主导航栏 (56px + safe-area-bottom · 3–5 项)\n[告警] [监控] [机器] [密钥] · 每项 ≥ 44×44px · aria-current='page'"]

    TOP --> FILTER --> LIST --> NAV
    LIST -.->|"点击行 / 处置"| SHEET
```

### 横屏与软键盘弹性退让（Short-Viewport Guard）

当手机旋转至横屏或虚拟软键盘弹起导致可视 `block-size < 480px`（触发 [`../context/viewport.md`](../context/viewport.md) 短视口退让规则）：

1. 底部主导航栏自动随滚动隐藏或折叠至顶栏抽屉入口，避免被软键盘顶到屏幕正中央遮挡表单；
2. 底部 Sheet 切换为固定头尾 + 中间独立滚动区，确保"静默 1 小时""确认重启"主按钮始终停留在可见可视区域内。

---

## 四、组件微观契约映射

- 底部固定主导航：[`../components/nav-tabs.md`](../components/nav-tabs.md) 的窄屏底栏变体（`<nav><a href aria-current="page">`，绝不混用 `role="tab"`）。
- 详情内部分区：[`../components/tabs.md`](../components/tabs.md)（`44px` 触控高度 + 横向滚动渐隐遮罩）。
- 列表数据呈现：[`../components/data-table.md`](../components/data-table.md) 的 `Compact` 列优先级降维卡片态。
- 搜索与过滤输入：[`../components/input.md`](../components/input.md)（`≥ 16px` 字号、尾部 `44px` 一键清除按钮）。
- 处置详情与危险确认：[`../components/dialog.md`](../components/dialog.md) 的移动端底部 Sheet 与 `AlertDialog` 适配形态。
- 主次操作按钮：[`../components/button.md`](../components/button.md)（满宽或拇指外锚单调排序，`:active` 清晰微压反馈）。

---

## 五、本例专属验收清单

- [ ] **全触控热区零违例**：在 `390×844` 触控视口（`pointer: coarse`）下，所有可点击控件有效热区均满足 `width >= 44px && height >= 44px`，相邻操作项零死区且防误触。
- [ ] **零 iOS 缩放与零粘滞 Hover**：全部 `<input>` / `<textarea>` / `<select>` 计算字号 `>= 16px`；点击按钮松手后绝不残留悬停背景色。
- [ ] **零横向整页溢出**：监控宽表、长主机名、长日志行在 `360px` 与 `390px` 下均满足 `scrollWidth <= clientWidth`，横向标签栏无多行折行。
- [ ] **不透明高信噪比继承**：明暗双极下告警卡片与日志区均为 `backdrop-filter: none` 实色平面，故障状态同时通过色阶与文字/图标双通道传达（通过 Machado CVD 校验）。
- [ ] **手势具按钮对等替代**：所有支持下滑关闭的 Sheet 或左滑快捷项均提供等效可点击按钮与无障碍标签（WCAG 2.5.1）。
- [ ] **Strict CSP 零违规**：零 JSX `style={{}}`、零 `<style>` 标签、零 `light-dark()`，安全区与热区扩展全由静态 CSS 规则承载。
