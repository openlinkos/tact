# OpenLinkOS 原子化人机界面规范（Atomic HIG）

## 唯一职责

本文档唯一负责定义 OpenLinkOS 原子化人机界面规范（Atomic HIG）的四层目录索引、单一职责拆分准则、五轴正交推导算法，作为人类工程师、AI 编码代理查阅全套规范的唯一总入口。

---

## 一、核心原则：为什么拒绝封闭产品分类

传统设计规范往往按"Web 管理后台 / 移动端 App / 营销官网 / 桌面客户端 / 浏览器插件"切分产品形态。这种分类在工程上是非正交的：

- 一个 AI 桌面悬浮命令条同时具有"微视口""系统悬浮层""键盘优先""工具效用""智能体异步执行"五重特征；
- 一个 IDE 侧边代码审查面板既不是独立桌面应用，也不是移动网页，却同时受窄容器宽度、嵌入式宿主边界、精细指针、运维操作意图约束；
- 一旦出现车载副屏、状态栏 Popover、监控大屏或混合现实浮窗，封闭产品列表立即失效，迫使团队不断打补丁、复制粘贴冲突规则。

**OpenLinkOS Atomic HIG 采用正交组合架构**：任何产品界面都不预设为某个封闭模板，而是由**五个相互正交、单一职责的语境轴（Context Axes）**在笛卡尔积空间中定位坐标，再机械推导到**视觉原子（Visual Atoms）**、**行为原子（Behavior Atoms）**、**组件微观契约（Component Micro-Specs）**。

---

## 二、单一职责铁律（Single-Responsibility Rule）

全套 HIG 目录强制执行不可妥协的文档拆分准则：

1. **一文一责（One File, One Indivisible Concern）**：每份规范文件仅拥有一个不可再分的正交关注点。任何文档的 H1 标题、文件名、职责声明均严禁将两个关注点捆绑在一起（禁止出现"与 / 和 / 及 / and / &"式双主题拼接）。
2. **引用不抄写（Reference, Never Duplicate）**：上层推导规则（`context/`、`compositions/`）与组件规范（`components/`）通过精确相对路径引用底层原子规范（`visual/`、`behavior/`），严禁复制粘贴底层公式或硬编码数字副本，消除跨文件漂移。
3. **不变量可机检（Machine-Verifiable Invariants）**：每份规范都必须落脚到可写入 Lint、Token 构建脚本、Playwright E2E 断言或 `axe-core` 无障碍树检查的量化契约。
4. **底层工程刚性约束**：全套规范统一服从 [`AGENTS.md`](../../AGENTS.md) 与 [`DESIGN.md`](../../DESIGN.md) 的工程底线：
   - **W3C DTCG `v2025.10`** 机读 Token 源（`packages/tokens/tokens/*.tokens.json`），OKLCH 感知色域叠加 Machado CVD 色觉障碍校验；
   - **Strict CSP（`style-src 'self'`、`script-src 'self'`）**：零 `<style>` 注入、零 JSX `style={{}}`、零 `setAttribute('style', ...)`、零 `light-dark()`、零 `dangerouslySetInnerHTML`，使用 `<OpenLinkOSCSPProvider disableStyleElements={true}>`、`data-*` 属性及 CSS 变量；
   - **技术栈**：React 19、无头无障碍原语 `@base-ui/react`、Tailwind v4。

---

## 三、四层原子架构总览

```mermaid
flowchart TD
    L1["第一层 · 语境坐标层 (docs/hig/context/)\n5 条正交语境轴定位界面所处物理、空间、输入、意图、范式坐标"]
    L2V["第二层 A · 视觉原子层 (docs/hig/visual/)\n9 个不可分视觉维度 + 根目录 DESIGN.md 机读契约"]
    L2B["第二层 B · 行为原子层 (docs/hig/behavior/)\n11 个不可分交互、空间锚定、高度稳定、无障碍、动效、语言行为维度"]
    L3["第三层 · 组件微观契约层 (docs/hig/components/)\n17 份组件微观 Spec + 62 项 Registry 全量组件清册"]
    L4["第四层 · 组合推导示例层 (docs/hig/compositions/)\n4 组由五轴机械推导生成的架构范例（非封闭分类）"]

    L1 -->|"推导空间、材质、密度、字阶参数"| L2V
    L1 -->|"推导热区、焦点、动效、反馈、范式约束"| L2B
    L2V -->|"组合视觉不变量"| L3
    L2B -->|"组合行为不变量"| L3
    L3 -->|"按五轴坐标实例化"| L4
    L1 -.->|"输入五元组坐标 (V, H, M, I, P)"| L4
```

