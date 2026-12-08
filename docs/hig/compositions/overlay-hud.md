# 推导示例：悬浮命令浮窗（Agentic Overlay HUD）

> [!NOTE]
> **非封闭分类声明**：本文档不是封闭产品形态列表中的固定品类，而是 [`../README.md`](../README.md) 五轴正交推导算法在"微视口 + 悬浮宿主 + 键盘优先 + 效用意图 + 智能体范式"交点上的推导验证。若同一智能体能力改置入 IDE 侧栏（`Hosting = Embedded`）或全屏画布（`Viewport = Expanded`），只需替换对应轴坐标即可重新推导。

## 唯一职责

本文档作为五轴正交推导算法的实证范例，唯一负责演示坐标元组 `(Micro, Overlay, Keyboard, Utility, Agentic)` 如何机械推导出系统级悬浮 AI 命令浮窗的完整界面架构（非封闭产品分类）。

---

## 一、输入坐标元组

| 语境轴 | 坐标取值 | 规范引用 | 本例语境说明 |
| :--- | :--- | :--- | :--- |
| **Viewport Envelope** | `Micro`（默认宽 `360–560px` 紧凑浮条，扩展态高度自适应上限 `≤ 70dvb`） | [`../context/viewport.md`](../context/viewport.md) | 轻量级悬浮任务窗，禁止持久侧栏与多栏布局 |
| **Hosting Mode** | `Overlay`（支持 Light-Dismiss 或 Pinned 瞬态悬浮） | [`../context/hosting.md`](../context/hosting.md) | 脱离文档流覆盖于当前桌面或宿主应用之上，保留底层上下文连续性 |
| **Input Modality** | `Keyboard`（主）+ `Fine Pointer`（辅助）+ 可选 `Voice`（长按听写） | [`../context/modality.md`](../context/modality.md) | 全局热键瞬时唤起、纯键盘键入/审查/审批/中止 |
| **User Intent** | `Utility` | [`../context/intent.md`](../context/intent.md) | 2–30 秒级即时调度智能体完成单一聚焦意图，完成后即刻退场 |
| **Interaction Paradigm** | `Agentic` | [`../context/paradigm.md`](../context/paradigm.md) | 完整覆盖 Intent → Execution → Artifact → Risk-Stratified HITL → Interrupt/Steer |

---

## 二、机械推导矩阵（5 轴 → 视觉与行为原子）

| 推导槽位 | 驱动轴 | 推导结果 | 引用原子规范 |
| :--- | :--- | :--- | :--- |
| **光学材质与景深主场** | `Overlay` + `Utility` | **Optical Liquid Glass 合法主战场**：浮窗外框采用 `L3 Regular` / `Island`（非模态悬浮伴随）或 `L4 Thick Glass`（独占焦点命令浮窗），搭配方向性菲涅耳 `1px` 细边与 `--ol-shadow-glass` / `--ol-shadow-modal` 景深投影；**但浮窗内部展开的代码 Diff / 审批载荷块切换为高对比不透明内嵌槽，严禁玻璃叠玻璃** | [`../visual/material.md`](../visual/material.md) · [`../visual/surface.md`](../visual/surface.md) · [`../visual/elevation.md`](../visual/elevation.md) |
| **同心几何与轮廓锁定** | `Micro` + `Overlay` | 外框采用 `16px` 圆角（`--ol-radius-overlay`），内边距 `8px` → 内部主输入槽与审批卡片严格同心减法 `R_inner = 16 - 8 = 8px`；所有 `::before` 菲涅耳与 `::after` 高光锁定统一圆角轮廓 | [`../visual/shape.md`](../visual/shape.md) · [`../visual/spacing.md`](../visual/spacing.md) |
| **频率零延迟唤起** | `Overlay` + `Keyboard` + `Utility` | 全局热键（如 `Cmd/Ctrl+K` / `Option+Space`）唤起时严格 **`0ms` 瞬开**，首帧即把焦点送入命令输入框，绝不吞字；浮窗高度随 Execution 轨迹与审批卡展开采用平滑可中断过渡（`≤ 180ms ease-out`），遵守 `prefers-reduced-motion` | [`../behavior/motion.md`](../behavior/motion.md) · [`../behavior/focus.md`](../behavior/focus.md) |
| **活跃光学边界预算** | `Utility` + `Agentic` | 常规待机态（`idle`）呈极简中性哑光玻璃条；仅当智能体进入活跃受理/执行阶段（`thinking` / `searching` / `tool-calling` / `streaming`），输入槽外缘点亮受限作用域的 [`../components/border-beam.md`](../components/border-beam.md)，左侧暗室微槽驱动 [`../components/thinking-orb.md`](../components/thinking-orb.md) 9 态指示并伴随语义文字；任务抵达 `done` 后 `≤ 300ms` 熄灭流光 | [`../visual/color.md`](../visual/color.md) · [`../components/thinking-orb.md`](../components/thinking-orb.md) · [`../components/border-beam.md`](../components/border-beam.md) |
| **键盘焦点与 Escape 双层语义** | `Keyboard` + `Overlay` + `Agentic` | **Escape 智能分级**：当智能体处于运行态，首次按 `Escape` 触发 **Interrupt（安全硬中止）** 而非暴力关闭丢失执行结果；当处于 `idle` 或 `done` 态，按 `Escape` 立即收起浮窗并 **100% 精确归还焦点**至唤起前宿主元素 | [`../behavior/focus.md`](../behavior/focus.md) · [`../context/paradigm.md`](../context/paradigm.md) |
| **风险审批防误敲** | `Agentic` + `Keyboard` | Tier 0 只读工具自动推进并折叠单行轨迹；Tier 2 高危动作（如删除配置、执行变更命令）在浮窗内展开不透明 **Escalation Card**，显示具体目标与命令 Diff；**初始焦点落于"检查/拒绝"安全位而非"批准"位**，支持 `Cmd+Enter` 显式签核 | [`../context/paradigm.md`](../context/paradigm.md) · [`../behavior/copy.md`](../behavior/copy.md) |
| **无障碍与降低透明度** | 全局优先规则 | `@media (prefers-reduced-transparency: reduce)` 下剥离所有玻璃模糊回退至高对比实色浮窗；阶段切换经去抖动 `aria-live="polite"` 播报，高危审批经 `aria-live="assertive"` 提示 | [`../behavior/preferences.md`](../behavior/preferences.md) · [`../behavior/semantics.md`](../behavior/semantics.md) |

