# 几何形态（Shape）

## 唯一职责

本规范仅规定 OpenLinkOS 的 4px 圆角阶梯、嵌套同心减法定律、几何轮廓锁定机制、暗室双层展柜几何构造。

边界声明：阴影边框色值见 [elevation.md](./elevation.md)；留白分组节奏见 [spacing.md](./spacing.md)；视错觉质心校正见 [optics.md](./optics.md)。

## 第一性原理

1. **同心曲率连续性（Concentric Curvature Law）**：当圆角矩形嵌套于另一圆角矩形内且四边保持均匀内边距 $d \ge 0$ 时，内外圆弧共享同一曲率圆心的充要条件为 $R_{\text{inner}} = \max(0,\; R_{\text{outer}} - d)$。若机械赋予父子容器相同圆角（$R_{\text{inner}} = R_{\text{outer}}$），在 $45^\circ$ 对角线方向会产生 $\Delta_{\text{diag}} = -(\sqrt{2} - 1)d \approx -0.414\,d$ 的角部挤压变窄，一眼即显生硬业余。
2. **4px 光学对齐圆角阶梯**：圆角尺寸必须随容器尺度与语义角色单调递增，全部锚定在 `4px` 基线与 `2px` 微步阶梯上，确保任意两层或三层嵌套（`frame → overlay/container → control → xs`）做减法后仍精准落回令牌格点。
3. **几何轮廓锁定（Geometric Contour Lock）**：同一容器的外盒裁剪、背景层、`backdrop-filter` 采样区、`::before` 遮罩菲涅耳细边、`::after` 穹顶高光及 `:focus-visible` 焦点环必须锁定在完全一致的 `border-radius` 几何轮廓上。**严禁在带有 `::before` 遮罩菲涅耳边框的容器上单独启用 `corner-shape: squircle`**，否则因伪元素遮罩未同步继承超椭圆曲率，四角必然泄露暗色月牙伪影。
4. **同心刚体耦合（`O(50, 50)`）**：凡带有外环刻度、准星或轨道的圆形光学件（如 `ThinkingOrb`、`LiquidJewelOrb`），外环 SVG（`viewBox="0 0 100 100"`，`cx="50" cy="50"`）与核心球体必须封装在同一平移/缩放刚体容器中，严禁分离变换造成悬浮或交互时圆心漂移。
5. **双层倒角暗室展柜（Double-Bezel Optical Chamber）**：借鉴 `libraries.dev` 的精密展柜几何，展示发光光学或 AI 原语时使用外框 + 哑光边框槽 + 内嵌 `#070708` 暗室的同心双层圆角结构，使视觉焦点被物理框定在展柜内部。

## 量化规范

### 1. 4px 对齐光学圆角阶梯

全圆角胶囊（`full: 9999px`）始终取短边一半，豁免于同心减法规则；其余所有矩形容器严格遵守下表：

| 令牌名 | 数值（`rem` / `px`） | 语义别名 | 适用角色 | 典型同心配对（$R_{\text{outer}} - d$） |
| :--- | :--- | :--- | :--- | :--- |
| `--ol-radius-none` | `0` (`0px`) | 锐角 / 贴边收束 | 当贴边子元素满足 $d \ge R_{\text{outer}}$ 时 | 如 `12px` 卡片内边距 `>= 12px` 贴边图块 |
| `--ol-radius-xs` | `0.25rem` (`4px`) | 微型控件 | 键帽 `Kbd`、表格复选框、微型标签 | `sm(6px) - 2px` 或 `md(8px) - 4px` |
| `--ol-radius-sm` | `0.375rem` (`6px`) | 紧凑内嵌项 | `SegmentedControl` 滑动胶囊、紧凑选项 | **`md(8px) - 2px`** 或 `lg(12px) - 6px` |
| `--ol-radius-md` | `0.5rem` (`8px`) | `--ol-radius-control` | 标准按钮、输入框、菜单项、标签槽、分段外轨 | `lg(12px) - 4px` 或 `xl(16px) - 8px` |
| `--ol-radius-lg` | `0.75rem` (`12px`) | `--ol-radius-container` | `.ol-surface-card`、`DataTable`、面板、Popover、Menu | `xl(16px) - 4px` 或 `2xl(20px) - 8px` |
| `--ol-radius-xl` | `1rem` (`16px`) | `--ol-radius-overlay` | `Dialog`、`Drawer`、`CommandPalette`、Overlay HUD | `2xl(20px) - 4px` |
| `--ol-radius-2xl` | `1.25rem` (`20px`) | `--ol-radius-frame` | 主舞台、Bento 外框、双层展柜外框、浮动应用主面 | 外框 `20px - 8px -> 12px` 卡片；`20px - 10px -> 10px` 暗室 |
| `--ol-radius-full` | `9999px` | `--ol-radius-badge` | 状态胶囊、头像、开关轨道、状态圆点 | 豁免减法（半径恒为短边一半） |

