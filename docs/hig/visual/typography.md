# 字体排版（Typography）

## 唯一职责

本规范仅规定字体家族上限、4px 基线字阶比例、三杠杆层级控制、逆向字距行高规律、W3C CLREQ 中文排版适配。

边界声明：大写字高垂直居中、悬挂标点见 [optics.md](./optics.md)；界面微文案语调见 [copy.md](../behavior/copy.md)；书写方向逻辑属性见 [directionality.md](../behavior/directionality.md)。

## 第一性原理

1. **三杠杆层级协同（Size + Weight + Contrast）**：业余界面习惯仅靠不断放大或缩小字号区分信息，导致大字蠢笨、小字模糊难辨。顶级排版同时运用**字号（Size）+ 字重（Weight）+ 墨水对比度（Contrast）**三根杠杆——让次要元数据保持舒适可读字号（`12–13px`），靠降低对比度至 `--ol-color-fg-muted` / `--ol-color-fg-subtle`（均严守 WCAG `>= 4.5:1`）优雅退居二线。
2. **逆向字距与行高定律（Inverse Tracking & Leading）**：字号越大，字符间的视觉空洞越被放大，因此大标题必须收紧字距（拉丁文负字距）并压低行高比；字号越小，字形细节越易拥挤粘连，因此小号标签与正文必须放宽行高并适当舒展字距（全大写微标签施加正字距）。
3. **状态切换零横向抖动（Zero Bold Layout Shift）**：交互状态变化（Hover、Active、Selected）改变 `font-weight` 会导致字体水平进宽（Advance Width）膨胀，引起相邻按钮、标签页与导航项发生肉眼刺眼的左右抖动（Rauno Freiberg 核心红线）。默认保持字重恒定（如全程 `500`），仅通过墨水色差与指示器表达激活态；确需加粗时必须采用 CSS Grid `1 / 1` 隐藏占位节点（加 `aria-hidden="true"`）预留宽度。
4. **中拉双轨排版物理差异（W3C CLREQ）**：拉丁字母高低起伏自带上下升/降部留白，而汉字塞满整个正方形字身框且笔画密度极高。直接把拉丁文紧行高、负字距与 `700` 重粗搬到中文界面，会瞬间变成密不透风的墨团。因此中文界面必须独立放宽行高、归零正文与标题字距、限制小标题字重上限，并将中文全角标点委派给系统 CJK 字体。
5. **现代原生排版护栏默认开启**：数字对齐用 `tabular-nums`、标题防孤字用 `text-wrap: balance`、正文防落单尾字用 `text-wrap: pretty`、可变字号优化用 `font-optical-sizing: auto`，全站严控最多 **2 套**字体家族（无衬线 UI 族 + 等宽代码族）。

## 量化规范

### 1. 字体家族契约（上限 2 套家族）

| 角色 | 令牌 | 字体回退栈 | 严格使用边界 |
| :--- | :--- | :--- | :--- |
| 拉丁无衬线 UI | `--ol-font-family-sans` | `Geist`, `"PingFang SC"`, `"Hiragino Sans GB"`, `"Microsoft YaHei UI"`, `"Microsoft YaHei"`, `"Noto Sans CJK SC"`, `"Source Han Sans SC"`, `ui-sans-serif`, `system-ui`, `sans-serif` | 默认全部界面文本、标题、按钮、标签；开启 `font-feature-settings: "cv02", "cv03", "cv04", "cv11"` |
| 中文无衬线 UI | `--ol-font-family-sans-zh` | `"Geist ZH"`, `"PingFang SC"`, `"Hiragino Sans GB"`, `"Microsoft YaHei UI"`, `"Microsoft YaHei"`, `"Noto Sans CJK SC"`, `"Source Han Sans SC"`, `ui-sans-serif`, `system-ui`, `sans-serif` | `:lang(zh)` 自动接管；`Geist ZH` 剔除弯引号、间隔号、破折号、省略号，确保走中文字体全角标点 |
| 等宽代码与遥测 | `--ol-font-family-mono` | `"Geist Mono"`, `ui-monospace`, `SFMono-Regular`, `"Cascadia Code"`, `Menlo`, `Consolas`, `"Liberation Mono"`, `monospace` | **仅限**代码片段、命令行、ID、密钥/Token、快捷键、精确日志与表格等宽键值；绝不滥用于常规标题 |

### 2. 9 阶 4px 基线锁定字阶表

所有行高严守 `4px`（`0.25rem`）或 `2px` 光学微步基线网格，完整对应 DTCG `text.*` 语义预设：