### 3.1 第一层：语境轴（`context/`）

| 轴序 | 规范文件 | 单一职责 | 离散坐标值 |
| :--- | :--- | :--- | :--- |
| 轴一 | [`context/viewport.md`](./context/viewport.md) | 视口包络（可用空间尺寸分区） | `Micro` · `Compact` · `Medium` · `Expanded` · `Wall` |
| 轴二 | [`context/hosting.md`](./context/hosting.md) | 宿主形态（空间寄生关系） | `Standalone` · `Embedded` · `Overlay` |
| 轴三 | [`context/modality.md`](./context/modality.md) | 输入模态（主次交互设备通道） | `Fine Pointer` · `Coarse Touch` · `Keyboard` · `Voice` |
| 轴四 | [`context/intent.md`](./context/intent.md) | 用户意图（任务目标与信噪比预算） | `Narrative` · `Operational` · `Utility` |
| 轴五 | [`context/paradigm.md`](./context/paradigm.md) | 交互范式（系统执行确定性模型） | `Deterministic` · `Agentic` |

### 3.2 第二层 A：视觉原子（`visual/`）

| 规范文件 | 单一职责 |
| :--- | :--- |
| [`visual/color.md`](./visual/color.md) | OKLCH 色域、10 阶功能色、零色偏 Gray-Alpha、外科钴蓝（`#006bfc`）6 宝石 2% 预算、WCAG 2.2 AA / Machado CVD |
| [`visual/surface.md`](./visual/surface.md) | 纯碳暗底（`#121212`–`#2a2a2a`）、纯瓷浅底（`#f6f6f6`–`#ffffff`）零色偏双极明度阶梯、无边哑光舞台与双倒角光学井 |
| [`visual/material.md`](./visual/material.md) | 不透明内容面 vs 半透浮层液态玻璃分层红线、禁止玻璃叠玻璃、`prefers-reduced-transparency` 回退 |
| [`visual/elevation.md`](./visual/elevation.md) | 单光源 5 层顶光硬件倒角内阴影（取代 1px 粗框）、检视器/浮层投影、强制色显式边界回退 |
| [`visual/shape.md`](./visual/shape.md) | 4px 圆角阶梯、同心圆角减法定律、几何轮廓锁定、双层展柜圆角几何 |
| [`visual/grid.md`](./visual/grid.md) | 4px/8px 基线网格、`@container` 容器查询栅格、页面框架行宽约束 |
| [`visual/spacing.md`](./visual/spacing.md) | 内外距定律、高对比边缘测距、禁用双硬分割、2:1 按钮呼吸比、9px 宏观 / 6–8px 微观模糊法体检 |
| [`visual/typography.md`](./visual/typography.md) | 三杠杆层级、逆向字距行高、Geist 字体族、`tabular-nums`、`text-wrap`、W3C CLREQ 中文排版规则 |
| [`visual/optics.md`](./visual/optics.md) | 视觉重量外锚排序、图标降权、三角形质心偏移、圆方面积补偿、Cap-Height 居中、悬挂标点 |

机读汇总入口：[`../../DESIGN.md`](../../DESIGN.md)（通过 `npx @google/design.md lint` 校验）。

### 3.3 第二层 B：行为原子（`behavior/`）

| 规范文件 | 单一职责 |
| :--- | :--- |
| [`behavior/motion.md`](./behavior/motion.md) | 操作频率动效过滤器、时长上限、缓动禁区、无过冲弹簧物理、合成层可中断过渡、源点缩放 |
| [`behavior/placement.md`](./behavior/placement.md) | 浮层空间定位理论（容器内聚亲和、余量避缝翻转、1px 方向箭头视觉系留、动作比例律、选位论证契约） |
| [`behavior/stability.md`](./behavior/stability.md) | 空间高度稳定定律（Tier A 固定舞台、Tier B Grid `1 / 1` 同格占位 `\|ΔY\| === 0px`、Tier C 预留槽位局部滚动） |
| [`behavior/states.md`](./behavior/states.md) | 十态交互状态机契约、状态切换零布局抖动不变量 |
| [`behavior/focus.md`](./behavior/focus.md) | `:focus-visible`、Roving Tabindex、模态焦点陷阱、关闭焦点恢复、溢出裁切防护、Escape 栈 |
| [`behavior/hit-target.md`](./behavior/hit-target.md) | 24px 精细指针 / 44px 触控热区、零死区规则、`hover: hover` 隔离、预测三角锥 |
| [`behavior/feedback.md`](./behavior/feedback.md) | Nielsen 0.1s/1s/10s 响应阈值、逐级反馈阶梯、持久化保存状态契约 |
| [`behavior/semantics.md`](./behavior/semantics.md) | 原生 HTML / WAI-ARIA 角色边界、地标区、Live Region、装饰层隐藏、标题大纲 |
| [`behavior/preferences.md`](./behavior/preferences.md) | 系统无障碍偏好媒体查询契约、`rAF` 自动休眠、零 `light-dark()` 模式级联 |
| [`behavior/directionality.md`](./behavior/directionality.md) | LTR / RTL 逻辑属性、方向性图标镜像判定、键盘方向反转、负 `scrollLeft` 兼容 |
| [`behavior/copy.md`](./behavior/copy.md) | 动词优先按钮文案、排障式报错结构、空态引导、危险确认对象指名、中英双语对等 |

