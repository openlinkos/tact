# 指针热区（Hit Target）

## 唯一职责

本规范仅定义指针点击命中区域的几何人因规则，涵盖精确指针最小靶心尺寸、粗略触控热区扩充、列表项零死区连续性、悬停能力媒体隔离、菜单 `mousedown` 即时触发、多级子菜单预测三角锥、输入框装饰图标点击穿透。

本规范不负责输入模态上下文推导（见 [modality.md](../context/modality.md)）、控件内部视觉排版留白（见 [spacing.md](../visual/spacing.md)）、图标光学视觉对齐补偿（见 [optics.md](../visual/optics.md)）、键盘焦点路由逻辑（见 [focus.md](./focus.md)）。

---

## 第一性原理

1. **费茨定律（Fitts's Law）决定交互效率**：指向目标的时间 $T = a + b \log_2(1 + D/W)$ 与目标有效宽度 $W$ 成反比。扩大不可见热区（Hit-Slop）可在不破坏高密度桌面视觉留白的前提下成倍降低误触率与瞄准认知开销。
2. **视觉边框不等于可点击边界**：小巧的 `16px` 图标按钮、单选圆点或关闭 `×` 在视觉上应克制紧凑，但其物理交互靶心必须由内边距或透明伪元素向外延展，直至跨越人因下限。
3. **精确指针与粗略触控二元解耦**：鼠标光标精度达 `1px` 且具备真实悬停态；手指指腹接触面积约 `8–10mm`（`44–48pt`）且无真实悬停态。绝不可用视口宽度（`@media (max-width: 768px)`）臆测输入设备，必须基于硬件交互能力查询（`@media (pointer: coarse)`、`@media (hover: hover)`）精准分层。
4. **连续热区消灭缝隙死区（Zero Dead Zones）**：在垂直菜单、侧边栏导航、横向标签栏中，相邻列表项之间留出的视觉间隙若不可点击，会导致用户在快速扫点时“点空”——必须通过内部 `padding` 制造视觉呼吸，而非用外部 `margin`/`gap` 制造不可点击鸿沟。
5. **意图优先于瞬时坐标（Intent Prediction）**：指针从父菜单项斜向移动至右侧子菜单时，必然短暂划过下方兄弟项。系统必须基于运动轨迹构建几何预测三角锥（Safe Triangle），而不是僵硬地在 `pointerleave` 瞬间摧毁子菜单。

---

## 量化规范

### 1. 指针靶心尺寸阶梯（WCAG 2.5.8 / 2.5.5 / Apple HIG）

| 交互模态 | 绝对下限（Floor） | 推荐标准尺寸 | OpenLinkOS 令牌 / 媒体查询实现 |
| :--- | :--- | :--- | :--- |
| **精确指针（`pointer: fine` 鼠标/触控板）** | **`24 × 24 CSS px`**（WCAG 2.2 SC 2.5.8 Level AA） | 常规控件 `32px`（`--ol-size-control-md`），紧凑表内控件 `28px`（`sm`），微操作图标 `>= 24px`（`xs`） | `--ol-size-target-min: 1.5rem`（`24px`）；小于 `24px` 的视觉图标仅在满足 **24px 直径圆间距豁免** 或通过伪元素扩充至 `>= 24px` 时合规 |
| **粗略触控（`@media (pointer: coarse)` 手机/平板）** | **`44 × 44 CSS px`**（WCAG 2.5.5 AAA / Apple HIG `44×44pt`） | 常规触控控件 `44px`（`min-block-size: 44px; min-inline-size: 44px`），主要底部操作区 `44–48px` | `@media (pointer: coarse)` 自动将 `--ol-size-control-md` / 导航项 / Tab 扩充至 `>= 44px`，相邻独立目标间距 `>= 8px` 防误触 |
| **桌面“舒适密度”（`[data-density="comfortable"]`）** | `36px`（`md`） / `44px`（`lg`） | 面向触屏笔记本或高可读偏好 | 通过 `[data-density="comfortable"]` 切换 Token，无需内联样式 |

### 2. 透明伪元素热区扩充（Zero-Layout Hit-Slop）

当视觉元素必须保持小巧（如 Toast 右上角 `14px` 关闭图标、表格行内 `16px` 排序箭头、Slider 滑块拇指），严禁增大视觉圆点破坏比例；必须在 Strict CSP 兼容的静态 CSS 中利用绝对定位 `::before` 透明扩充热区：

