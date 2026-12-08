# 表面层级（Surface）

## 唯一职责

本规范仅定义明暗双极界面从纯碳基底画布、凹陷光学井、无边硬件倒角面、工作室检视器到浮层基座的零色偏实色表面明度阶梯、容器亮度差上限、双极光学展柜基底。

边界声明：色彩色域、对比度算法见 [color.md](./color.md)；玻璃模糊透光边界见 [material.md](./material.md)；5 层顶光倒角内阴影、无边投影见 [elevation.md](./elevation.md)；双层展柜圆角几何见 [shape.md](./shape.md)；固定舞台高度防跳动见 [stability.md](../behavior/stability.md)。

## 第一性原理

1. **零色偏纯碳纯瓷物理（Achromatic Carbon / Ceramic，OKLCH Chroma `<= 0.002`）**：v5 彻底剥离冷蓝灰石板偏色（旧版 `#090a0d`–`#1e222b` 与 `#f6f7f9`–`#e9ecf2`），全部中性表面在暗色与浅色双极下锁定 **OKLCH `C = 0.000`**（`R = G = B`）。画布如同消光阳极氧化铝与素烧瓷面，把全部色彩能量让渡给舞台中央的物理作品与 2% 外科强调点。
2. **“离用户越近的表面越亮”双极一致律**：无论暗色纯碳模式还是浅色纯瓷模式，Z 轴越靠近观察者，受光面越亮；物理凹槽（光学井、输入槽、分段轨道）则比基底或承载卡片更暗。
3. **Hobday 表面亮度差上限**：画布与常规抬升卡片之间的 HSB 明度差（$\Delta B$）保持克制区间——**浅色模式 `<= 7%`**、**暗色模式 `<= 12%`**（实测浅色 `+3.53%`，暗色 `L1–L4` `+1.96%` 至 `+5.49%`，实心胶囊 `+9.41%`），既避免层次塌陷，又杜绝刺眼补丁块。
4. **无边哑光舞台 + 双倒角标本工艺**：组件 Studio 舞台（`#171717` 暗 / `#efefef` 浅）与代码块不画多余外框；双倒角硬件标本由外倒角卡片（`#181818` 暗 / `#ffffff` 浅，`R = 24px`）通过 `11px` 内缩包裹无字凹陷光学井（`#101010` 暗 / `#f0f0f0` 浅，`R = 14px`），依靠 5 层受光内环而非粗重 `1px solid` 灰线建立物理边界。
5. **可书写表面即刻可辨识**：表单输入框与内嵌轨道绝不在画布中隐身——浅色使用纯瓷 `#ffffff` 配可辨识边界，暗色使用深一阶 `#101010` 凹陷光学井，保证 9px 高斯模糊下仍清晰成组。

## 量化规范

### 1. 暗色模式纯碳硬件阶梯（Dark Pure Carbon — OKLCH `C = 0.000`）

以 `libraries.dev` 同源的纯中性碳黑画布 `L0`（`#121212`，HSB `B = 7.06%`，OKLCH `L = 0.182, C = 0.000`）为基准，全部表面零蓝偏且抬升增幅严格位于 **`<= 12%`** 内：

| 层级 | 语义角色 | 目标色值 | HSB `B%` | 相对 `L0` 明度差 $\Delta B$ | OKLCH `(L, C)` | 典型承载组件 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **L-1 Well** | 凹陷光学井 / 暗室槽（`--ol-surface-well` / `--ol-color-chamber` / `--ol-color-input-bg`） | `#101010` | `6.27%` | `-0.78%` | `(0.173, 0.000)` | 双倒角标本内腔、输入框凹槽、分段轨道 |
| **L0 Canvas** | 页面基底画布（`--ol-surface-canvas` / `--ol-color-bg`） | `#121212` | `7.06%` | `0.00%`（基准） | `(0.182, 0.000)` | 全站主画布、无底边透明顶栏基底 |
| **L1 Stage** | 哑光舞台 / 代码块（`--ol-surface-stage` / `--ol-color-bg-subtle`） | `#171717` | `9.02%` | `+1.96%` | `(0.205, 0.000)` | 无边 Playground 舞台、代码块、侧栏外壳 |
| **L2 Card** | 硬件外倒角卡片（`--ol-surface-card` / `--ol-color-surface`） | `#181818`（Hover `#1c1c1c`） | `9.41%`（`10.98%`） | `+2.35%`（`+3.92%`） | `(0.209, 0.000)` | `.ol-bezel-card`、`.ol-surface-card`、标本外框、数据表 |
| **L3 Inspector** | 工作室检视器面板（`--ol-surface-inspector` / `--ol-color-surface-elevated`） | `#1b1b1b` | `10.59%` | `+3.53%` | `(0.222, 0.000)` | 右侧 `244px` 全胶囊参数检视器、抬升次级面板 |
| **L4 Floating** | 浮层基座（`--ol-surface-floating` / `--ol-color-surface-overlay`） | `#202020` | `12.55%` | `+5.49%` | `(0.244, 0.000)` | Popover、Menu、Dialog、悬浮胶囊 Dock |
| **Pill Solid** | 实心触感胶囊（`--ol-surface-pill` / `--ol-color-control-bg`） | `#2a2a2a`（Hover `#323232` / Active `#262626`） | `16.47%` | `+9.41%` | `(0.285, 0.000)` | 次级实心胶囊按钮、中性分段滑块 |
| **Pill Translucent** | 透明微阶胶囊（`--ol-surface-pill-subtle` / `-hover` / `-active`） | `rgb(255 255 255 / 0.04)` → `0.08` → `0.12` | 叠加受光 | 微阶递增 | 无彩白光 | 内页工具胶囊、筛选胶囊、滑块底槽 |

