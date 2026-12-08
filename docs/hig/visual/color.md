# 色彩体系（Color）

## 唯一职责

本规范仅定义 OpenLinkOS 界面的感知色彩数学、零色偏纯碳纯瓷中性色标、10 阶功能色模型、`Gray-Alpha` 透明灰阶、2% 外科强调色预算、6 宝石色、WCAG 2.2 AA 对比度契约、Machado 色觉障碍可分辨度。

边界声明：表面明度步进见 [surface.md](./surface.md)；材质模糊透光见 [material.md](./material.md)；5 层顶光倒角内阴影见 [elevation.md](./elevation.md)；无障碍偏好媒体查询见 [preferences.md](../behavior/preferences.md)。

## 第一性原理

1. **感知均匀性先于数学编码（OKLCH 优先）**：所有色标生成、色域裁剪、跨色相平衡必须在 OKLab / OKLCH 感知空间求解，出界色域通过二分降彩度收敛至 sRGB，严格锁定感知明度（`L`）与色相（`H`）不漂移。
2. **100% 零色偏中性体系（Achromatic Neutral Law）**：v5 彻底淘汰旧版冷蓝石板中性色（`#78859c` / `#0f172a`），以纯中性 `#808080`（OKLCH `C = 0.000`）为锚点生成全部 12 阶中性灰与 10 阶 `Gray-Alpha`（浅色 `rgb(0 0 0 / α)`、暗色 `rgb(255 255 255 / α)`）。中性层完全消色，绝不与舞台单色物理特效或 6 款宝石强调色互相串色。
3. **2% 外科级强调色克制律（Surgical 2% Accent Law）**：整站界面 `98%` 面积保持纯碳/纯瓷与银白单色质感；高饱和彩色仅限 **首页唯一主行动胶囊（Primary CTA）**、**关键确认位**、**客观系统语义状态（Success / Warning / Danger / Info / Data Series）**。内页组件 Studio / Playground 的复制按钮、切换胶囊、参数滑块与默认 6 大物理动效引擎一律回归纯白/银灰/哑光炭灰，严禁堆砌刺眼荧光蓝块抢焦点。
4. **双锚点解耦可读性与光学表现**：默认外科钴蓝（Surgical Cobalt）在 `libraries.dev` 基准 `#0071fc` 的视觉不可分辨距离（`ΔE = 1.43 < 2.0`）内校准为 **`#006bfc`**，使纯白前景文字达到 **`4.66:1`**（越过 WCAG 2.2 AA `4.5:1`），同时以半透明外科蓝胶囊令牌 `--ol-accent-tint-bg`（`rgb(0 113 252 / 0.16)` 暗 / `0.10` 浅）配 `--ol-accent-tint-fg`（`#7db4ff` / `#0058c7`）提供克制顶栏入口。
5. **严守 Strict CSP 与显式模式级联**：所有色彩输出为编译期固化的混凝土模式 CSS 变量（`:root, [data-theme="light"], .light` 与 `.dark, [data-theme="dark"]` 配合 `@media (prefers-color-scheme: dark)`），**严禁使用 `light-dark()`**，严禁在任何组件或主题 CSS 中出现硬编码颜色字面量。

## 量化规范

### 1. 10 阶功能色分配模型

| 功能阶位 | 对应底层 Radix 阶 | 功能角色 | 浅色模式典型用途 | 暗色模式典型用途 |
| :--- | :--- | :--- | :--- | :--- |
| **F1** | Step 1–2 | 基底画布 / 舞台弱底 | `#f6f6f6` 画布、`#efefef` 舞台 | `#121212` 画布、`#171717` 舞台 |
| **F2** | Step 3 | 卡片 / 控件默认底 | `#ebebeb` 实心胶囊 / 软徽章 | `#181818` 卡片 / 软徽章 |
| **F3** | Step 4–5 | 悬停 / 按压 / 检视器 / 浮层 | `#e1e1e1` / `#d6d6d6`、选区 | `#1b1b1b` 检视器、`#202020` 浮层 |
| **F4** | Step 6 | 弱结构分割线 | `#d9d9d9` 表格内线 | `#2a2a2a` 实心胶囊 / 内分割 |
| **F5** | Step 7 | 强化轮廓线 | `#c4c4c4` 次级分隔 | `#383838` 强分隔 |
| **F6** | Step 8 / `border-input` | 表单交互边框（`>= 3.0:1`） | `#878787` 输入框边 | `#6a6a6a` 输入框边 |
| **F7** | Step 9 | 高对比实色填充 | 外科主 CTA、语义实底 | 外科主 CTA、语义实底 |
| **F8** | Step 10 / `solid-hover` | 实色填充悬停态（`>= 4.5:1`） | 主 CTA Hover 态 | 主 CTA Hover 态 |
| **F9** | Step 11 / `text-subtle` | 次级 / 弱辅助可读文本（`>= 4.5:1`） | `#5c5c5c` / `#696969` | `#a3a3a3` / `#878787` |
| **F10** | Step 12 / `fg` | 高对比核心文本（`>= 7.0:1`） | `#141414` | `#fefefe`（正文 `#ededed`） |