```css
.ol-hit-expand {
  position: relative;
}

.ol-hit-expand::before {
  content: "";
  position: absolute;
  inset: 50% auto auto 50%;
  inline-size: max(100%, var(--ol-size-target-min, 1.5rem));
  block-size: max(100%, var(--ol-size-target-min, 1.5rem));
  transform: translate(-50%, -50%);
}

@media (pointer: coarse) {
  .ol-hit-expand::before {
    inline-size: max(100%, 2.75rem); /* 44px */
    block-size: max(100%, 2.75rem);
  }
}
```

*关键约束：相邻两个带 `.ol-hit-expand` 的图标按钮，其扩充后的热区不得重叠遮挡；若水平紧邻，须保证中心距 `>= 28px`（桌面）或 `>= 48px`（触控）。*

### 3. 列表、导航与标签栏零死区契约

- **垂直菜单 / 侧边栏（`Menu` / `Sidebar` / `Listbox`）**：容器内相邻条目严禁使用 `gap: 4px` 留出死区；每项占满容器整宽（`inline-size: 100%`），视觉留白通过每项内部 `padding-block` 与悬停内嵌底色实现（或用透明 `border-block` 隔开视觉胶囊而保持点击热区无缝相接）。
- **横向标签栏（`Tabs` / `NavTabs`）**：相邻 Tab 间严禁存在不可点击的宽空白带导致鼠标在标签之间来回微移时高亮频繁闪烁；视觉间距优先纳入 Tab 自身的 `padding-inline`，仅将 Hover 胶囊控制在内部子层或紧邻边缘。
- **表单标签联动**：所有 `<input type="checkbox">` / `<input type="radio">` / `Switch` 必须与 `<label>` 绑定为统一点击热区，点击文字即切换选中态。

### 4. `@media (hover: hover)` 悬停隔离

在纯触控设备（iOS Safari / Android Chrome）上，未隔离的 `:hover` 规则会在点击后永久“粘滞”在按钮上，造成界面出现假选中态。
- **硬性规则**：所有纯悬停视觉效果（背景变浅、边框加亮、隐藏操作按钮显形）**必须包裹于 `@media (hover: hover) and (pointer: fine)`（或 Tailwind v4 原生 `@custom-variant hover` / `@media (hover: hover)`）内**。
- **禁止“仅靠 Hover 才能发现的关键操作”**：表格行操作（编辑、删除）在 `@media (hover: none)` 设备上必须常显或收纳于明确可见的 `...` 更多菜单按钮中，严禁只藏在行 `:hover` 内。

### 5. `mousedown` / `pointerdown` 菜单即时触发

- **下拉触发器（`MenuTrigger`、`SelectTrigger`、`PopoverTrigger`）**：在桌面鼠标交互下，应于 **`pointerdown`（`mousedown`）** 阶段即刻展开浮层，而非等待用户松手（`click`）后再延迟 `80–150ms` 响应。该机制同时支持经典的 **Press-Drag-Release**（按下展开 -> 拖至目标菜单项 -> 松手即执行）流畅操作。
- **安全边界**：破坏性提交按钮（Delete / Submit）、路由链接（`<a href>`）、触控滚动列表内条目**必须坚持在 `click`（抬起且未拖离）触发**，允许用户在按下后移开光标取消误触，并避免滑动屏幕时误触发按钮。

### 6. 多级子菜单预测三角锥（Safe Triangle / `safePolygon`）

当悬停于嵌套子菜单触发项（如 `MenuSubTrigger`）并展开右侧（RTL 下为左侧）子面板时：
- 必须启用基于几何预测三角锥的意图保持机制（`@base-ui/react` / Floating UI 内置 `safePolygon`）：以当前指针坐标为顶点、子菜单面向触发侧的上下两角为底边构造三角形安全区。
- 指针只要位于该三角锥内朝向子菜单移动，即便掠过相邻父级菜单项，**也绝不切换或关闭当前子菜单**；当指针停留超时（`buffer` 退出或停驻超过 `300ms`）或移出三角锥背向运动时，立即切至新悬停项。

### 7. 输入框装饰图标点击穿透（Input Icon Click-Through）