### 3.4 第三层：组件微观契约（`components/`）

| 规范文件 | 单一职责 |
| :--- | :--- |
| [`components/inventory.md`](./components/inventory.md) | OpenLinkOS v5 三层 62 项 Registry 组件全量清册与 `beacon/frontend` 生产映射 |
| [`components/tabs.md`](./components/tabs.md) | 页内面板切换下划线标签栏（`role="tablist"` + `stabilizeHeight` 垂直零跳动） |
| [`components/segmented-control.md`](./components/segmented-control.md) | 2–5 项互斥视图切换全胶囊分段控制器（`role="radiogroup"`） |
| [`components/nav-tabs.md`](./components/nav-tabs.md) | 路由级横向导航栏（`<nav><a aria-current="page">`） |
| [`components/button.md`](./components/button.md) | 全胶囊动作触发按钮全变体层级（含 `subtle` / `tinted`）与光学微调 |
| [`components/input.md`](./components/input.md) | 单行 / 多行凹陷井文本输入控件、`FormField` 预留槽与 `InputGroup` |
| [`components/slider.md`](./components/slider.md) | 无边框 32px 硬件填充滑块（`ScrubSlider`）SVG 严格 CSP 几何填充、刻度标尺与指针捕获 |
| [`components/spring-curve.md`](./components/spring-curve.md) | `DialKit` 风格阻尼谐振弹簧阶跃响应 SVG 曲线器（`Time` / `Physics` 双模式与过冲边界） |
| [`components/dialog.md`](./components/dialog.md) | 模态对话框与高危确认 `AlertDialog` |
| [`components/overlay-panel.md`](./components/overlay-panel.md) | 悬浮 HUD、Command Palette、空间锚定 `Popover` 硬件浮层面板 |
| [`components/data-table.md`](./components/data-table.md) | 高密度运营数据表格（不透明纯碳/纯瓷平面、等宽右对齐数值、键盘行交互） |
| [`components/thinking-orb.md`](./components/thinking-orb.md) | HiDPI Canvas 2D 纯白/银灰单色默认 9 态开源 AI 粒子光学球（超越 `libraries.dev` 付费墙） |
| [`components/border-beam.md`](./components/border-beam.md) | 受限作用域 1px 珠光银彗尾活跃边缘流光（`rotate`/`pulse` × `glow`/`dither`/`mono`） |
| [`components/liquid-gooey.md`](./components/liquid-gooey.md) | SVG `feGaussianBlur` + `feColorMatrix` 黑曜银单色流体元球融合指示器 |
| [`components/metal-ring.md`](./components/metal-ring.md) | HiDPI Canvas 2D 发丝级各向异性拉丝钛银金属高光环 |
| [`components/voice-wave.md`](./components/voice-wave.md) | HiDPI Canvas 2D / Web Audio 无彩银白多阶谐波语音波形与径向声环 |
| [`components/image-reveal.md`](./components/image-reveal.md) | HiDPI Canvas 2D 单色银盐像素矩阵渐进显影容器 |

### 3.5 第四层：组合推导示例（`compositions/`）

> [!NOTE]
> 以下四份文档仅为**五轴推导算法的验证范例**，绝非封闭的产品形态清单。任何未被列举的产品形态（例如 IDE 嵌入式 AI 侧栏、车载中控状态栏、浏览器插件凭证弹窗、4K 监控大屏）均应按第四节算法实时推导，无需新增新产品大类。

