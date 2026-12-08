# 语境轴四：用户意图（User Intent）

## 唯一职责

本文档唯一负责定义用户意图（User Intent）这一独立语境轴，规范界面按用户核心认知目标划分为 `Narrative`、`Operational`、`Utility` 三档时的信息密度、色彩预算、负空间比例、视觉克制度推导规则。

---

## 第一性原理

1. **认知目标决定信噪比预算（Signal-to-Noise Budget）**：同样运行在 `Expanded × Standalone × Fine Pointer` 上的两个页面——一个是面向潜在开发者的组件展厅首页，另一个是值班工程师排查线上 P0 故障的监控工作台——视觉张力截然不同。原因不在于屏幕尺寸，而在于**用户意图不同**：
   - 探索、理解、建立产品信任的 `Narrative` 界面需要**奢侈负空间、强单向阅读叙事、高质感展品焦点**；
   - 长时间高负荷筛选、对比、编排、审计的 `Operational` 界面需要**极度冷静的中性表面、高信息密度、零装饰干扰、一目了然的状态色编码**；
   - 中断主工作流、耗时 2–15 秒即走即忘的 `Utility` 界面需要**极简任务漏斗、零营销废话、开箱直达输入与确认动作**。
2. **GitHub Primer 品牌面与产品面分轨公理**：顶级设计系统绝不允许品牌展示页的视觉表现力反向污染日常工具界面。在 OpenLinkOS 中，**光学液态玻璃折射、暗室展柜、流光边缘（`BorderBeam`）、9 态 AI 光学球（`ThinkingOrb`）**必须受本轴严格管辖——展厅可在受控暗室展柜内展示光学工艺上限，而运营工作台必须坚守线性高信噪比工程秩序。
3. **单一主焦点法则（Single Focal Point via Blur Test）**：无论属于哪一种用户意图，施加 `9px` 高斯模糊后，单一首屏工作区都只允许出现 **1 个最高饱和度的 Primary CTA / 主视觉焦点**（见 [`../visual/spacing.md`](../visual/spacing.md) 与 [`../visual/color.md`](../visual/color.md)）。意图轴改变的是"负空间比例与展品表现预算"，**绝不放宽色彩滥用与焦点竞争的红线**。
4. **反 AI 垃圾风（Post-AI-Slop Discipline）**：2025–2026 年的现代高质感美学以 `libraries.dev`、Linear、Vercel Geist 为坐标——即使在 `Narrative` 展示意图下，也坚持**哑光极静画布（暗房 `#090a0d` / 瓷白 `#f6f7f9`）**，把所有光影锁死在受控展柜（Optical Chamber）内部，彻底告别全屏蓝紫极光雾、漂浮微尘粒子、满屏发光边框与重复参数配置盒。

---

## 坐标取值

| 坐标值 | 核心认知目标 | 典型停留时长与访问频率 | 典型界面实例（仅作例证，非封闭清单） | 美学与信噪比基调 |
| :--- | :--- | :--- | :--- | :--- |
| **`Narrative`** | 认知建立、审美体验、概念阅读、能力展示、决策转化 | 低频浏览；分钟级线性阅读或沉浸式把玩 | 产品官网、双极组件交互画廊（Showcase）、设计方法论文档、版本发布说明、案例研究 | **画廊级负空间 + 暗室展柜焦点**：宽阔留白、单向阅读动线、极轻顶栏、光影锁在展品内部 |
| **`Operational`** | 高频检索、批量操作、监控排障、配置审计、代码/数据生产 | 高频重度使用；每日数小时持续停留 | 运维监控台（Beacon Monitors / Alerts）、密钥管理库（Vault）、代码/工单工作台、权限审计控制台 | **冷静高信噪比工程风**：中性低噪 Chrome、高数据密度、紧凑表行、色彩严格只编码业务状态与唯一主操作 |
| **`Utility`** | 瞬时完成单一原子目标，完成后立刻回到原任务 | 高频碎片化；每次停留 **2–15 秒** | Spotlight / Command Palette、快捷 AI 浮窗、登录 / 2FA 认证页、浏览器扩展凭证填充、系统快捷开关面板 | **零废话任务漏斗**：单焦点输入即用、隐藏一切非必要导航与次级配置、极速完成与退场 |

---

## 推导规则