在搜索框、带前后缀的 `InputGroup` 或 `Select` 触发器中：
- **纯装饰性图标**（左侧放大镜、静态单位前缀 `$` / `https://`、下拉指示 `ChevronDown`）**必须设置 `pointer-events: none; user-select: none;`**，确保用户点击图标任意像素时直接穿透并聚焦内部 `<input>` 或触发底层 `<button>`，绝不可拦截点击变成死区。
- **可交互后缀控件**（一键清除 `×`、密码显隐眼睛、一键复制按钮）保持独立 `<button type="button">` 并恢复 `pointer-events: auto`，其热区严格满足 `>= 24×24px`（触控 `>= 44px`），且与输入文本末位保留 `>= 8px` 缓冲区防止误点清除。

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **小图标按钮热区** | 视觉 `16px` 图标用 `padding` 或 `::before` 扩充至桌面 `>= 24px`、触控 `>= 44px` | 直接给 `<svg>` 绑 `onClick` 形成 `16×16px` 针尖靶心，违反 WCAG 2.5.8 |
| **触控端判定** | 使用 `@media (pointer: coarse)` 与 `@media (hover: hover)` 硬件特征查询 | 用 `@media (max-width: 640px)` 猜触控设备，导致 iPad 横屏或窄窗桌面行为错乱 |
| **悬停粘滞** | 将 `:hover` 背景与显隐规则隔离在 `@media (hover: hover)` 内 | 触控点按按钮后按钮永久停留在高亮 Hover 态，误导用户以为已被选中 |
| **菜单零死区** | 菜单项满宽排布、无缝衔接，视觉间隔由内边距承担 | 用 `gap: 8px` 隔开相邻菜单项，让鼠标滑过缝隙时高亮疯狂闪烁或点空 |
| **嵌套子菜单** | 启用 `safePolygon` 预测三角锥，支持斜线直达子菜单 | 强制用户走“直角折线”（先水平再垂直）才能进子菜单，斜移一像素即关闭 |
| **输入框图标** | 装饰图标设 `pointer-events: none` 让点击直达 `<input>` | 放大镜图标挡住输入框左侧 `32px` 区域，点图标却无法唤出光标 |

---

## 可机检不变量

1. **桌面最小靶心 E2E 断言（WCAG 2.5.8）**：在桌面视口（`pointer: fine`）遍历所有可交互节点（`button, a, input, select, [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"]`），断言其可见命中框（含 `::before` 扩充框）满足 `width >= 24 && height >= 24`，或以中心为圆心的 `24px` 直径圆不与任何其他目标相交。
2. **触控最小靶心 E2E 断言（WCAG 2.5.5）**：在 Playwright 模拟 `hasTouch: true` / `pointer: coarse` 环境下，断言所有主要交互控件与导航项命中框 `width >= 44 && height >= 44`。
3. **列表零死区采样测试**：在 `Menu`、`Sidebar`、`Tabs` 相邻两项中点坐标派发点击/悬停采样，断言 `document.elementFromPoint(midX, midY)` 命中有效交互项而非无响应背景容器。
4. **Hover 隔离静态审计（CSS Lint）**：扫描 `packages/registry/src/styles/`，裸露的 `:hover` 规则须位于 `@media (hover: hover)` 保护内（或确认通过 Tailwind v4 自动 `@media (hover: hover)` 编译输出）。
5. **装饰图标穿透断言**：在 `InputGroup` 装饰前缀图标几何中心执行 Playwright `page.mouse.click(iconCenterX, iconCenterY)`，断言 `document.activeElement` 为内部 `<input>` 元素。

---

## 一手参考

- **W3C WCAG 2.2 — SC 2.5.8 Target Size (Minimum, 24×24px) & SC 2.5.5 Target Size (Enhanced, 44×44px)**：<https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>
- **Apple HIG — Layout & Hit Targets (44×44pt minimum)**：<https://developer.apple.com/design/human-interface-guidelines/layout>
- **Floating UI / Base UI — `safePolygon` (Safe Triangle Prediction Cone)**：<https://floating-ui.com/docs/useHover#safepolygon>
- **Rauno Freiberg — Web Interface Guidelines (Hit Targets, Dead Zones, `mousedown` Trigger)**：<https://github.com/raunofreiberg/interfaces/blob/main/README.md>
- **MDN — Interaction Media Features (`pointer`, `hover`)**：<https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer>
- **OpenLinkOS Target Size & Pointer Density**：[csp-and-accessibility.md](../../csp-and-accessibility.md)