| 示例文件 | 五轴坐标 `(Viewport, Hosting, Modality, Intent, Paradigm)` | 验证目标 |
| :--- | :--- | :--- |
| [`compositions/workbench.md`](./compositions/workbench.md) | `Expanded × Standalone × Keyboard+FinePointer × Operational × Deterministic` | 生产运维工作台（以 `beacon/frontend` 为真实施工对照） |
| [`compositions/overlay-hud.md`](./compositions/overlay-hud.md) | `Micro × Overlay × Keyboard × Utility × Agentic` | 系统级 AI 悬浮命令条 / Spotlight HUD |
| [`compositions/showcase-gallery.md`](./compositions/showcase-gallery.md) | `Expanded/Compact × Standalone × FinePointer/CoarseTouch × Narrative × Deterministic` | 双极画廊交互展厅（超越 `libraries.dev`） |
| [`compositions/mobile-ops.md`](./compositions/mobile-ops.md) | `Compact × Standalone × CoarseTouch × Operational × Deterministic` | 移动端单手运维终端 |

---

## 四、五轴正交推导算法（5-Axis Derivation Algorithm）

设计任何界面或屏幕切片前，人类工程师与 AI 编码代理必须按以下 **6 步确定性算法**完成推导，禁止凭直觉拼凑样式：

### Step 1：声明五轴坐标元组

将目标界面的每一个独立工作区域（同一应用内不同区域可拥有不同坐标，例如工作台主体是 `Expanded × Standalone × Operational × Deterministic`，唤起的命令面板则是 `Micro × Overlay × Keyboard × Utility × Agentic`）标注为五元组：

```text
Context = (V: Viewport, H: Hosting, M: ModalitySet, I: Intent, P: Paradigm)
```

- `V ∈ {Micro, Compact, Medium, Expanded, Wall}`（允许响应式区间，如 `Expanded/Compact`，通过 `@container` 连续切换）；
- `H ∈ {Standalone, Embedded, Overlay}`（单一值）；
- `M ⊆ {Fine Pointer, Coarse Touch, Keyboard, Voice}`（非空集合，声明**主模态**与**兼容次模态**）；
- `I ∈ {Narrative, Operational, Utility}`（单一主意图；严禁在同一首屏混合两种相互抵触的密度与色彩预算）；
- `P ∈ {Deterministic, Agentic}`（声明区域内核心工作流属于确定性直接操控还是异步智能体协作）。

### Step 2：按优先级求交集与冲突消解

五条轴在绝大多数维度上完全正交；当两条轴同时对某一视觉或行为原子提出下限/上限约束时，强制按以下**安全收紧优先级（Constraint Tightening Order）**裁决，绝不妥协无障碍与阅读底线：

1. **系统无障碍偏好优先（`behavior/preferences.md`）**：`prefers-reduced-motion`、`prefers-reduced-transparency`、`prefers-contrast`、`forced-colors` 无条件覆盖一切视觉与动效推导。
2. **输入人因取最宽热区（`context/modality.md`）**：若 `M` 包含 `Coarse Touch`，热区下限锁定 `44×44px`，输入框字号下限锁定 `16px`，所有 `:hover` 必须包裹在 `@media (hover: hover)` 内；若同时包含 `Keyboard`，完整键盘导航与 `:focus-visible` 不得因触控形态删减。
3. **材质按宿主与功能层隔离（`context/hosting.md` × `visual/material.md`）**：`Overlay` 宿主优先获得 `L3/L4` 光学液态玻璃预算；`Standalone` 与 `Embedded` 的内容承载区强制锁定 `L1/L2` 不透明表面；任何情况下严禁玻璃叠玻璃。
4. **信噪比与色彩预算按意图收紧（`context/intent.md` × `visual/color.md`）**：`Operational` 与 `Utility` 严格执行中性 Chrome 与单主焦点预算；`Narrative` 可提高留白比例与引入受限暗室展柜（Optical Chamber），但依然严禁全屏发光极光污染背景。
5. **空间布局按视口包络折叠（`context/viewport.md` × `visual/grid.md`）**：优先使用容器查询 `@container` 在 `Micro / Compact / Medium / Expanded / Wall` 间自动重排，而不是写死设备型号判断。
6. **执行生命周期按范式附加状态轨道（`context/paradigm.md` × `behavior/feedback.md`）**：当 `P = Agentic` 时，在确定性基础组件之上挂载五阶段执行轨道（Intent → Execution → Artifact → HITL Approval → Interrupt/Steer），并强制遵循风险分级审批与中途中断机制。