| 目标原子规范 | `Narrative` | `Operational` | `Utility` |
| :--- | :--- | :--- | :--- |
| **[`../visual/color.md`](../visual/color.md)** | 首屏严格锁定 **1 个**实心主色 CTA（参考 `libraries.dev` 手术刀式焦点）；所有次级导航、筛选胶囊保持中性灰；双极（Light/Dark）均严控无满屏极光色雾 | **色彩仅编码语义状态（Normal/Warning/Danger/Info）与唯一主操作**；所有顶栏开关、侧栏、分段控件选中态在浅/暗双模式下全部保持**中性阶梯表面**，杜绝暗色亮蓝胶囊泛滥 | 主交互确认或活跃 AI 执行态独享强调色；输入槽与候选列表维持纯粹高对比中性阶梯，消除视觉分心 |
| **[`../visual/surface.md`](../visual/surface.md)** | 暗房哑光画布 `#090a0d`（或瓷白 `#f6f7f9`）搭配同心双层暗室展柜（内室 `#070708`），令展品光学细节在极静基底中凸显 | 严格三阶实色不透明平面（`L0` 画布 → `L1` 凹槽/侧栏 → `L2` 卡片/表格），严格守住浅色 `≤ 7%` / 暗色 `≤ 12%` HSB 明度差 | 聚焦单一主容器（独立卡片或 `Overlay` 悬浮窗），消灭冗余外层嵌套框线 |
| **[`../visual/material.md`](../visual/material.md)** | 仅在独立光学演示展柜、悬浮导航岛与交互 Playground 展品内部展现 Liquid Glass 物理极限；正文说明卡片依然保持实色不透明 | 严格执行 Apple WWDC25 铁律：**工作台 95% 面积（卡片、表格、表单、日志）100% 不透明实色**；仅 Command Palette、Popover、Dialog 等浮层使用 `L3/L4` 玻璃 | 若处于 `Hosting = Overlay`，主面板直接采用 `L3/L4` 光学液态玻璃；若处于 `Standalone`（如登录/2FA），核心认证卡使用高对比干净实色平面 |
| **[`../visual/spacing.md`](../visual/spacing.md)** | 宽松画廊节奏（大区块间隔 `64–120px`）；顶栏极轻无冗余工具盒；Hero 按钮收敛为 `1 主 + 1 次` | 紧凑高效节奏（支持 `Compact / Comfortable` 密度档位）；严格遵守 `outer_padding >= inner_gap` 与禁双硬分割，把屏幕面积留给真实数据 | 紧凑聚焦间距，零装饰性大留白，保证输入、候选结果、提交按钮在单屏内零滚动直达 |
| **[`../visual/typography.md`](../visual/typography.md)** | 完整启用大字号 Display 标题阶梯（收紧字距 `-0.02em ~ -0.03em`、行高 `1.05–1.2`）与 `text-wrap: balance`；中英双语遵循 W3C CLREQ | 抑制超大营销字号；页面标题紧凑实用（`20–24px`）；全量数据、延迟、时间、徽章强制 `tabular-nums`；优先 `500–600` 字重防汉字糊团 | 清晰单行标题或占位提示直入主题，表单与命令输入框具备高辨识字阶与等宽快捷键标记 |
| **[`../behavior/motion.md`](../behavior/motion.md)** | 允许在展品内部与首次入场呈现克制的高品质物理微动效（依然遵守 `< 300ms` 上限与 `prefers-reduced-motion` 回退） | **操作频率过滤器最高优先级**：所有高频切换（Tab、筛选、排序、侧栏折叠、主题切换）趋近 `0ms` 或 `≤ 160ms ease-out`，严禁炫技弹跳 | **速度即体验**：唤起与确认反馈 `0ms–120ms` 瞬达，绝不用装饰动画拖慢 3 秒完成的微任务 |
| **[`../behavior/copy.md`](../behavior/copy.md)** | 精准、克制、有信息密度的产品叙事，杜绝空洞营销形容词堆砌与满屏 Emoji | 动词优先、去冗余、高信息密度标签；报错必含"原因 + 修复动作"；危险操作确认指名具体目标资源 | 极简命令式短标签（1–3 词）与明确快捷键提示，禁止长段说明文字 |
| **[`../components/border-beam.md`](../components/border-beam.md) / [`../components/thinking-orb.md`](../components/thinking-orb.md)** | 可在交互展厅暗室展柜与开放 Playground 中作为独立光学展品呈现全部参数与状态 | **严格禁用于静态内容卡片与常规工具栏**；仅在工作台存在明确 `Agentic` 活跃任务时，局部挂载于 AI 输入框或运行状态槽 | 仅当 `Paradigm = Agentic`（如 AI 悬浮命令条）时作为活跃运行信号使用；确定性登录/快捷面板禁用纯装饰流光 |

