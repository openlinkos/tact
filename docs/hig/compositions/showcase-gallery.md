# 推导示例：双极交互画廊（Dual-Polarity Showcase Gallery）

> [!NOTE]
> **非封闭分类声明**：本文档不是固定的"官网产品大类"，而是 [`../README.md`](../README.md) 五轴正交推导算法在"响应式宽/窄视口 + 独立宿主 + 键鼠/触控双模态 + 叙事展示意图 + 确定性直接操控"交点上的推导验证。它为 OpenLinkOS `apps/showcase` 提供超越 `libraries.dev` 的系统级交互展厅蓝图。

## 唯一职责

本文档作为五轴正交推导算法的实证范例，唯一负责演示坐标元组 `(Expanded/Compact, Standalone, FinePointer/CoarseTouch, Narrative, Deterministic)` 如何机械推导出超越 `libraries.dev` 的双极开放交互展厅架构（非封闭产品分类）。

---

## 一、输入坐标元组

| 语境轴 | 坐标取值 | 规范引用 | 本例语境说明 |
| :--- | :--- | :--- | :--- |
| **Viewport Envelope** | `Expanded`（桌面主画廊 `1200–1600px`）↔ `Compact`（移动浏览 `< 600px`） | [`../context/viewport.md`](../context/viewport.md) | 通过 `@container` 与顶层断点在宽幅展厅与移动单列之间无缝重排 |
| **Hosting Mode** | `Standalone` | [`../context/hosting.md`](../context/hosting.md) | 独立公开文档与组件交互展厅网站 |
| **Input Modality** | `Fine Pointer` + `Coarse Touch` + `Keyboard` | [`../context/modality.md`](../context/modality.md) | 桌面端精细调参与快捷键浏览，移动端自动满足 `44px` 触控热区与防缩放 |
| **User Intent** | `Narrative` | [`../context/intent.md`](../context/intent.md) | 建立美学信任、展示光学工艺与组件完整度、提供零门槛人类与 AI 消费入口 |
| **Interaction Paradigm** | `Deterministic` | [`../context/paradigm.md`](../context/paradigm.md) | 确定性实时参数滑块、状态预览、源码同步与一键复制 Prompt 闭环 |

---

## 二、机械推导矩阵（5 轴 → 视觉与行为原子）

| 推导槽位 | 驱动轴 | 推导结果 | 引用原子规范 |
| :--- | :--- | :--- | :--- |
| **双极画廊基底（超越 `libraries.dev` 单暗色）** | `Standalone` + `Narrative` | **暗房画廊 Dark（`#090a0d` 纯哑光近黑画布）** + **瓷白画廊 Light（`#f6f7f9` 净白阶梯画布）**双极满分。**彻底移除全屏蓝雾极光与飘浮微尘粒子**，保证背景极致沉静，让展品自身光学细节成为视觉焦点 | [`../visual/surface.md`](../visual/surface.md) · [`../visual/color.md`](../visual/color.md) |
| **暗室光学展柜（Optical Chamber）** | `Narrative` + `Standalone` | 每个 AI 光学或组件展品安放于**同心双层展柜**：外层 `1px` 半透细边 + `10px` 哑光边框槽 → 内嵌暗室舞台（Dark `#070708` / Light `#ffffff` 净白舞台，满足 `R_inner = R_outer - 10px`）。所有流光、折射、光球严格锁在展柜内室，绝不外溢污染整页 | [`../visual/shape.md`](../visual/shape.md) · [`../visual/material.md`](../visual/material.md) · [`../visual/elevation.md`](../visual/elevation.md) |
| **手术刀级色彩焦点预算** | `Narrative` | 首屏全视口严格只保留 **1 个**实心强调色 Primary CTA（如"浏览组件库"）+ 最多 1 个中性 Secondary CTA（如"一键接入 Agent"）；顶栏导航、筛选胶囊激活态、GitHub 星标全部采用中性阶梯灰；**彻底移除首屏右侧重复的"参数配置盒"** | [`../visual/color.md`](../visual/color.md) · [`../visual/spacing.md`](../visual/spacing.md) |
| **奢侈负空间与极轻顶栏** | `Narrative` + `Expanded/Compact` | 顶栏无厚重底框，收敛为 **`Logo + 4–5 轻导航 + ⌘K 搜索 + 1 个 Appearance Popover`**（统一收纳 Light/Dark、6 宝石 Accent、Density、EN/zh-CN，消灭顶栏三四块发光胶囊）；Hero 与展品区之间保持宽阔呼吸留白；`Compact` 下顶栏折叠为轻量抽屉 | [`../visual/grid.md`](../visual/grid.md) · [`../visual/spacing.md`](../visual/spacing.md) |
| **双语 Display 排版** | `Narrative` + `Expanded/Compact` | 大字号 Display 主标题收紧字距（英文 `-0.025em`，中文 `:lang(zh)` `0em` 防撑破标点）与行高（`1.08–1.18`），必启 `text-wrap: balance` 根治中文标题孤字；正文行长锁定 `60–72ch` + `text-wrap: pretty` | [`../visual/typography.md`](../visual/typography.md) · [`../visual/optics.md`](../visual/optics.md) |
| **开放实时 Playground 人因** | `Fine Pointer/Coarse Touch` + `Deterministic` | 参数滑块、状态切换与 `Preview | Install | Code` 实时联动（`< 16ms` 帧内响应，零付费墙）；在 `Coarse Touch` 下所有滑块拇指与切换按钮自动扩展至 `≥ 44×44px` 且输入控件字号 `≥ 16px`，全部 `:hover` 隔离在 `@media (hover: hover)` 内 | [`../behavior/hit-target.md`](../behavior/hit-target.md) · [`../behavior/motion.md`](../behavior/motion.md) · [`../behavior/states.md`](../behavior/states.md) |
| **面向人类与 Coding Agent 双分发** | `Narrative` + `Deterministic` | 每个组件详情页标配：`Preview | Install` 切换、实时参数调节器、同步更新的 JSX 源码块、`shadcn` CLI 命令、以及**免费开放的一键 `Copy Prompt for Agent`**（自动打包组件安装路径、Token 约束与对应 `docs/hig/components/*.md` 规则链接） | [`../behavior/copy.md`](../behavior/copy.md) · [`../components/inventory.md`](../components/inventory.md) |