### 2. 纯无彩 `Gray-Alpha` 透明灰阶（Zero Color Cast）

浅色基于纯黑 `rgb(0 0 0 / α)`、暗色基于纯白 `rgb(255 255 255 / α)`，彻底清除冷蓝偏色，直接支撑全站透明胶囊微阶：

| 阶位 | 浅色模式值（`#000000`） | 暗色模式值（`#ffffff`） | 典型角色 |
| :--- | :--- | :--- | :--- |
| `gray-alpha-1` | `rgb(0 0 0 / 0.025)` | `rgb(255 255 255 / 0.025)` | 极微表格悬停行 |
| `gray-alpha-2` | `rgb(0 0 0 / 0.04)` | `rgb(255 255 255 / 0.04)` | `--ol-surface-pill-subtle` 静止透明胶囊、滑块底槽 |
| `gray-alpha-3` | `rgb(0 0 0 / 0.07)` | `rgb(255 255 255 / 0.08)` | `--ol-surface-pill-subtle-hover` 透明胶囊悬停态 |
| `gray-alpha-4` | `rgb(0 0 0 / 0.1)` | `rgb(255 255 255 / 0.12)` | 暗色 `--ol-surface-pill-active` 选中胶囊、内部分割 |
| `gray-alpha-5` | `rgb(0 0 0 / 0.14)` | `rgb(255 255 255 / 0.16)` | 强结构线、次级边界 |
| `gray-alpha-6` | `rgb(0 0 0 / 0.22)` | `rgb(255 255 255 / 0.22)` | 活跃分隔线、悬停边框 |
| `gray-alpha-7` | `rgb(0 0 0 / 0.36)` | `rgb(255 255 255 / 0.34)` | 刻度线、辅助导轨 |
| `gray-alpha-8` | `rgb(0 0 0 / 0.52)` | `rgb(255 255 255 / 0.48)` | 弱图标（校验 `>= 3.0:1`） |
| `gray-alpha-9` | `rgb(0 0 0 / 0.68)` | `rgb(255 255 255 / 0.68)` | 次级说明文字（`>= 4.5:1`） |
| `gray-alpha-10` | `rgb(0 0 0 / 0.92)` | `rgb(255 255 255 / 0.94)` | 高对比主墨色（`>= 12:1`） |

### 3. 6 大旗舰宝石 OKLCH 双锚点与外科半透明胶囊

| 宝石 ID | 名称 | WCAG AA Step-9 实色（`--ol-color-accent-solid`） | 实色配 `#ffffff` 对比度 | 外科浅色胶囊（`tint-bg` / `tint-fg`） | 外科暗色胶囊（`tint-bg` / `tint-fg`） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `cobalt` *(默认)* | Surgical Cobalt | `#006bfc`（距 `#0071fc` `ΔE 1.43`） | `4.66:1` | `rgb(0 113 252 / 0.1)` / `#0058c7` | `rgb(0 113 252 / 0.16)` / `#7db4ff` |
| `iris` | Twilight Iris | `#4656de` | `5.76:1` | `rgb(70 86 222 / 0.1)` / `#373ec7` | `rgb(70 86 222 / 0.18)` / `#a5acff` |
| `amethyst` | Prism Amethyst | `#7143d4` | `6.08:1` | `rgb(113 67 212 / 0.1)` / `#5d2ec4` | `rgb(113 67 212 / 0.18)` / `#c4a5ff` |
| `cerulean` | Glacier Cerulean | `#007a9f` | `4.90:1` | `rgb(0 122 159 / 0.1)` / `#006280` | `rgb(0 122 159 / 0.18)` / `#5cd8f5` |
| `solar` | Solar Copper | `#b84400` | `5.43:1` | `rgb(184 68 0 / 0.1)` / `#9e3700` | `rgb(184 68 0 / 0.18)` / `#ffa05c` |
| `crimson` | Optical Crimson | `#c31851` | `5.88:1` | `rgb(195 24 81 / 0.1)` / `#a31042` | `rgb(195 24 81 / 0.18)` / `#ff85b0` |

### 4. 强调色预算、状态色隔离与图表 CVD 防线

1. **2% 外科预算**：首页至多 1 枚实心外科蓝胶囊 CTA（配 1 枚极淡 `--ol-accent-tint-bg` 顶栏入口）；组件 Studio、参数检视器、导航与开关全部保持纯中性银碳，确保 9px 模糊测试下视觉重心唯一清晰。
2. **语义状态色恒定不变**：`success` `#15803d`、`warning` `#f5a524`（深墨前景 `#452a00`）、`danger` `#dc2626`、`info` `#2563eb`，绝不随 6 款宝石切换漂移。
3. **图表 8 席色序与 Machado (2009) CVD 防线**：`--ol-color-series-1..8` 在全部图表表面达 `>= 3.0:1`，相邻槽位与前 4 席两两在正常视觉下 OKLab `ΔE >= 15`、在 Protanopia / Deuteranopia 满强度模拟下 `ΔE >= 8`。