> **暗色墨水对照**：主前景 `#fefefe`（编辑正文 `#ededed`）在全阶表面对比度达 `14.23:1–18.87:1`；次级前景 `#a3a3a3` 在 `#121212`/`#181818`/`#1b1b1b`/`#202020` 上达 `6.46:1–7.43:1`；弱辅助前景 `#878787` 达 `4.54:1–5.30:1`（全数满足 WCAG 2.2 AA `>= 4.5:1`）。大字元信息可使用 `#7a7a7a` 阶位，禁用态为 `#616161`。

### 2. 浅色模式纯瓷哑光阶梯（Light Pure Ceramic — OKLCH `C = 0.000`）

同步清除冷蓝偏色，以零色偏纯瓷画布 `L0`（`#f6f6f6`，HSB `B = 96.47%`，OKLCH `C = 0.000`）为基准，所有卡片与画布明度差严格 **`<= 7%`**（`+3.53%`）：

| 层级 | 语义角色 | 目标色值 | HSB `B%` | 相对 `L0` 明度差 $\Delta B$ | OKLCH `(L, C)` | 典型承载组件 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **L1- Shell / Pill** | 应用外壳 / 实心胶囊（`--ol-color-shell` / `--ol-surface-pill`） | `#ebebeb`（Hover `#e1e1e1` / Active `#d6d6d6`） | `92.16%` | `-4.31%` | `(0.940, 0.000)` | 侧栏外壳、实心次级胶囊按钮 |
| **L1 Stage** | 哑光舞台 / 代码块（`--ol-surface-stage` / `--ol-color-bg-subtle`） | `#efefef` | `93.73%` | `-2.75%` | `(0.952, 0.000)` | 无边 Playground 舞台、代码块、表头 |
| **L1 Well** | 凹陷光学井（`--ol-surface-well` / `--ol-color-segment-track`） | `#f0f0f0` | `94.12%` | `-2.35%` | `(0.955, 0.000)` | 双倒角标本陶瓷内腔、分段轨道 |
| **L0 Canvas** | 页面基底画布（`--ol-surface-canvas` / `--ol-color-bg`） | `#f6f6f6` | `96.47%` | `0.00%`（基准） | `(0.973, 0.000)` | 全站纯瓷主画布 |
| **L3 Inspector** | 工作室检视器（`--ol-surface-inspector` / `--ol-color-surface-elevated`） | `#f8f8f8` | `97.25%` | `+0.78%` | `(0.979, 0.000)` | 右侧参数检视器面板 |
| **L2 Card / L4 Floating** | 硬件外倒角卡片 / 浮层（`--ol-surface-card` / `--ol-surface-floating`） | `#ffffff`（Card Hover `#fafafa`） | `100.00%` | **`+3.53%`**（`<= 7%`） | `(1.000, 0.000)` | `.ol-bezel-card`、`.ol-surface-card`、输入框、Popover、Dialog |
| **Pill Translucent** | 透明微阶胶囊（`--ol-surface-pill-subtle` / `-hover` / `-active`） | `rgb(0 0 0 / 0.04)` → `0.07` → `#ffffff` | 叠加瓷面 | 微阶清晰 | 无彩墨影 | 筛选胶囊、内页工具胶囊、滑块槽 |

> **浅色墨水对照**：主前景 `#141414` 在全阶表面达 `15.45:1–18.42:1`；次级前景 `#5c5c5c` 在 `#ebebeb`–`#ffffff` 上达 `5.61:1–6.69:1`；弱辅助前景 `#696969` 达 `4.62:1–5.51:1`（全数满足 WCAG 2.2 AA `>= 4.5:1`）。大字元信息可使用 `#767676`，禁用态为 `#8f8f8f`。

### 3. 双极光学展柜（Optical Chamber）四态规则

| `tone` 属性 | 暗色模式内腔基底 | 浅色模式内腔基底 | 外框工艺 | 推荐承载展品 |
| :--- | :--- | :--- | :--- | :--- |
| **`auto`**（默认） | `#101010` 纯碳光学井 | `#f0f0f0` 纯瓷光学井 | 无边 `24px` 外倒角 + 5 层顶光内环 | 单色银白/石墨物理特效、常规交互控件 |
| **`ceramic` / `pearl`** | `#171717` 哑光舞台 | `#f0f0f0` 纯瓷内腔 | 陶瓷外倒角 + `inset` 柔环 | 日间展品、`MetalRing`、`ImageReveal`、表单 |
| **`darkroom` / `well`** | `#101010` 纯碳暗房 | `#181818` 纯碳双倒角视口 | 外层 `#ffffff` 陶瓷双倒角过渡，禁止无缓冲纯黑 `#000` 盒 | 需深碳衬托的精密点阵或微弱光学特效 |
| **`porcelain`** | `#181818` L2 卡片面 | `#ffffff` 纯白瓷面 | 标准 5 层顶光硬件倒角 | 纯排版、密集数据与静态原语预览 |

