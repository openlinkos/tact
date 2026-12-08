# 语境轴五：交互范式（Interaction Paradigm）

## 唯一职责

本文档唯一负责定义交互范式（Interaction Paradigm）这一独立语境轴，规范界面按系统执行确定性划分为 `Deterministic`、`Agentic` 两类时的状态机拓扑、异步过程可见性、产物审查、风险分级人工审批、中途干预推导规则。

---

## 第一性原理

1. **直接操控与委托自治的本质分界**：
   - **`Deterministic`（确定性直接操控范式）**：用户发出的每一个动作都对应**确定、低延迟、可预期结果**的系统状态迁移（点击开关即切换布尔值、筛选表格即收敛结果、提交表单即写入记录）。交互核心在于**零延迟响应、精确控制反馈与清晰撤销路径**（遵循 Nielsen `0.1s / 1s / 10s` 响应法则，见 [`../behavior/feedback.md`](../behavior/feedback.md)）。
   - **`Agentic`（智能体异步委托范式）**：用户输入的是**高层目标意图（Goal / Intent）**而非原子操作；系统自主进行多步规划、检索、外部工具调用与产物生成，具有**非确定性、长耗时（数秒至数十分钟）、多步骤外部副作用**三大根本特征。沿用传统聊天框或无声转圈会彻底摧毁用户的掌控感与信任校准。
2. **信任校准而非盲目自动化（Calibrated Trust — Google PAIR）**：用户对智能体的信任必须建立在**透明推理边界、可验证工具调用轨迹与清晰不确定性提示**之上。隐藏智能体的执行步骤会产生"黑盒焦虑"，而把数万字原始日志倾倒给用户则会制造认知过载——正解是**结构化渐进披露（Plan-Before-Act + 可折叠执行轨迹）**。
3. **风险分级门禁与消灭"审批疲劳"（Risk-Stratified HITL — Anthropic / EU AI Act Art. 14）**：实证研究表明，若对智能体的每一次低风险只读或局部操作都弹出确认框，用户会在重复弹窗下形成机械盲点（Approval Fatigue，盲目放行率可高达 ~93%），反而令真正危险的操作失去人类监督。正确的人机协同（Human-in-the-Loop）必须按**可逆性、爆炸半径与外部成本**分级门控：低风险只读/可逆动作自动推进并记入审计轨迹；高影响/不可逆动作触发携带精确 Diff 或载荷预览的**升级审批卡（Escalation Card）**。
4. **流式纠偏取代破坏性急停（Steer, Don't Just Abort）**：在 `Agentic` 长任务中，强制中断不应等于"销毁全部上下文从零重来"。界面必须将**软纠偏（Steer — 保留已完成工作并注入修正指令）**与**硬中止（Interrupt — 立即停止工具执行并回滚或保留安全检查点）**清晰分离。
5. **混合画布超越线性聊天流（Hybrid Canvas & Artifacts — Claude / Cursor / Vercel AI UI）**：代码变更、配置补丁、设计稿、长文档、排障报告等实质性产物绝不应淹没在狭长聊天气泡中，必须剥离到独立的**产物面板（Artifact / Diff / Canvas）**中，以结构化差异对比本身作为最自然的审查与合入闭环。

---

## 坐标取值

| 坐标值 | 控制权分配模型 | 典型执行时延 | 典型交互场景（仅作例证，非封闭清单） | 核心控制闭环 |
| :--- | :--- | :--- | :--- | :--- |
| **`Deterministic`** | 用户直接操控具体界面对象，系统 1:1 确定性执行 | `< 100ms`（本地）至 `1–3s`（同步 API） | 表单提交、表格筛选排序、权限配置、密钥查看、组件 Playground 调参、路由导航 | `Action → Immediate State Change → Undo / Toast` |
| **`Agentic`** | 用户声明意图与边界约束，智能体自主规划并调用多步工具，人类按风险节点监督、纠偏、审签 | `2s` 至 `数十分钟`（多轮异步流式执行） | 悬浮 AI 命令条（HUD）、编码/重构代理、自动告警根因排查代理、多步骤运维巡检与变更审批 | `Intent → Execution → Artifact → HITL Approval → Interrupt / Steer` |

---

## 推导规则

### 一、双范式原子规范映射总表