### 2. 数学同心减法公式与下限钳制

- **贴边子层（Flush Child）**：

$$R_{\text{inner}} = \max\left(0,\; R_{\text{outer}} - d\right)$$

- **独立交互子控件（Standalone Child Control，大内边距容器内部）**：

$$R_{\text{inner, clamped}} = \begin{cases} 0 & \text{若 } R_{\text{outer}} = 0 \\ \max\left(R_{\min},\; R_{\text{outer}} - d\right) & \text{独立按钮 / 输入框，} R_{\min} = \text{4px (`--ol-radius-xs`)} \end{cases}$$

- **高频标杆配对**：
  - `SegmentedControl`：外轨 `R_outer = 8px`（`--ol-radius-control`），`padding = 2px`（`--ol-space-0-5`）→ 滑动胶囊严格 **`6px`**（`--ol-radius-sm`）。
  - `Menu / Popover`：外盒 `R_outer = 12px`（`--ol-radius-container`），`padding = 4px`（`--ol-space-1`）→ 内部菜单项严格 **`8px`**（`--ol-radius-control`）。
  - `Dialog / CommandPalette`：外盒 `R_outer = 16px`（`--ol-radius-overlay`），顶部搜索栏距边 `8px`（`--ol-space-2`）→ 内嵌输入槽 **`8px`**（`--ol-radius-control`）。

### 3. 双层倒角暗室展柜几何规范（Double-Bezel Optical Chamber）

| 结构层 | 圆角计算 | 内边距 / 边框 | 表面令牌 |
| :--- | :--- | :--- | :--- |
| 外层展柜框（Outer Frame） | `R_outer = 20px`（`--ol-radius-frame`） | `padding: 8px`（`--ol-space-2`，宽松画廊 `10px`）+ `1px` `gray-alpha-4` | `--ol-color-surface`（暗 `#14171e` / 浅 `#ffffff`） |
| 内层光学暗室（Inner Chamber） | `R_inner = calc(20px - 8px) = 12px`（`--ol-radius-container`；`10px` 槽时为 `10px`） | `1px` 内凹微边 + `overflow: clip; isolation: isolate` | `--ol-color-chamber`（恒定 `#070708`） |
| 暗室底部信息条（可选） | 位于外层展柜底部，与内腔保持 `8px` 间距 | 标题、状态药丸、参数控件 | 跟随外层展柜极性 |

### 4. Strict CSP 纯 CSS 同心实现契约

严禁在 React JSX 中写 `style={{ borderRadius: outer - pad }}`。所有动态同心计算一律走静态类与声明式 `data-*` 属性：

```css
.ol-concentric-parent {
  --ol-r-outer: var(--ol-radius-container);
  --ol-r-inset: var(--ol-space-2);
  border-radius: var(--ol-r-outer);
  padding: var(--ol-r-inset);
}
.ol-concentric-child {
  border-radius: max(0px, calc(var(--ol-r-outer) - var(--ol-r-inset)));
}
.ol-concentric-child-control {
  border-radius: max(var(--ol-radius-xs), calc(var(--ol-r-outer) - var(--ol-r-inset)));
}
```