---

## 三、空间骨架与五阶段状态演进

```mermaid
flowchart TD
    subgraph HUD["Overlay Panel (L4 Thick Glass · R_outer=16px · pad=8px)"]
        ROW1["顶部主输入槽 (R_inner=8px · 活跃态挂载 BorderBeam)\n[ThinkingOrb 暗室微槽] [命令/意图输入框 (焦点首帧即入)] [上下文 Scope 芯片] [Stop / Send]"]
        ROW2["渐进披露区 · Stage 2 Execution (可折叠)\n• 阶段摘要文本 + 实时耗时 (tabular-nums)\n• 单行折叠工具轨 (Tier 0 自动完成 ✓ · 点击展开载荷)"]
        ROW3["条件展开区 · Stage 3/4 Artifact 或 Tier 2 Escalation Card (不透明实色内槽)\n• 精简 Diff / 命令载荷预览 (增删色彩+符号双通道)\n• 动作行: [Reject (Esc)] [Edit] [Approve (⌘↵)]"]
        ROW4["底部极简快捷键栏 (28px, 弱墨水)\n↵ 发送/纠偏 · Esc 中止/关闭 · ⌘⇧O 在完整工作台展开产物"]
    end

    ROW1 --> ROW2 --> ROW3 --> ROW4
```

### 关键交互流转细则

1. **短任务直达（`≤ 5s` 简单查询或原子命令）**：浮窗仅渲染 `ROW1` 与精简回答结果区，用户阅读后按 `Enter` 复制或按 `Escape` 关闭，全程不打断底层工作流。
2. **中长任务中途 Steer 纠偏**：执行期间 `ROW1` 输入框保持可编辑状态（提示占位变为"输入补充指令以纠偏当前任务…"），用户键入修正要求并回车即可原地改道，保留已有工具上下文。
3. **重产物自动溢流升维（Escape Hatch to Expanded Canvas）**：由于当前坐标 `Viewport = Micro` 不适合审阅超过 `25` 行的多文件代码 Diff，当产物超出微视口舒适阈值时，浮窗仅展示变更文件摘要与核心差异片段，并提供显式 `⌘⇧O 在完整工作台打开` 入口，将完整审查交接给 `Expanded × Standalone` 画布，绝不在微浮窗内强行塞入双栏滚动地狱。
4. **最小化停驻胶囊（Pinned Compact Pill）**：当智能体执行需要 `> 10s` 的后台巡检时，用户可将浮窗收折为屏幕边角 `160–220px` 宽的 `L3 Island` 状态胶囊（仅保留微型 `ThinkingOrb` + 4 字状态摘要 + 一键展开），不阻断底层操作；一旦触发 Tier 2 审批立即柔和呼吸提示用户展开确认。

---

## 四、组件微观契约映射

- 宿主面板容器：[`../components/overlay-panel.md`](../components/overlay-panel.md)（Top-Layer、边缘自动防裁切、单层模糊、关闭归还焦点）。
- 意图输入框：[`../components/input.md`](../components/input.md)（前导 `ThinkingOrb` 槽、尾部 `Stop/Send` 按钮与上下文芯片，点击穿透零死区）。
- AI 9 态光球：[`../components/thinking-orb.md`](../components/thinking-orb.md)（锁于微暗室槽内，必配语义文字，`prefers-reduced-motion` 降级）。
- 活跃流光边框：[`../components/border-beam.md`](../components/border-beam.md)（仅限运行态点亮输入槽，静息态与完成态归零）。
- 确认与拒绝操作：[`../components/button.md`](../components/button.md)（外锚视觉重量单调排序，审批拒绝与高危批准语义分明）。

---

## 五、本例专属验收清单

- [ ] **热键零延迟零吞字**：按下全局唤起热键后 `0ms` 内进入可见可键入态，连打的第一个字符 100% 落入输入框。
- [ ] **单层模糊零叠罗汉**：仅最外层 `OverlayPanel` 应用 `backdrop-filter`，其内部工具轨迹、Diff 预览与审批卡片均为 `backdrop-filter: none` 的高对比不透明内槽。
- [ ] **双层 Escape 与焦点归还**：运行中按 `Escape` 触发中止并保留检查点；静息/完成态按 `Escape` 关闭浮窗且 `document.activeElement` 精确回归原宿主控件。
- [ ] **高危审批零误触**：Tier 2 Escalation Card 渲染时默认焦点不在 `Approve` 按钮上，且必含操作对象与参数/Diff 预览。
- [ ] **静息零 GPU 空转**：进入 `idle` 或 `done` 后 `BorderBeam` 与 `ThinkingOrb` 高频合成动画自动停止或休眠。
- [ ] **Strict CSP 零内联样式**：浮窗锚定、高度过渡与流光动画 100% 依靠 CSS 类、变量与 `data-ol-agent-state` 属性驱动，零 JSX `style={{}}`。
