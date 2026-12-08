# 间距节奏（Spacing）

## 唯一职责

本规范仅规定元素内外距层级关系、格式塔分组留白、按钮长宽留白比、两级模糊法（Blur Test）视觉重心审计协议。

边界声明：宏观列栅格结构见 [grid.md](./grid.md)；图标偏置修剪见 [optics.md](./optics.md)；触控点击热区见 [hit-target.md](../behavior/hit-target.md)。

## 第一性原理

1. **格式塔接近律与内外距不等式（Inner ≤ Outer）**：人眼依据元素间距离远近而非代码 DOM 嵌套判断归属关系。容器内部留白必须大于等于内部元素间距（`outer_padding >= inner_gap`），让容器内元素“向心抱团”；不同逻辑分组之间的外部间隙必须显著大于组内元素间距（`gap_between >= 1.5 × gap_within`，推荐 `1.5×–2×`），使组间自然形成清晰可读的“留白河流”。
2. **高对比度边缘测距（High-Contrast Edge Measurement）**：人眼只测量肉眼可见的高对比度边缘，绝不测量不可见的透明 DOM 盒边界（Anthony Hobday）。计算一段正文、一张深色提示条、提示条内部白色文字三者的节奏时，必须分别衡量“正文底边 → 提示条高对比外边缘”与“提示条外边缘 → 内部文字边缘”，而非只看 CSS 盒模型的 `margin`。
3. **严禁双硬分割叠加（No Double Hard Divides）**：背景明度切换、可见边框、`1px <hr>` 横线都属于“硬分割”。在相邻边界叠放两层硬分割（例如深浅背景交界处再放粗边框卡片，或卡片内每个小字段间都塞 `<hr>`）会让界面显得拥挤廉价。优先撤掉多余线框，用间距比例建立层次。
4. **按钮 2:1 呼吸比（Aspect Padding）**：文字按钮的水平内边距须约为垂直内边距的 `1.6×–2.0×`（目标 `2:1`），确保按钮在远看或模糊状态下依然呈现清晰的横向可点击胶囊/圆角块轮廓，而非像普通段落标签一样塌陷。
5. **模糊法（Blur Test / Squint Test）是客观体检仪**：审美直觉容易陷入主观争执，而对页面施加 `8–12px` 高斯模糊（或单组件 `6–8px` 模糊）会立刻屏蔽文字语义，只剩下亮度色块、分组疏密与主焦点数量，将焦点竞争、间距倒挂与边缘噪音一秒暴露。

## 量化规范

### 1. 内外距数学铁律与典型数值配对

$$\text{outer\_padding} \ge \text{inner\_gap}, \qquad \text{gap\_between} \ge 1.5 \times \text{gap\_within}$$

| 层级关系 | 组内间距 `gap_within` | 容器内边距 `outer_padding` | 组间外距 `gap_between` | 实际示例 |
| :--- | :--- | :--- | :--- | :--- |
| 表单标签 ↔ 输入框 ↔ 帮助文 | `6px`（`space-1-5`） | `16px–24px`（卡片内边距） | `16px–20px`（相邻字段间） | Label 到 Input `6px`；字段 A 到字段 B `16px`（`2.67×`） |
| 卡片标题 ↔ 副标题 ↔ 正文 | `4px–8px`（`space-1` / `space-2`） | `16px` 紧凑 / `20px–24px` 常规 | `16px–24px`（相邻卡片间） | 卡片内 `gap: 12px` 时，`padding >= 16px` |
| 页面分区标题 ↔ 分区内容 | `12px–16px`（`space-3` / `space-4`） | `24px–32px`（页面外边距） | `32px–48px`（`space-8` / `space-12`） | 分区之间形成清晰留白带，取代 `<hr>` 分割线 |
| 工具栏同组按钮 ↔ 异组按钮 | `4px–8px`（`space-1` / `space-2`） | `8px`（工具条内边距） | `16px`（`space-4`，可配轻竖隔） | 同语义按钮紧密成组，异语义按钮拉开 `>= 2×` |

### 2. 控件内部微间距标准