---

## 防范红线（Do / Don't）

| 维度 | Do（强制遵循） | Don't（严禁踩踏） |
| :--- | :--- | :--- |
| **品牌与产品边界** | 严格区分 `Narrative` 展厅与 `Operational` 工作台：展品光学特效锁在暗室展柜内，日常工作台保持中性哑光克制 | 把官网 Hero 的极光背景、3D 宝石球、流光边框搬进运维后台或登录表单，制造廉价视觉噪音 |
| **首屏焦点纪律** | 无论何种意图，9px 模糊法检查下首屏高饱和强调色焦点收敛为 **1 处**主动作 | 在顶栏同时点亮密度切换、语言切换、主题切换、次级 Tab 与主按钮 5–6 块亮蓝发光胶囊 |
| **顶栏轻量化** | `Narrative` 顶栏收敛为 `Logo + 核心导航 + ⌘K + 单一外观入口`；`Utility` 视需要完全省略全局顶栏 | 在展厅首屏同时堆砌顶栏配置控件与右侧重复的"参数配置盒"，迫使用户在两处做同一配置 |
| **真实数据与密度** | `Operational` 页面默认优先呈现真实高频信息与快捷筛选，次级元信息通过渐进披露（抽屉/Popover）展开 | 用营销型超大留白卡片包装监控指标，导致一屏只能看 2 条告警 |
| **任务漏斗纯粹度** | `Utility` 界面聚焦唯一输入/确认链路，提供清晰单一完成或取消出口 | 在登录页、2FA 验证框或 Command Palette 里塞入产品宣传轮播、无关公告横幅或复杂多级菜单 |

---

## 可机检不变量

1. **首屏主色焦点数上限（Blur Test Budget）**：对任意标定 `data-ol-intent="narrative"`、`operational` 或 `utility` 的首屏截图施加 `9px` 高斯模糊后，高饱和强调色（Accent Solid）独立视觉焦点块数量在主视口内必须 `<= 1`（纯语义告警态如 `Danger` 实时宕机徽章按独立语义状态审计，不与 CTA 竞争）。
2. **中性默认 Chrome 校验**：在 `data-ol-intent="operational"` 页面中，顶栏工具按钮、`SegmentedControl` 选中滑块、侧栏非主 CTA 导航项不得使用实心高饱和 `--ol-color-accent-solid` 作为背景填充。
3. **非展柜零流光门禁**：在 `data-ol-intent="operational"` 且非 `Agentic` 活跃运行态的 DOM 区域内，不得渲染 `BorderBeam` 或全屏极光动画层。
4. **Hero CTA 数量约束**：在 `data-ol-intent="narrative"` 的首屏 Hero 操作组中，高权重操作按钮数量不超过 `2` 个（严格 `1 Primary + 最多 1 Secondary`）。
5. **Utility 单屏无滚动可达性**：在标准 `Viewport` 下的 `data-ol-intent="utility"` 核心容器（如登录表单、2FA 验证、命令浮窗），其主输入框与主提交按钮必须在首屏初始视口内 100% 可见，无需垂直滚动即可操作。

---

## 一手参考

- [GitHub Primer — Product UI vs Brand UI Architecture](https://primer.style/)
- [Linear — Interface Design & LCH Theme Philosophy](https://linear.app/)
- [Vercel Geist Design System](https://vercel.com/geist)
- [Shopify Polaris — Information Architecture & Content](https://polaris.shopify.com/)
- [Luke Wroblewski — Evaluating User Interfaces with the Squint Test](https://www.lukew.com/ff/2013/evaluating-user-interfaces-with-the-squint-test)
- [Anthony Hobday — Visual Design Rules You Can Safely Follow Every Time](https://anthonyhobday.com/sideprojects/saferules/)
- [`libraries.dev` — Darkroom Gallery Craft Reference](https://libraries.dev/)
