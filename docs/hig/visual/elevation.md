# 景深光影（Elevation）

## 唯一职责

本规范仅定义全局单光源照明模型、5 层顶光硬件倒角内阴影体系、无边浮层投影阶梯、胶囊高光棱、非顶层堆叠顺序。

边界声明：表面基底明度阶梯见 [surface.md](./surface.md)；玻璃模糊透光见 [material.md](./material.md)；圆角轮廓几何见 [shape.md](./shape.md)；焦散、指针微交互性能见 [motion.md](../behavior/motion.md)。

## 第一性原理

1. **5 层顶光硬件倒角律（5-Layer Top-Lit Hardware Bezel Law）**：v5 彻底终结生硬的 `1px solid` 灰框套框美学。所有内容卡片、双倒角标本、检视器面板、浮层菜单与触感胶囊默认声明 **`border: 0`**，改由多层极克制 `inset` 顶光高光、底沿微暗压边、1px 极淡中性柔环与微小接触投影组合模拟 CNC 阳极氧化铝 / 素烧陶瓷物理倒角。
2. **全局单一方向顶光源（Single Global Overhead Light Source）**：全站所有非内嵌投影与顶缘受光棱严格锁定 `offsetX = 0`、自正上方入射（顶沿 `inset 0 1px 0` 亮棱 + 底沿 `inset 0 -1px 0` 暗压 + 向下柔和环境投影），绝不允许相邻元件投影方向矛盾。
3. **零色偏纯无彩阴影**：配合 v5 零色偏纯碳与纯瓷表面，所有接触影、环境影与内倒角高光一律采用纯无彩 `rgb(0 0 0 / α)`、`rgb(255 255 255 / α)` 与 `rgb(196 196 196 / α)`，彻底清除旧版冷石板 `#0f172a` 偏蓝影底。
4. **双层接触加环境扩散模型（Contact + Ambient）**：浮层（L3 检视器、L4 Popover / Menu / Dialog / Dock）叠加近距紧致接触影（`1–2px`）与大半径负扩展环境漫射影（`blur ≈ 2 × offsetY`，`spread < 0`），避免单层模糊阴影产生脏灰光晕。
5. **无边舞台留白原则**：Playground 哑光舞台（`#171717` / `#efefef`）与代码块完全无外框无阴影，仅凭与画布的 `L0 → L1` 明度差自然独立，显著降低视觉噪声。

## 量化规范

### 1. v5 六大硬件倒角与景深核心令牌

| 令牌 | 角色 | 暗色模式（Pure Carbon Top-Lit） | 浅色模式（Pure Ceramic Top-Lit） |
| :--- | :--- | :--- | :--- |
| **`--ol-shadow-bezel-outer`** *(别名 `--ol-shadow-card`)* | L2 无边卡片 / 24px 标本外倒角（`border: 0`） | `0 1px 3px 0 rgb(0 0 0 / 0.04), inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 1px rgb(0 0 0 / 0.06), inset 0 -1px 0 0 rgb(0 0 0 / 0.06), inset 0 0 0 1px rgb(196 196 196 / 0.07)` | `0 1px 2px 0 rgb(0 0 0 / 0.04), 0 2px 6px -1px rgb(0 0 0 / 0.03), inset 0 1px 0 0 rgb(255 255 255 / 0.9), inset 0 -1px 0 0 rgb(0 0 0 / 0.04), inset 0 0 0 1px rgb(0 0 0 / 0.06)` |
| **`--ol-shadow-bezel-inner`** | 14px 凹陷光学井内倒角（`border: 0`） | `inset 0 0 0 1px rgb(255 255 255 / 0.02), inset 0 0 0 1px rgb(200 200 200 / 0.1)` | `inset 0 0 0 1px rgb(0 0 0 / 0.06)` |
| **`--ol-shadow-pill`** *(别名 `--ol-shadow-control`)* | 静止态全胶囊按钮顶光棱（`border: 0`） | `0 1px 2px 0 rgb(0 0 0 / 0.24), inset 0 1px 0 0 rgb(255 255 255 / 0.08), inset 0 0 0 1px rgb(255 255 255 / 0.06)` | `0 1px 2px 0 rgb(0 0 0 / 0.04), inset 0 1px 0 0 rgb(255 255 255 / 0.85), inset 0 0 0 1px rgb(0 0 0 / 0.06)` |
| **`--ol-shadow-pill-active`** *(别名 `--ol-shadow-segment-thumb`)* | 激活态胶囊 / 分段滑块高光棱 | `0 1px 2px 0 rgb(0 0 0 / 0.32), inset 0 1px 0 0 rgb(255 255 255 / 0.14), inset 0 0 0 1px rgb(255 255 255 / 0.1)` | `0 1px 3px 0 rgb(0 0 0 / 0.07), inset 0 1px 0 0 rgb(255 255 255 / 0.95), inset 0 0 0 1px rgb(0 0 0 / 0.07)` |
| **`--ol-shadow-inspector`** *(别名 `--ol-shadow-card-elevated`)* | L3 工作室检视器面板（`#1b1b1b` / `#f8f8f8`） | `0 1px 3px 0 rgb(0 0 0 / 0.28), 0 8px 24px -8px rgb(0 0 0 / 0.42), inset 0 1px 0 0 rgb(255 255 255 / 0.05), inset 0 0 0 1px rgb(255 255 255 / 0.06)` | `0 1px 2px 0 rgb(0 0 0 / 0.04), 0 4px 14px -4px rgb(0 0 0 / 0.06), inset 0 1px 0 0 rgb(255 255 255 / 0.9), inset 0 0 0 1px rgb(0 0 0 / 0.06)` |
| **`--ol-shadow-floating`** *(别名 `--ol-shadow-glass`)* | L4 悬浮 Popover / Menu / Dialog / Dock | `0 2px 6px 0 rgb(0 0 0 / 0.44), 0 16px 40px -10px rgb(0 0 0 / 0.64), inset 0 1px 0 0 rgb(255 255 255 / 0.09), inset 0 0 0 1px rgb(255 255 255 / 0.08)` | `0 1px 3px 0 rgb(0 0 0 / 0.05), 0 12px 32px -8px rgb(0 0 0 / 0.1), inset 0 1px 0 0 rgb(255 255 255 / 0.95), inset 0 0 0 1px rgb(0 0 0 / 0.07)` |