| 槽位关系 | 精确值（令牌） | 规则说明 |
| :--- | :--- | :--- |
| 文字按钮水平/垂直内边距比 | `padding-inline / padding-block ∈ [1.6, 2.0]` | 例：`sm` `6px 12px`（`2.0`）、`md` `8px 16px`（`2.0`，`px-4` 标准值）；带前置/后置图标侧再裁剪 `2–4px`（如 `md` 图标侧收至 `12–14px`）见 [optics.md](./optics.md) |
| 按钮 / Tab 内 Icon ↔ Label | `6px–8px`（`space-1-5` / `space-2`） | `14px` 正文字配 `16px` 图标（`1.5px` 线宽）取 `6–8px` |
| Tab 内 Label ↔ 计数徽章 | `6px`（`space-1-5`） | 保持徽章归属当前 Tab，严禁离右侧兄弟 Tab 更近 |
| Tab Hover 胶囊 ↔ 底部 `2px` 激活线 | 纵向呼吸间隙 **`4px–6px`** | 防止 Hover 浅灰圆角底块直接撞击底部激活线 |
| `SegmentedControl` 外轨内边距 | `2px`（`--ol-space-0-5`） | 配外圆角 `8px` → 内滑块严格 `6px` |
| 独立相邻可点击元素间距 | `>= 8px`（`--ol-space-2`） | 菜单/侧栏列表项内部例外，采用 `0px` 连续热区杜绝死区（见 [hit-target.md](../behavior/hit-target.md)） |

### 3. 两级模糊法（Blur Test / Squint Test）标准审计协议

任何新页面模板、关键业务流（登录/2FA、工作台、设置页、展示页）或基础组件合入前，必须通过两级模糊法审计：

#### 第一级：宏观页面级（整页截图施加 `filter: blur(9px)`，有效范围 `8px–12px`）——6 问全通

1. **单一主焦点测试**：模糊后整屏是否只浮现 **1 个**最明确的高对比/高饱和主视觉焦点（Primary CTA 或核心指标）？若同时亮起 3 处以上同等刺眼的彩色光斑（如 OpenLinkOS v2.1 `patterns-dark` 出现 6 块亮蓝光斑），直接判定不通过。
2. **格式塔留白河流测试**：不看文字仅看灰团，相关元素是否自然粘合成块，且不同区块之间是否出现干净连续的留白“河流”？
3. **壳层降噪测试**：顶栏控件、次级徽章、卡片边框或背景装饰在模糊后是否比核心标题与内容更显眼？若是，立即下调壳层对比度或撤除装饰光。
4. **交互可辨识测试**：主要交互按钮与静态卡片、静态标签在模糊态下能否凭借形状比例（2:1）与对比度层级区分开？
5. **语义外观一致性测试**：模糊后面积与亮度高度相似的色块，是否确实承担同级语义角色？（反面教材：v2.1 `patterns-dark` 中次级 `Password` 切换标签与主提交按钮 `Sign In` 在 9px 模糊下亮度完全等同，直接混淆主次。）
6. **三大色域清晰度测试**：导航区、页头标题区、主内容区三大宏观色域是否一目了然，浅色模式下卡片是否与画布清晰分离（反面教材：v2.1 `overview-light` 模糊后卡片与画布塌陷成一片白雾）？

#### 第二级：微观组件级（单组件 / 图标栏施加 `filter: blur(6px–8px)`）——2 问全通

1. **视觉质心居中测试**：图标模糊成单个墨团后，墨团中心是否严格落在按钮/容器几何中心？偏离多少像素即按 [optics.md](./optics.md) 反向补偿多少像素。
2. **同行墨团均衡测试**：一排导航图标、Dock 图标或操作按钮模糊后，各墨团面积与灰度是否大致均匀？过重实心图标须降对比度或微调尺寸。

## OpenLinkOS 令牌映射

### 现有 DTCG / CSS 令牌（`packages/tokens/tokens/space.tokens.json`）