### Step 3：生成推导清单（Derivation Sheet）

按上述步骤输出以下 8 项确定性约束表，然后才允许进入布局与编码：

| 推导槽位 | 责任语境轴 | 目标原子规范 |
| :--- | :--- | :--- |
| 窗口框架、列数拓扑与垂直稳定 | `Viewport` + `Hosting` | [`visual/grid.md`](./visual/grid.md) · [`visual/spacing.md`](./visual/spacing.md) · [`behavior/stability.md`](./behavior/stability.md) |
| 表面阶梯与材质预算 | `Hosting` + `Intent` | [`visual/surface.md`](./visual/surface.md) · [`visual/material.md`](./visual/material.md) · [`visual/elevation.md`](./visual/elevation.md) |
| 色彩焦点预算与暗室边界 | `Intent` + `Paradigm` | [`visual/color.md`](./visual/color.md) · [`visual/optics.md`](./visual/optics.md) |
| 排版字阶、行宽与密度 | `Viewport` + `Intent` | [`visual/typography.md`](./visual/typography.md) · [`visual/shape.md`](./visual/shape.md) |
| 触控热区、焦点、指针与浮层锚定 | `Modality` + `Hosting` | [`behavior/hit-target.md`](./behavior/hit-target.md) · [`behavior/focus.md`](./behavior/focus.md) · [`behavior/placement.md`](./behavior/placement.md) |
| 动效频率阈值与进出场 | `Hosting` + `Modality` + `Intent` | [`behavior/motion.md`](./behavior/motion.md) · [`behavior/preferences.md`](./behavior/preferences.md) |
| 响应反馈、AI 状态与文案 | `Paradigm` + `Intent` | [`behavior/feedback.md`](./behavior/feedback.md) · [`behavior/copy.md`](./behavior/copy.md) |
| 语义角色与组件选型 | 全部 5 轴 | [`behavior/semantics.md`](./behavior/semantics.md) · [`components/inventory.md`](./components/inventory.md) |

---

## 五、消费协议：人类工程师与 AI 编码代理工作流

### 5.1 人类工程师阅读路径

1. **启动新页面或新子系统**：先读本文件第四节确定 5 轴坐标 → 查对应 5 份 `context/*.md` → 查阅最接近的 `compositions/*.md` 核对推导方法。
2. **调整令牌或视觉微调**：直接读取对应 `visual/*.md`（例如改卡片阴影只查 `visual/elevation.md`，改中文行高只查 `visual/typography.md`）。
3. **开发或改造组件**：先读目标 `components/*.md` 的微观契约，再按其"依赖原子规范"精确追溯 `visual/*.md` 与 `behavior/*.md`。

### 5.2 AI 编码代理消费协议（Context-Minimal Retrieval）

OpenLinkOS Atomic HIG 专为有限上下文窗口的 AI 编码代理（Claude Code、Cursor、Codex、Antigravity）优化，执行**最小按需加载（Minimal-Hop Retrieval）**：

1. **入口预加载**：先读取仓库根级 [`DESIGN.md`](../../DESIGN.md) 获取全局 Token 摘要与红线。
2. **定位坐标**：根据任务需求确定 5 轴坐标 `(V, H, M, I, P)`，仅读取与本次变更强相关的 `context/*.md` 文件。
3. **锁定组件契约**：仅加载即将实现的 `components/<name>.md`，按其列出的依赖链接按需拉取原子规范，**无需把全部 47 份文档一次性塞进上下文**。
4. **交付前自检**：逐条核对所读规范中的 `## 可机检不变量`，并运行 [`AGENTS.md`](../../AGENTS.md) 规定的 `pnpm lint`、`pnpm -r build`、`pnpm test` 及严格 CSP 校验。

---

## 六、与现有项目文档的关系

- [`../../DESIGN.md`](../../DESIGN.md)：根级面向机器与 AI 的紧凑设计契约，聚合本规范的核心 Token 与红线。
- [`../methodology/optical-design-methodology.zh-CN.md`](../methodology/optical-design-methodology.zh-CN.md)：OpenLinkOS 物理光学、同心圆角、GPU 合成管线数学推导原理详述。
- [`../architecture.md`](../architecture.md)：Monorepo 包结构与构建产物说明。
- [`../csp-and-accessibility.md`](../csp-and-accessibility.md)：Strict CSP（`style-src 'self'`）与 WCAG 2.2 AA / Machado CVD 工程实现契约。