| 目标原子规范 | `Deterministic` | `Agentic` |
| :--- | :--- | :--- |
| **[`../behavior/feedback.md`](../behavior/feedback.md)** | 严格按 Nielsen `0.1s` 原地微反馈 → `1s` 骨架屏 → `> 1s` 确定进度条 / 礼貌 Toast；持久化状态以 `Saving → Saved` 收束 | 升级为**五阶段异步状态轨道**（见下文），区分 `Thinking`、`Planning`、`Searching`、`Tool-Calling`、`Streaming`、`Waiting-Approval`、`Interrupted`、`Done`，全部状态必须配备清晰语义文案 |
| **[`../behavior/states.md`](../behavior/states.md)** | 标准十态组件状态机（`Rest / Hover / Active / Focus-Visible / Selected / Indeterminate / Disabled / Loading / Invalid / ReadOnly`） | 在十态基础上叠加智能体生命周期上下文状态（对应 [`../components/thinking-orb.md`](../components/thinking-orb.md) 的 9 态状态机），确保任务进行中不冻结用户滚动与审查操作 |
| **[`../behavior/focus.md`](../behavior/focus.md)** | 焦点严格随用户显式操作移动，页面加载或数据刷新绝不擅自抢夺焦点 | 流式输出时**严禁把焦点或滚动条暴力拉回底部**（用户向上回看历史时立即暂停自动滚底，提供"回到底部"徽章）；仅在出现阻塞级高危审批卡时通过 `aria-live="assertive"` 与显式跳转入口提醒，不强劫正在输入的键盘焦点 |
| **[`../behavior/semantics.md`](../behavior/semantics.md)** | 标准语义控件与单次状态播报 | AI 阶段变更通过去抖动的 `aria-live="polite"` 摘要播报（避免每吐一个 Token 就炸屏读屏器）；审批卡片使用语义清晰的按钮组并明确标注目标资源与风险级别 |
| **[`../behavior/copy.md`](../behavior/copy.md)** | 动词优先、结果确定（"保存规则""删除监控项"） | **杜绝拟人化浮夸语气与确定性幻觉**：如实标明系统正在执行的动作（"正在读取 `monitors.tsx`""等待确认：将修改 2 条防火墙规则"）；清晰标注引用来源与置信/校验状态 |
| **[`../visual/color.md`](../visual/color.md)** | 严格单主焦点预算；Chrome 全中性 | `Agentic` 活跃执行态可通过受控范围的光学指示器表达"计算正在发生"，但**绝不点亮整张页面背景**；高危待审批节点采用明确警告/危险语义色阶并配文字标识（满足 CVD 独立可辨） |
| **[`../visual/material.md`](../visual/material.md)** | 内容区全实色；浮层按 `Hosting` 轴使用玻璃 | 产物审查区（Diff / Canvas / 代码预览）严格归属内容层，**保持 100% 不透明实色高对比平面**；流光与思考球仅限于活跃输入框边缘或独立光学指示槽 |
| **[`../components/thinking-orb.md`](../components/thinking-orb.md) / [`../components/border-beam.md`](../components/border-beam.md)** | 默认不挂载 | **`ThinkingOrb`** 驱动 9 态可视化反馈（`idle / listening / thinking / planning / searching / tool-calling / streaming / waiting-approval / done`），锁在暗室光学槽内并附状态文字；**`BorderBeam`** 严格限定挂载于**正在受理或执行中的 AI 提示词输入框 / 活跃任务槽**，任务结束立即熄灭 |

### 二、`Agentic` 五阶段标准交互闭环（Mandatory 5-Stage Loop）

任何标定 `Paradigm = Agentic` 的界面，必须完整设计以下五个阶段，缺一不可：

```mermaid
flowchart LR
    S1["1. Intent 意图采集\n上下文边界可见 · 附件/范围标签\nPlan-Before-Act 预演"]
    S2["2. Execution 过程透明\nThinking / Searching / Tool-Calling / Streaming\n可折叠步骤轨 · 实时耗时"]
    S3["3. Artifact 产物呈现\n独立 Canvas / Side-by-Side Diff\n逐块采纳/拒绝 · 来源可溯"]
    S4["4. HITL 风险分级审批\nL0 自动 · L1 事后审计\nL2 显式审批卡(含精确载荷/Diff)"]
    S5["5. Interrupt 与 Steer\n软纠偏(保留进度注入指令)\n硬中止(安全检查点回滚)"]

    S1 --> S2 --> S3
    S2 --> S4
    S4 -->|"批准"| S2
    S4 -->|"拒绝/修改"| S5
    S2 -.->|"用户中途介入"| S5
    S5 -.->|"修正后继续"| S2
```