| 令牌 | `rem` | `px` | 典型角色 |
| :--- | :--- | :--- | :--- |
| `--ol-space-0-5` | `0.125rem` | `2px` | 分段轨道内边距、前置图标光学修剪步长 |
| `--ol-space-1` | `0.25rem` | `4px` | 极紧凑微距、Menu 面板内边距、图标微距 |
| `--ol-space-1-5` | `0.375rem` | `6px` | Label ↔ Input 间距、Icon ↔ Label、Label ↔ Badge |
| `--ol-space-2` | `0.5rem` | `8px` | 按钮垂直内边距、紧凑卡片内距、按钮组内距、暗室展柜槽宽 |
| `--ol-space-2-5` | `0.625rem` | `10px` | 宽松展柜槽宽、次级列表垂直内距 |
| `--ol-space-3` | `0.75rem` | `12px` | 紧凑卡片内边距、按钮水平内边距（`sm`） |
| `--ol-space-3-5` | `0.875rem` | `14px` | 紧凑控件与 `md` 按钮图标光学裁剪后的单侧水平内边距 |
| `--ol-space-4` | `1.0rem` | `16px` | 标准 `md` 按钮水平内边距（`px-4`，满足 2:1 呼吸比）、常规卡片内边距、表单相邻字段间距、紧凑列沟 |
| `--ol-space-5` | `1.25rem` | `20px` | 宽松卡片内边距、模态框区块间距 |
| `--ol-space-6` | `1.5rem` | `24px` | 舒适卡片/对话框内边距、桌面列沟 |
| `--ol-space-8` | `2.0rem` | `32px` | 页面区块外距、桌面端页面外边距 |
| `--ol-space-10` | `2.5rem` | `40px` | 叙事章节间距 |
| `--ol-space-12` | `3.0rem` | `48px` | 首屏与主区块留白隔断 |
| `--ol-space-16` | `4.0rem` | `64px` | 画廊展示区奢侈负空间 |

- Strict CSP 树形层级缩进：`[data-ol-tree-depth="0..8"]` 映射静态 `padding-inline-start`，零内联 `style={{ paddingLeft }}`。

## 防范红线（Do / Don't）

- **Do**：每设计一张卡片或表单，先检查 `outer_padding >= inner_gap` 且 `gap_between >= 1.5 × gap_within`，再用 `9px` 高斯模糊复检视觉重心。
- **Do**：用翻倍留白替代多余的 `<hr>` 分割线与嵌套线框。
- **Don't**：严禁在卡片内部元素间距（如 `24px`）大于卡片自身内边距（如 `16px`），否则子元素看起来像“飞出卡片”。
- **Don't**：严禁在同一边界叠放两层硬分割（如深色底块边缘再包实线框、列表每行既用斑马纹又画深色横线）。
- **Don't**：严禁设计出接近 `1:1` 正方形的纯文字按钮（如 `padding: 10px 10px`），失去模糊态下的按钮轮廓识别度。

## 可机检不变量

1. **内外距不等式门禁**：自动化审查脚本对 `.ol-surface-card`、`Dialog`、`Fieldset` 计算样式校验 `paddingBlock >= rowGap` 且 `paddingInline >= columnGap`（允许无内距媒体通栏豁免标记）。
2. **按钮呼吸比门禁**：所有非 `icon*` 变体的文字按钮计算样式须满足 `paddingInline / paddingBlock >= 1.5`（含光学裁剪后仍须满足均值 `>= 1.5`）。
3. **CI 模糊法视觉回归产物**：Playwright 视觉套件对核心标杆切片（`overview`、`workbench`、`patterns` 的明暗双极）自动输出“原图 + 9px 高斯模糊对照图”供 PR 5 秒验收。
4. **Strict CSP 零内联间距**：扫描 `packages/registry` 源码禁止 `style={{ padding`、`style={{ margin`、`style={{ gap`。

## 一手参考

- Luke Wroblewski — Evaluating User Interfaces with the Squint Test：`https://www.lukew.com/ff/2013/evaluating-user-interfaces-with-the-squint-test`
- Polypane — Debug Your Visual Hierarchy with the Squint Test：`https://polypane.app/blog/debug-your-visual-hierarchy-with-the-squint-test/`
- NN/g — Visual Hierarchy in UX：`https://www.nngroup.com/articles/visual-hierarchy-ux-definition/`
- Anthony Hobday — Visual Design Rules (Inner/Outer Spacing, High-Contrast Edges, Hard Divides, Button Padding Ratio)：`https://anthonyhobday.com/sideprojects/saferules/`
- Refactoring UI — Layout & Spacing Hierarchy：`https://www.refactoringui.com/`