| 阶梯 | 字号（`px` / `rem`） | 行高（`px` / `rem`） | 行高比 | 拉丁字距 | `:lang(zh)` 字距 | DTCG 预设与典型用途 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `2xs` | `11px` (`0.6875rem`) | `14px` (`0.875rem`) | `1.273` | `0`（全大写 `+0.06em`） | `0` | 角标计数、微状态标注（非正文） |
| `xs` | `12px` (`0.75rem`) | `16px` (`1.0rem`) | `1.333` | `0`（全大写 `+0.05em`） | `0` | `text.caption` — 说明文字、表格元数据、快捷键提示 |
| `sm` | `13px` (`0.8125rem`) | `20px` (`1.25rem`) | `1.538` | `0` | `0` | `text.body-sm`、`text.label` — 高密度表格、表单标签、按钮文案 |
| `md` | `14px` (`0.875rem`) | `22px` (`1.375rem`) | `1.571` | 正文 `0` / 标题 `-0.011em` | `0` | `text.body`、`text.heading-sm` — 默认正文、卡片标题 |
| `lg` | `16px` (`1.0rem`) | `24px` (`1.5rem`) | `1.500` | `-0.011em` | `0` | `text.heading-md` — 二级分区标题、**移动端输入框最低字号** |
| `xl` | `20px` (`1.25rem`) | `28px` (`1.75rem`) | `1.400` | `-0.015em` | `0` | `text.heading-lg` — 一级分区标题 |
| `2xl` | `24px` (`1.5rem`) | `32px` (`2.0rem`) | `1.333` | `-0.02em` | `0` | `text.heading-xl` — 页面主标题 |
| `3xl` | `36px` (`2.25rem`) | `44px` (`2.75rem`) | `1.222` | `-0.025em` | `0` | `text.display` — 展示大标题、Hero 核心 KPI |
| `4xl` | `48px` (`3.0rem`) | `56px` (`3.5rem`) | `1.167` | `-0.03em` | `0` | 叙事营销页巨幕主标题（工作台产品面禁用） |

### 3. 硬性排版护栏与现代 CSS 特性清单

| 规则项 | 量化标准 | CSS 声明 / 说明 |
| :--- | :--- | :--- |
| 最低字重下限 | 严禁 `< 400`（禁用 `100` / `200` / `300` 细体） | 仅使用 `400`（正文）、`500`（标签/按钮/轻强调）、`600`（标题）；`700` 仅限拉丁展示大字且中文禁用 |
| 移动端输入框字号下限 | **`>= 16px`（`1rem`）** | 在 `@media (pointer: coarse)` 或窄屏表单中保证 `input/select/textarea` `font-size >= 16px`，杜绝 iOS Safari 聚焦自动放大页面 |
| 数字等宽防跳动 | 全部数值类文本强制开启 | `font-variant-numeric: tabular-nums`（`.ol-tabular`），覆盖 KPI、表格数值、计时器、计数徽章、页码、遥测读数 |
| 标题防孤字与倒三角 | 所有 `h1–h4`、卡片标题、弹窗标题 | `text-wrap: balance;`（直接根除中文标题末尾掉落单字如 `线”` 的视觉断层） |
| 正文尾行规整 | 所有多行正文段落与说明文案 | `text-wrap: pretty;`（防止段尾留下孤立单个词或字） |
| 光学字号自动调优 | 全局根元素启用 | `font-optical-sizing: auto;` |
| 抗锯齿与连字 | 根元素启用 | `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility;` |

### 4. W3C CLREQ 中文（CJK）专项规则

1. **中文正文行高**：长文与文档正文（`.ol-text-prose`）行高锁在 **`1.5–1.8`** 区间（OpenLinkOS 标准取 **`1.75`**），显著高于纯拉丁正文（`1.4–1.5`）；中英混排一律向中文指标看齐。
2. **中文零字距**：`:lang(zh)` 下强制重置 `--ol-tracking-tight: 0em`，所有中文正文、列表、常规标题严守 `letter-spacing: 0`，避免撑破全角标点宽与网格对齐。
3. **中文字重 `500–600` 封顶**：汉字密集笔画在 `700` 及以上极易发黑粘连，中文小标题、卡片头、按钮与表头统一封顶在 **`500–600`**（`medium` / `semibold`）。
4. **中西混排间隙策略**：CLREQ 建议汉字与西文/数字间保留约 `¼em` 光学空隙（CSS 草案建议 `⅛em`）。鉴于 CSS `text-autospace: normal` 在 2026 年跨浏览器引擎尚未 100% 一致，仅作为渐进增强声明，严禁依赖它替代人工双语校对。