#### 阶段 1：Intent（意图采集与上下文脚手架）
- **可见上下文范围（Context Chips）**：输入槽上方或内部明确列出当前智能体被授权读取的文件、工作区、MCP 工具或资源范围（如 `beacon/monitors`、`只读模式`），支持一键移除或收窄范围。
- **先规划后行动（Plan-Before-Act）**：面对跨多文件、多资源或预计耗时 `> 5s` 的复合任务，先输出结构化可编辑步骤清单（Checklist），允许用户删改或调整步骤后再进入工具执行。

#### 阶段 2：Execution（异步过程可见性）
- **9 态语义映射**：将内部执行细粒度映射至 [`../components/thinking-orb.md`](../components/thinking-orb.md) 的标准状态，且每个状态必配简洁文本标签（绝不只有无字动画球）：
  - `idle`（就绪待命）
  - `listening`（语音或上下文采集）
  - `thinking`（推理思考：默认折叠详细推理轨 `<Reasoning />`，支持一键展开核验，结束后保留耗时摘要）
  - `planning`（拆解执行步骤）
  - `searching`（检索代码库/文档/监控指标，实时显示命中条目数）
  - `tool-calling`（调用具体工具：展示**工具名 + 精简关键参数 + 耗时 + 成功/失败状态徽章**，默认单行折叠，点击展开完整输入输出）
  - `streaming`（流式生成结论或产物：按帧节流渲染防抖动，保护用户自由向上滚动阅读权）
  - `waiting-approval`（阻塞等待人工确认：视觉权重上调，暂停计时提示）
  - `done`（任务完成：熄灭 `BorderBeam`，收拢执行轨迹为可回溯摘要行）

#### 阶段 3：Artifact（独立产物与 Diff 审查）
- **产物脱离对话流**：长度超过 `15` 行代码、结构化表格、配置补丁、图表或完整文档必须路由至独立 Artifact 区域（`Expanded` 下为并列 Canvas / Inspector 窗格；`Compact` / `Micro` 下为全屏推入或底部可展开 Sheet）。
- **Diff 即审批界面**：修改现有代码或配置时默认呈现 Unified 或 Side-by-Side Diff（新增/删除同时具备色彩与 `+`/`-` 符号标记，满足色觉障碍独立识别），支持**逐块（Hunk-level）接受/拒绝**与一键全部应用/丢弃。
- **溯源锚点**：结论引用日志、指标或代码行时，使用可点击行内引用芯片直达原始数据源验证，抵御模型幻觉。

#### 阶段 4：Human-in-the-Loop Approval（风险分级审批门控）
强制执行三级风险分层，既守住安全底线又避免 93% 盲点审批疲劳：

| 风险等级 | 判定标准 | 系统执行策略 | 界面呈现形式 |
| :--- | :--- | :--- | :--- |
| **Tier 0 · 只读无副作用** | 查询监控、读取代码、检索日志、静态校验 | **自动执行**，不打断用户 | 折叠式工具调用徽章，记录入执行轨迹 |
| **Tier 1 · 局部可逆写入** | 创建本地草稿、编辑受版本控制文件、运行本地测试 | 按工作区策略自动执行（附一键回滚）或轻量行内确认 | 产物区 Diff 审查条 + 清晰 `Revert / Undo` 入口 |
| **Tier 2 · 外部影响 / 不可逆 / 高成本** | 删除生产资源、修改防火墙/权限规则、发送外部通知、执行破坏性 Shell、触发付费或生产发布 | **硬阻断（Mandatory Gate）**，必须显式人工批准 | **升级审批卡（Escalation Card）**：清晰展示操作动词、精确目标对象、参数/Diff 预览、影响范围，提供明确 `Approve` / `Reject` / `Edit Parameters` 三路动作（拒绝纯"确定/取消"黑盒弹窗） |

- **渐进信任授权**：允许用户对重复低危工具选择"本次会话允许同类只读/本地工具"，但 **Tier 2 高危不可逆操作永久禁止勾选"以后自动批准"**。

#### 阶段 5：Interrupt 与 Steer（中途纠偏与安全中止）
- **双轨介入控件**：执行期间输入区保持可用，同步提供两个语义清晰的控制动作：
  1. **Steer（软纠偏）**：用户直接键入补充指令（如"改用 v2 接口，不要修改测试夹具"）并发送，系统在当前安全节点注入新约束并延续已有进度，不销毁上下文；
  2. **Interrupt（硬中止，`Escape` 或 `Stop` 按钮）**：立即终止当前流式输出与未完成工具调用，明确保留已落盘/已生成的安全检查点，并提示"已中止于第 N 步，可继续补充指令或一键回滚本轮更改"。