---

## 三、空间骨架与超越 `libraries.dev` 的关键差异

```mermaid
flowchart TD
    HDR["极轻吸顶顶栏 (无重底框 · 0 发光蓝斑)\nLogo · 4-5 NavTabs · ⌘K · [Appearance Popover: Light/Dark · Accent · Density · EN/中文]"]
    HERO["Hero 叙事区 (哑光暗房 #090a0d / 瓷白 #f6f7f9 · 零全屏极光)\nH1 Display (text-wrap: balance) + 克制 Lead (≤ 65ch)\nCTA 组: [唯一 Primary 实色按钮] + [中性 Secondary 按钮]"]
    BENTO["双层同心暗室展柜阵列 (3 列 Expanded → 1 列 Compact)\n展柜 1: ThinkingOrb (9 态全开源)\n展柜 2: BorderBeam (活跃态演示)\n展柜 3: 三语义标签栏 (Tabs / Segmented / NavTabs)\n展柜 4: Liquid Glass Overlay HUD\n展柜 5: 生产级 DataTable + Living Slice"]
    DETAIL["单组件开放交互实验室 (100% MIT 免费 · 零付费墙)\n左侧微型图标目录 | 中央暗室 Live Preview + Preview/Install/Code | 右侧实时调参 + 一键 Copy Prompt for Agent"]

    HDR --> HERO --> BENTO --> DETAIL
```

### 对标 `libraries.dev` 的四维系统级超越

1. **完整生产地基 + AI 光学灵魂二合一**：不仅展示 `ThinkingOrb`、`BorderBeam` 等光学微交互件，更把全部 **45+ `@base-ui/react` 生产原语**（[`../components/inventory.md`](../components/inventory.md)）与 3 套真实高密度业务切片（Auth/2FA、Operations Workbench、Settings）同台开放展示。
2. **双极性（Light / Dark）同等高级感**：补齐 `libraries.dev` 缺失的浅色瓷白画廊模式，两套模式均严格通过 9px 模糊法、容器明度差上限（浅 `≤ 7%` / 暗 `≤ 12%`）与 WCAG 2.2 AA / Machado CVD 校验。
3. **100% MIT 开源零付费墙**：所有 9 态 AI 思考球、全量调参滑块、`registry.json`、`DESIGN.md` 与 `Copy Prompt for Agent` 全部开放，零 Pro 锁。
4. **原生中英双语（W3C CLREQ）**：英文与简体中文拥有完整对等的排版、微文案与文档覆盖，无机器直译腔与孤字断行。

---

## 四、组件微观契约映射

- 顶栏路由导航：[`../components/nav-tabs.md`](../components/nav-tabs.md)（`<nav><a aria-current="page">`，桌面 Priority+ `More`）。
- 展品 `Preview | Install | Code` 面板切换：[`../components/tabs.md`](../components/tabs.md)（无字重抖动 + GPU 合成下划线）。
- 展厅分类筛选（`All / Primitives / AI Optical / Slices`）与暗房/瓷白预览切换：[`../components/segmented-control.md`](../components/segmented-control.md)（中性阶梯选中胶囊，零蓝光污染）。
- 展品区主次 CTA 与复制按钮：[`../components/button.md`](../components/button.md)（2:1 呼吸比、就地变对勾微反馈）。
- 顶部外观设置 Popover 与 `⌘K` 检索：[`../components/overlay-panel.md`](../components/overlay-panel.md)（`L3/L4` 液态玻璃唯一合法落脚点）。
- AI 光学招牌展品：[`../components/thinking-orb.md`](../components/thinking-orb.md) 与 [`../components/border-beam.md`](../components/border-beam.md)（锁于双层暗室展柜中）。

---

## 五、本例专属验收清单

- [ ] **9px 双极模糊法双过关**：Light（`#f6f7f9`）与 Dark（`#090a0d`）两套首屏在 9px 高斯模糊下均只存在 **1 个**高亮主焦点 CTA，顶栏平静如镜，暗色无全屏蓝雾极光，浅色展柜边界清晰不发白塌陷。
- [ ] **同心双层展柜几何精确**：展柜外圆角与内暗室圆角严格满足 `R_inner = max(0, R_outer - bezel_padding)`，四角无 41.4% 挤压伪影。
- [ ] **零孤字与 CLREQ 达标**：中英文 Hero 标题均开启 `text-wrap: balance`，简体中文正文 `line-height` 落于 `1.5–1.8` 且 `letter-spacing: 0`。
- [ ] **开放代理分发链路完整**：任选一个展品调整参数后，JSX 源码同步更新，且点击 `Copy Prompt for Agent` 就地给出 `≤ 100ms` 对勾反馈，剪贴板内容含组件安装指令与规范路径。
- [ ] **移动端无缝自适应**：`390px` 视口下零横向溢出，所有 Playground 控件热区 `≥ 44×44px`，无粘滞 Hover。
- [ ] **Strict CSP 零违规**：全站展品预览与 Playground 参数调节严守 `style-src 'self'`，零 JSX `style={{}}` 与 `light-dark()`。