1. **默认零网格零水印**：`OpticalChamber` 默认 `grid={false}`，不绘制坐标网格线，不贴左上角技术标签水印，保持纯净 `#171717` / `#101010`（暗）或 `#efefef` / `#f0f0f0`（浅）哑光暗房。
2. **光域隔离与高度锁定**：内腔声明 `overflow: clip; isolation: isolate;`，并支持固定高度档位 `height?: 'auto' | 'sm' | 'md' | 'lg'` 保障切换零跳动（`|ΔY| === 0px`，见 [stability.md](../behavior/stability.md)）。

## OpenLinkOS 令牌映射

### v5 语义硬件表面令牌（`packages/tokens/tokens/color.tokens.json`）

- `--ol-surface-canvas`（别名 `--ol-color-bg`）：`#f6f6f6` / `#121212`
- `--ol-surface-stage`（别名 `--ol-color-bg-subtle`）：`#efefef` / `#171717`
- `--ol-surface-card`（别名 `--ol-color-surface`）：`#ffffff` / `#181818`
- `--ol-surface-card-hover`：`#fafafa` / `#1c1c1c`
- `--ol-surface-inspector`（别名 `--ol-color-surface-elevated`）：`#f8f8f8` / `#1b1b1b`
- `--ol-surface-floating`（别名 `--ol-color-surface-overlay`）：`#ffffff` / `#202020`
- `--ol-surface-pill`（别名 `--ol-color-control-bg`）：`#ebebeb` / `#2a2a2a`
- `--ol-surface-pill-hover`（别名 `--ol-color-control-hover`）：`#e1e1e1` / `#323232`
- `--ol-surface-pill-pressed`（别名 `--ol-color-control-active`）：`#d6d6d6` / `#262626`
- `--ol-surface-well`：`#f0f0f0` / `#101010`（兼容 `--ol-color-chamber` `#101010` 与 `--ol-color-input-bg` `#ffffff`/`#101010`）
- `--ol-surface-pill-subtle` / `--ol-surface-pill-subtle-hover` / `--ol-surface-pill-active`：透明微阶胶囊填充

## 防范红线（Do / Don't）

- **Do**：全站暗色与浅色中性表面一律锁定零色偏纯碳（`#101010`–`#2a2a2a`）与纯瓷（`#ebebeb`–`#ffffff`），确保 OKLCH `C <= 0.002`。
- **Do**：用 `--ol-surface-*` 表面明度步进配合 `--ol-shadow-bezel-outer` / `--ol-shadow-bezel-inner` 区分层级，而非层层嵌套粗重 `1px solid` 灰框。
- **Don't**：严禁回退引入发青发蓝的冷石板灰底（如 `#090a0d`、`#14171e`、`#0f172a`、`#78859c`）。
- **Don't**：严禁在内容卡片（`.ol-surface-card`、`.ol-bezel-card`）上施加 `backdrop-filter` 模糊或全屏背景光斑。
- **Don't**：严禁在浅色页面中直接裸放无双倒角过渡的纯黑 `#000000` 方块。

## 可机检不变量

1. **零色偏纯碳纯瓷门禁**：`packages/tokens/test/tokens.test.ts` 断言全部 21 个中性表面令牌在浅色与暗色双极下 OKLCH Chroma `C <= 0.002`（实测 `0.00000`）。
2. **HSB 明度差硬约束**：浅色 `0 < B(card) - B(canvas) <= 7%`（`+3.53%`）；暗色 `0 < B(lifted) - B(canvas) <= 12%`（`+1.96%` 至 `+9.41%`）。
3. **明度单调顺序**：暗色满足 `B(well #101010) < B(canvas #121212) < B(stage #171717) < B(card #181818) < B(inspector #1b1b1b) < B(floating #202020) < B(pill #2a2a2a)`。
4. **内容面实底不透明断言**：`.ol-surface-card` 与 `.ol-bezel-card` 计算样式 `backdrop-filter: none` 且背景 Alpha `=== 1`。

## 一手参考

- `libraries.dev` — Pure-Carbon `#121212`–`#2a2a2a` Hardware Gallery Reference：`https://libraries.dev/`
- Paper Shaders — Achromatic Hardware Studio Surface Ramp：`https://shaders.paper.design/`
- Animate UI — Zero-Tint Dark Substrate：`https://animate-ui.com/`
- Anthony Hobday — Visual Design Rules (Container Brightness Deltas <=7% Light / <=12% Dark)：`https://anthonyhobday.com/sideprojects/saferules/`
- Apple Human Interface Guidelines — Dark Mode Surface Elevation：`https://developer.apple.com/design/human-interface-guidelines/dark-mode`