### 5. WCAG 2.2 AA 强制对比度下限

| 目标类别 | 最低对比度 | 覆盖令牌 |
| :--- | :--- | :--- |
| 常规正文、次级文本、弱辅助文本、占位符 | **`>= 4.5:1`** | `--ol-color-fg`、`--ol-color-fg-muted`、`--ol-color-fg-subtle`、`--ol-color-*-text` |
| 实色按钮与半透明外科胶囊前景 | **`>= 4.5:1`** | `--ol-color-*-on-solid`、`--ol-accent-tint-fg` 相对合成底色 |
| 高对比核心标题 | **`>= 7.0:1`** | `--ol-color-fg`、`--ol-color-*-text-strong` |
| 表单控件边界、弱图标、焦点环、图表折线 | **`>= 3.0:1`** | `--ol-color-border-input`、`--ol-color-icon-subtle`、`--ol-color-focus-ring`、`--ol-color-series-1..8` |

## OpenLinkOS 令牌映射

- 中性纯碳/纯瓷色标：`--ol-palette-neutral-1..12`（锚点 `#808080`，`C = 0.000`）、`--ol-color-gray-alpha-1..10`
- 前景墨水：`--ol-color-fg`（`#141414` / `#fefefe`）、`--ol-color-fg-muted`（`#5c5c5c` / `#a3a3a3`）、`--ol-color-fg-subtle`（`#696969` / `#878787`）、`--ol-color-fg-disabled`（`#8f8f8f` / `#616161`）
- 外科宝石强调与半透明胶囊：`--ol-color-accent-solid`（默认 `#006bfc`）、`--ol-color-accent-solid-hover`、`--ol-color-accent-on-solid`、`--ol-accent-tint-bg`、`--ol-accent-tint-fg`、`--ol-color-accent-bright`、`--ol-color-accent-deep`、`--ol-color-aurora-a/b/c`
- 固定状态色与图表：`--ol-color-{success|warning|danger|info}-*`、`--ol-color-series-1..8`、`--ol-color-focus-ring`、`--ol-color-selection`

## 防范红线（Do / Don't）

- **Do**：通过零色偏中性明度阶梯建立 98% 视觉层次，仅在首页主 CTA、关键确认与系统状态中外科式释放高饱和色彩。
- **Do**：用 `--ol-accent-tint-bg` + `--ol-accent-tint-fg` 表达柔和强调入口，绝不硬编码半透明 `rgba(...)`。
- **Don't**：严禁在组件或主题 CSS 中硬编码 `#hex`、`rgb()`、`hsl()`、`oklch()`，严禁使用 `light-dark()`。
- **Don't**：严禁在暗色内页 Studio 或检视器中铺设刺眼荧光蓝按钮、荧光蓝光球或亮蓝开关。
- **Don't**：严禁为通过测试调低 `packages/tokens/test/tokens.test.ts` 的 WCAG AA 或 Machado CVD 阈值。

## 可机检不变量

1. **零硬编码色值门禁**：`packages/registry`、`packages/ui/src/css`、`packages/vitepress-theme/src/theme/style.css` 中非令牌颜色字面量 `=== 0`。
2. **零色偏中性门禁**：全部中性表面与文字令牌 OKLCH Chroma `<= 0.002`（实测 `0.00000`）。
3. **WCAG 2.2 AA 全矩阵通过**：7 品牌 × 6 宝石 × 2 模式（84 组合）全部正文、实底、实底悬停与 `--ol-accent-tint-fg` 合成对比度 `>= 4.5:1`，表单边/焦点环/图表 `>= 3.0:1`。
4. **Machado CVD 色差通过**：`series-1..8` 相邻项与 `series-1..4` 两两满足 `normal >= 15`、`protan/deutan >= 8`。
5. **零 `light-dark()` 门禁**：全仓 CSS 源码与产物零 `light-dark(` 命中。

## 一手参考

- W3C CSS Color Module Level 4 — OKLCH & Gamut Mapping：`https://www.w3.org/TR/css-color-4/#css-gamut-mapping`
- W3C Design Tokens Community Group (DTCG) 2025.10：`https://www.designtokens.org/TR/2025.10/`
- W3C WCAG 2.2 — Contrast (1.4.3 / 1.4.11)：`https://www.w3.org/TR/WCAG22/`
- Machado, Oliveira & Fernandes (2009) — CVD Simulation Model：`https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html`
- `libraries.dev` — 2% Surgical Cobalt Restraint & Monochrome FX：`https://libraries.dev/`