---

## 防范红线（Do / Don't）

| 维度 | Do（强制遵循） | Don't（严禁踩踏） |
| :--- | :--- | :--- |
| **过程透明度** | 展示结构化阶段、工具名称、关键参数与可折叠推理摘要，让用户判断智能体是否跑偏 | 面对 15 秒的多步工具调用只显示一个死转圈 Spinner 或笼统的"AI 正在思考中……" |
| **审批抗疲劳** | 按 Tier 0 / 1 / 2 风险分层，把阻断式审批卡留给真正有外部副作用的操作，并在卡内展示完整 Diff/参数 | 每读一个文件就弹一次"允许 AI 读取吗？"，把用户训练成闭眼狂点确认的橡皮图章 |
| **流式滚动尊重** | 用户主动向上滚动查看前文时立刻锁定视图不抢滚，显示轻量的"↓ 返回最新输出"按钮 | 流式输出每吐一个词就把滚动条强行拽回最底部，让用户根本没法阅读上面刚生成的代码 |
| **产物承载分离** | 长代码、配置差异、报告路由到实色高对比的 Artifact / Diff 审查面，支持逐块应用或回滚 | 把 300 行代码和 Diff 塞进狭窄的聊天气泡，让用户连完整行宽都看不清 |
| **活跃流光节制** | `BorderBeam` 仅在 AI 活跃受理/运行阶段点亮输入框或任务槽，进入 `done` 或 `idle` 立即归静 | 给静态对话历史、普通说明卡片或空闲页面长期挂着旋转彩虹流光 |
| **可中断与纠偏** | 全程暴露一键 `Stop` 中止与行内 `Steer` 纠偏输入框，中止后清晰呈现当前检查点状态 | 任务一开始就禁用输入框并隐藏取消按钮，让用户眼睁睁看着智能体跑错十步却停不下来 |

---

## 可机检不变量

1. **过程状态文字伴随率 100%**：页面中任何活跃渲染的 `ThinkingOrb` 或 AI 执行状态指示器，均必须配有语义可读的可见状态文本（或面向辅助技术的 `aria-live="polite"` 摘要），禁止纯无字光球单独存在。
2. **Tier 2 高危审批载荷完整性**：所有 `data-ol-approval-tier="high"` 的升级审批卡片在 DOM 中必须包含：① 明确的操作对象摘要节点；② 具体的变更预览或参数块；③ 独立的批准（Approve）与拒绝（Reject）按钮，且默认初始焦点**不得**直接落在高危批准按钮上（防误敲回车放行）。
3. **非阻塞中止可达性**：当 `data-ol-agent-state` 处于 `thinking`、`planning`、`searching`、`tool-calling`、`streaming` 任一活跃态时，可见的 `Stop / Interrupt` 控件必须在 DOM 中处于 `disabled === false` 且键盘可达状态。
4. **空闲态零活跃流光**：当 `data-ol-agent-state` 切换为 `idle` 或 `done` 后，`BorderBeam` 活跃动画类必须在 `≤ 300ms` 内移除或停止合成动画，不得在静息态持续消耗 GPU。
5. **减弱动态效果降级**：在 `@media (prefers-reduced-motion: reduce)` 环境下，`ThinkingOrb` 与 `BorderBeam` 的旋转/高频脉动动画必须降级为静态高对比指示或低频柔缓状态色，且不丢失当前 AI 阶段辨识度。
6. **产物区不透明对比度**：所有 Artifact / Diff / Code 预览容器必须保持 `backdrop-filter: none` 的不透明表面，差异增删行同时带有语义颜色与符号/标签双通道编码（不单靠红绿区分，通过 Machado CVD 校验）。

---

## 一手参考

- [Google PAIR — People + AI Guidebook](https://pair.withgoogle.com/guidebook)
- [Anthropic Engineering — Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Linear — Linear for Agents](https://linear.app/agents)
- [Vercel AI SDK UI & AI Elements](https://ai-sdk.dev/elements)
- [`libraries.dev` — Thinking Orbs & Border Beam AI State Craft](https://libraries.dev/)
- [EU AI Act — Article 14: Human Oversight](https://artificialintelligenceact.eu/article/14/)
- [Jakob Nielsen — Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/)