### 2. 兼容通用投影阶梯与输入凹槽

- **凹槽阴影**：`--ol-shadow-recessed`（`inset 0 1px 2px rgb(0 0 0 / 0.05)` 浅 / `inset 0 1px 3px rgb(0 0 0 / 0.36)` 暗）与 `--ol-shadow-input` 用于可书写表单槽与轨道。
- **实底外科主按钮**：`--ol-shadow-control-solid` 仅施加顶部 `1px` 锐利内亮棱（`inset 0 1px 0 rgb(255 255 255 / 0.18–0.22)`）+ 极轻接触影，**严禁彩色霓虹外发光**。
- **通用阶梯**：`--ol-shadow-xs` / `sm` / `md` / `lg` / `xl` / `modal` 保留完整向后兼容，全部使用零色偏纯黑低透明接触 + 环境双层模型。

### 3. 堆叠顺序（Z-Index）与原生 Top Layer

- **原生弹层优先**：Dialog、Popover、Tooltip、Command Palette 优先运行于浏览器 Top Layer（`<dialog>` / Popover API / `@base-ui/react` Portal），杜绝 `z-index` 军备竞赛。
- **非 Top Layer 令牌层级**：`--ol-z-sticky: 100` → `--ol-z-dropdown: 1000` → `--ol-z-overlay: 1100` → `--ol-z-toast: 1300`。

## OpenLinkOS 令牌映射

- v5 硬件倒角与浮层：`--ol-shadow-bezel-outer`、`--ol-shadow-bezel-inner`、`--ol-shadow-pill`、`--ol-shadow-pill-active`、`--ol-shadow-inspector`、`--ol-shadow-floating`
- 语义别名：`--ol-shadow-card`（→ `bezel-outer`）、`--ol-shadow-card-elevated`（→ `inspector`）、`--ol-shadow-segment-thumb`（→ `pill-active`）、`--ol-shadow-control`（→ `pill`）、`--ol-shadow-glass`（→ `floating`）
- 凹槽与通用阴影：`--ol-shadow-recessed`、`--ol-shadow-input`、`--ol-shadow-control-solid`、`--ol-shadow-xs..xl`、`--ol-shadow-modal`
- 边框与层级：`--ol-color-border-input`（表单 WCAG 1.4.11 `>= 3.0:1` 保留）、`--ol-z-sticky` / `dropdown` / `overlay` / `toast`

## 防范红线（Do / Don't）

- **Do**：卡片、标本、检视器、浮层、胶囊控件默认 `border: 0`，通过 5 层顶光硬件倒角令牌建立精密边界。
- **Do**：在 `@media (forced-colors: active)` 下将所有无边硬件倒角容器切换回显式 `1px solid CanvasText`，保障高对比模式可感知。
- **Don't**：严禁在卡片外再叠粗重 `1px solid` 灰框制造“框套框”视觉杂讯。
- **Don't**：严禁在主按钮或卡片上添加彩色霓虹外发光；严禁在 `overflow-hidden rounded-full` 内部动画模糊 `box-shadow`。
- **Don't**：严禁令不同方向光源投影混用（所有外阴影 `offsetX` 必须为 `0`）。

## 可机检不变量

1. **5 层硬件倒角完备性**：`--ol-shadow-bezel-outer` 在暗色与浅色双极下均包含 `5` 层阴影（接触影 + 顶光亮棱 + 柔环 + 底沿微压），且浅色与暗色声明各不相同。
2. **零色偏阴影门禁**：`elevation.tokens.json` 中所有阴影颜色 OKLCH Chroma `=== 0`（严禁出现 `#0f172a` 等蓝灰偏色）。
3. **单光源方向一致性**：所有非内嵌阴影层的 `offsetX === 0` 且 `offsetY >= 0`。
4. **无障碍边框强显门禁**：`@media (forced-colors: active)` 与 `@media (prefers-contrast: more)` 覆盖所有无边卡片、检视器、浮层与胶囊。

## 一手参考

- `libraries.dev` — 5-Layer Inset Top-Lit Hardware Bezel Reference：`https://libraries.dev/`
- Transitions.dev — Concentric Double-Bezel Card Craft：`https://transitions.dev/`
- Josh W. Comeau — Designing Beautiful Shadows in CSS：`https://www.joshwcomeau.com/css/designing-shadows/`
- Apple Human Interface Guidelines — Elevation & Materials：`https://developer.apple.com/design/human-interface-guidelines/materials`