## OpenLinkOS 令牌映射

### 现有 DTCG / CSS 令牌（`packages/tokens/tokens/radius.tokens.json`、`openlinkos.css`）

- 物理圆角阶梯：`--ol-radius-none`、`--ol-radius-xs`、`--ol-radius-sm`、`--ol-radius-md`、`--ol-radius-lg`、`--ol-radius-xl`、`--ol-radius-2xl`、`--ol-radius-full`
- 语义圆角别名：`--ol-radius-control`、`--ol-radius-container`、`--ol-radius-overlay`、`--ol-radius-frame`、`--ol-radius-badge`
- Strict CSP 同心原语：`.ol-concentric-parent`、`.ol-concentric-child`、`.ol-concentric-child-control`，配 `[data-ol-radius="md|lg|xl|2xl|control|container|overlay|frame"]` 与 `[data-ol-inset="0-5|1|1-5|2|2-5|3|3-5|4|5|6"]`

### v3 重构新增目标原语

- `.ol-optical-chamber`：固化双层倒角暗室展柜组合原语（复用 `.ol-concentric-parent[data-ol-radius="frame"][data-ol-inset="2"]` 与 `.ol-concentric-child`），供 `ThinkingOrb`、`BorderBeam` 等 AI 光学展品直接消费。

## 防范红线（Do / Don't）

- **Do**：任何直接贴近父容器转角的子元素（图片、暗室腔体、分段滑块、菜单项、高亮槽）都必须严格套用 $R_{\text{inner}} = \max(0, R_{\text{outer}} - d)$。
- **Do**：确保玻璃元素的 `::before` 菲涅耳边框与 `::after` 穹顶高光始终显式声明 `border-radius: inherit`。
- **Don't**：严禁对父子紧邻容器赋予相同的固定 `border-radius`（例如外盒 `12px` + `padding: 4px` 内部菜单项也写 `12px`），产生 `-41.4%` 转角挤压丑相。
- **Don't**：严禁在任何带 `::before` 遮罩边框的容器上启用 `corner-shape: squircle`（四角必漏暗色月牙伪影）。
- **Don't**：严禁在 JSX 中用内联 `style={{ borderRadius }}` 动态算圆角（违反 `STRICT_CSP`）。

## 可机检不变量

1. **同心误差零容忍门禁**：对 `.ol-concentric-parent > .ol-concentric-child`、`SegmentedControl` 轨道与滑块、`Menu` 面板与首尾菜单项，计算样式断言 `Math.abs(rInner - Math.max(0, rOuter - pad)) <= 0.5px`。
2. **禁止不匹配 `corner-shape` 门禁**：静态 CSS 扫描 `packages/`，存在 `mask-composite` 或 `::before` 菲涅耳边框的选择器及其宿主禁止出现 `corner-shape: squircle`。
3. **圆角令牌合法性**：组件样式中禁止出现非令牌阶梯圆角字面量（如 `border-radius: 7px`、`11px`、`15px`）。
4. **Strict CSP 零内联圆角**：构建校验确认无 JSX `style={{ borderRadius` 出现。

## 一手参考

- Apple SwiftUI — `ConcentricRectangle`：`https://developer.apple.com/documentation/swiftui/concentricrectangle`
- Apple Human Interface Guidelines — Layout & Shapes：`https://developer.apple.com/design/human-interface-guidelines/`
- Anthony Hobday — Visual Design Rules (Concentric Border Radii)：`https://anthonyhobday.com/sideprojects/saferules/`
- OpenLinkOS 光学设计方法论 v2.1（公理二 —— 数学同心圆角与几何轮廓锁定）：`../../methodology/optical-design-methodology.zh-CN.md`
- `libraries.dev` — Double-Bezel Darkroom Chamber Geometry：`https://libraries.dev/`