## OpenLinkOS 令牌映射

### 现有 DTCG / CSS 令牌（`packages/tokens/tokens/typography.tokens.json`、`openlinkos.css`）

- 字体家族：`--ol-font-family-sans`、`--ol-font-family-sans-zh`、`--ol-font-family-mono`
- 字重：`--ol-font-weight-regular` (`400`)、`--ol-font-weight-medium` (`500`)、`--ol-font-weight-semibold` (`600`)、`--ol-font-weight-bold` (`700`)
- 字号与行高：`--ol-font-size-{2xs|xs|sm|md|lg|xl|2xl|3xl|4xl}` 配对 `--ol-line-height-{2xs|xs|sm|md|lg|xl|2xl|3xl|4xl}`
- 字距：`--ol-tracking-tight`（`-0.011em`，`:lang(zh)` 覆写为 `0em`）、`--ol-tracking-normal`（`0`）
- 复合排版预设：`--ol-text-{display|heading-xl|heading-lg|heading-md|heading-sm|body|body-sm|caption|label}`
- 工具类：`.ol-tabular`（`tabular-nums`）、`.ol-text-prose`（`line-height: 1.75`）

### v3 重构新增/校准目标令牌

- 逆向字距补齐：`--ol-tracking-display`（`-0.025em`，`:lang(zh)` 归 `0em`）与 `--ol-tracking-caps`（`+0.06em`，专供拉丁全大写微标签）。
- 全局基础样式补充：`h1, h2, h3, h4` 默认 `text-wrap: balance`；`p` 默认 `text-wrap: pretty`；`html` 增加 `font-optical-sizing: auto`。
- 撤销 `openlinkos.css` 中 `[data-active]` 切换 `font-weight: 500 -> 600` 的未防抖样式，全面改用恒定 `500` + 墨水色阶或 Grid `1/1` 预占位。

## 防范红线（Do / Don't）

- **Do**：用“字号 + 字重 + 墨水色阶”三杠杆共同建立层级；在一切数字、徽章计数、时间戳与遥测指标上显式添加 `.ol-tabular`。
- **Do**：在 `:lang(zh)` 下坚持零字距、行高 `1.5–1.8`、字重不超过 `600`，并为全部中英文标题开启 `text-wrap: balance`。
- **Don't**：严禁在 Hover 或选中态直接改变元素 `font-weight` 导致兄弟元素横向跳动。
- **Don't**：严禁在 UI 中使用 `font-weight: 300` 及以下细字重，严禁在全站引入第 3 套装饰字体家族。
- **Don't**：严禁移动端输入框使用 `< 16px` 字号（触发 iOS 自动缩放灾难）；严禁把正文缩至 `< 12px` 制造层级。

## 可机检不变量

1. **激活态零横向抖动断言**：Playwright 切换 Tab、分段按钮、导航项激活态前后，所有兄弟元素 `getBoundingClientRect().left` 与 `.width` 变化量必须 `=== 0px`。
2. **移动端输入字号门禁**：在触控/移动视口下，所有 `input`、`textarea`、`select` 计算样式 `parseFloat(fontSize) >= 16`。
3. **字重范围门禁**：全站计算样式中不存在 `fontWeight < 400`；`:lang(zh)` 环境下非展示标题元素 `fontWeight <= 600` 且正文 `letterSpacing === '0px'`。
4. **数值等宽覆盖门禁**：`StatCard` 数值、`DataTable` 数值列、计数徽章、`KineticSlider` 读数计算样式 `fontVariantNumeric` 必须包含 `tabular-nums`。
5. **标题与段落防孤字校验**：`h1–h3` 计算样式 `textWrap === 'balance'`；正文段落 `textWrap === 'pretty'`。

## 一手参考

- W3C — Requirements for Chinese Text Layout (`clreq`)：`https://www.w3.org/TR/clreq/`
- W3C Internationalization — Styling Inline Space & CJK Typography：`https://www.w3.org/International/articles/styling/inline-space`
- Vercel Geist Typography & Variable Font Spec：`https://vercel.com/font`
- Rauno Freiberg — Web Interface Guidelines (No Weight Shift on Hover/Active, `tabular-nums`)：`https://github.com/raunofreiberg/interfaces/blob/main/README.md`
- Refactoring UI — Establishing Hierarchy with Size, Weight & Color：`https://www.refactoringui.com/`
- MDN — `text-wrap: balance` / `pretty` & `font-optical-sizing`：`https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap`
