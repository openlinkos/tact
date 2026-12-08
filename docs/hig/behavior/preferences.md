# 系统偏好适配（Preferences）

## 唯一职责

本规范仅定义操作系统级用户无障碍偏好的 CSS 媒体查询响应契约，涵盖 `prefers-reduced-motion`、`prefers-reduced-transparency`、`prefers-contrast: more`、`forced-colors: active`、`prefers-color-scheme` 具象极性声明、`requestAnimationFrame`（`rAF`）物理循环休眠协议。

本规范不负责常规动效时长曲线（见 [motion.md](./motion.md)）、液态玻璃分层原则（见 [material.md](../visual/material.md)）、OKLCH 基础色板构造（见 [color.md](../visual/color.md)）、输入设备精度指针媒体查询（见 [hit-target.md](./hit-target.md)）。

---

## 第一性原理

1. **系统偏好是硬性生理需求，绝非可选美化开关**：开启 `prefers-reduced-motion` 的用户可能对前庭运动产生眩晕呕吐；开启 `prefers-reduced-transparency` 或 `prefers-contrast: more` 的低视力用户需要零透底、高边界对比度；开启 `forced-colors: active`（Windows High Contrast）的用户依赖系统固定调色板生存。设计系统必须无条件服从，不得以“视觉风格”为由削弱或绕过。
2. **减弱动效 ≠ 剥夺状态信息**：`prefers-reduced-motion: reduce` 必须消除位移、缩放、旋转、视差、弹簧过冲与粒子循环，但仍须保留瞬时状态切换、静态进度反馈或极低频柔和透明度呼吸，确保用户依然知晓系统处于激活或加载态。
3. **无层叠覆写安全（Unlayered Fallback Safety）**：所有系统偏好降级规则必须位于 Tailwind CSS `@layer` 之外（Unlayered CSS，如 `packages/registry/src/styles/openlinkos.css` 末段），保证其级联优先级必然高于常规工具类与主题变体，同时遵守 Strict CSP（`style-src 'self'`、零运行时 `<style>` 注入、零 JSX `style={{}}`）。
4. **具象模式声明拒绝 `light-dark()` 隐式黑盒**：OpenLinkOS 明确禁止 CSS `light-dark()` 函数（见 [AGENTS.md](../../../AGENTS.md) 与 [csp-and-accessibility.md](../../csp-and-accessibility.md)），采用具象的极性选择器（`:root` / `.dark` / `[data-theme="dark"]` / `@media (prefers-color-scheme: dark)`）输出静态令牌，保障构建期对比度验证确定性、外部预绘制脚本（`theme-init.js`）无闪烁同步以及旧引擎兼容。
5. **休眠即省电与零空转（rAF Hibernation）**：在 `prefers-reduced-motion: reduce` 或页面标签页不可见（`document.hidden === true`）时，任何 JS 驱动的 Canvas/光学物理引擎（如 `OpticalDustCanvas`、`ThinkingOrb`、`LiquidGlassLens`、`MagneticDock`、`KineticSlider`）必须彻底停止 `requestAnimationFrame` 循环，实现 CPU/GPU 零空转。

---

## 量化规范

### 1. 五大操作系统媒体查询完整响应契约

| 媒体查询 | 强制 CSS / Token 响应 | 强制运行时 JS 行为 | OpenLinkOS 令牌与基准对照 |
| :--- | :--- | :--- | :--- |
| **`@media (prefers-reduced-motion: reduce)`** | 1. 全局所有元素、伪元素：`scroll-behavior: auto; transition-duration: 0.01ms; animation-duration: 0.01ms; animation-iteration-count: 1;`<br>2. 禁用按压/拖拽拉伸形变：`button:active`、滑块指示器 `transform: none`<br>3. 停止装饰循环（`.ol-live-dot`、`.ol-jewel-swirl-*`、`BorderBeam` 旋转流光设为静态高对比细边）<br>4. 必要加载指示（`.ol-spin`）降频至缓慢稳定指示（`1.6s` 或切静态进度提示） | **立即休眠所有 `rAF` 物理/粒子/光学循环**：订阅 `window.matchMedia('(prefers-reduced-motion: reduce)')` 的 `change` 事件，命中时 `cancelAnimationFrame` 并绘制 1 帧清晰静态占位态（绝不留白屏），仅保留离散交互结果 | 选用 `0.01ms` 而非 `0s`，确保依赖 `transitionend` / `animationend` 回调卸载浮层的逻辑依然正常触发 |
| **`@media (prefers-reduced-transparency: reduce)`** | 1. 所有透明/液态玻璃表面（`.ol-glass-clear`、`.ol-glass-regular`、`.ol-glass-thick`、`.ol-glass-island`、`.ol-glass-dock`、`[data-ol-glass]`、`[role="dialog"]`、`[role="menu"]`）全部替换为完全不透明表面 `--ol-color-surface` 或 `--ol-color-surface-overlay`<br>2. 强制 `-webkit-backdrop-filter: none; backdrop-filter: none;`<br>3. 隐藏菲涅尔反光与焦散伪元素（`::before` / `::after` 设为 `display: none`）<br>4. 强化容器边界：`border-color: var(--ol-color-border-strong)` | Canvas/光学透镜类组件（`LiquidGlassLens`、`ThinkingOrb`）关闭背景折射采样，切至纯哑光实底高对比边界 | 由 `packages/registry/scripts/build.ts` 构建期强检 `openlinkos.css` 必须包含该规则 |
| **`@media (prefers-contrast: more)`** | 1. `--ol-border-width` 由 `1px` 提升至 **`2px`**<br>2. `--ol-color-border` 升档至 `--ol-color-border-input`，`--ol-color-border-strong` 升档至 `--ol-color-border-input-hover`<br>3. 次要文字与图标向主前景收拢，确保所有文本与边框远超 WCAG AA 底线（目标逼近 AAA `>= 7:1` / `>= 4.5:1`） | 不得靠降低透明度表达弱提示（禁用低 alpha 雾化分割线） | 同步覆盖 `:root`、`.light`、`.dark`、`[data-theme="light\|dark"]` 全部极性作用域 |
| **`@media (forced-colors: active)`** | 1. 剥离所有高光 `box-shadow`、渐变 `background-image: none`、`backdrop-filter: none` 与装饰性伪元素（`content: none`）<br>2. 控件与浮层统一施加系统色实体边框 **`1px solid CanvasText`**<br>3. 激活指示器、滑动胶囊、进度填充映射为系统 **`Highlight`**（文字 **`HighlightText`**）；按钮映射 **`ButtonFace` / `ButtonText`**<br>4. 所有 `:focus-visible` 与复合宿主 `.ol-search-well:has(:focus-visible)` 显式设置 `outline: 2px solid Highlight; outline-offset: 2px;`；表格行 `outline-offset: -2px`<br>5. 装饰性背景粒子 Canvas（`.ol-dust-canvas`）设为 `display: none` | 严禁设置 `forced-color-adjust: none` 逃避系统配色（唯一合法例外：语义化颜色选择器色块 `Swatch` 本身需要展示真实色值，但外框仍须遵循系统高亮） | 保证 Windows High Contrast（Aquatic / Desert / Dusk / Night Sky）下每个开关、滑块、Tab 激活态 100% 可辨识 |
| **`@media (prefers-color-scheme: dark)`** | 1. 仅作用于未显式锁定浅色的默认系统跟随态：`:root:not([data-theme="light"]):not(.light)`<br>2. **严禁使用 CSS `light-dark()`**，所有浅色/暗色令牌均通过构建期 W3C DTCG 编译产出具象 OKLCH/Hex 值 | 配合外部 `<script src="/theme-init.js"></script>`（`script-src 'self'`，零内联 `<script>`）在首绘前同步 `localStorage` 与 `matchMedia('(prefers-color-scheme: dark)')`，彻底消除主题闪烁（FOUT/FOT） | 切换用户手动主题瞬间配合 [motion.md](./motion.md) `[data-theme-switching]` 实现 `0ms` 整页同步翻色 |

### 2. `rAF` 休眠与可见性双重守门协议

所有包含动画循环的组件（Canvas、WebGL、弹簧插值、流光计时器）必须同时接入两条休眠守门信号：

```ts
// 逻辑契约：任一休眠条件成立即立即取消 rAF，恢复时按需重启
const shouldHibernate =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.visibilityState === 'hidden' ||
  !isIntersectingViewport;
```

1. **三条件联合判定**：命中 `prefers-reduced-motion: reduce`、页面切至后台标签页（`visibilitychange`）、或组件滚出当前视口（`IntersectionObserver` 不可见）任意一项，必须在 **1 帧内** 停止 `rAF` 回调。
2. **首帧静态保底**：休眠态并非黑屏或空白——必须先绘制 1 帧静止、语义完整、高对比度的状态画面（如 `ThinkingOrb` 呈现对应 AI 状态的静默标志形态），再挂起循环。
3. **动态响应 OS 实时切换**：监听 `MediaQueryList.addEventListener('change', ...)`，用户在系统设置中实时勾选/取消“减少动态效果”时，无需刷新页面即可即时休眠或唤醒。

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **极性色定义** | 在 `tokens.css` 输出具象 `:root` / `[data-theme="dark"]` / `@media (prefers-color-scheme: dark)` 规则 | 使用 `light-dark(#fff, #111)`（违反 OpenLinkOS Strict CSP 与具象令牌约束） |
| **减弱动效时长** | 设为 `0.01ms` 保活 `transitionend` 回调，并休眠所有 JS `rAF` 循环 | 设为 `transition: none` 导致依赖 `transitionend` 的弹窗永久卡死在 DOM，或 CSS 停了但 Canvas `rAF` 仍在后台 60fps 狂转 |
| **透明背景降级** | 在 `prefers-reduced-transparency: reduce` 下彻底移除 `backdrop-filter` 并换不透明表面 + 强边框 | 仅把玻璃透明度从 `0.6` 微调到 `0.85` 仍保留模糊透底 |
| **Windows 高对比度** | 用 `1px solid CanvasText` / `Highlight` 明确描绘按钮、Tab 激活态与 Switch 轨道 | 仅靠 `box-shadow` 画边框或开关状态（`forced-colors` 会强制抹掉 `box-shadow`，导致组件彻底隐身） |
| **强制色彩逃避** | 让所有标准 UI 控件自然服从系统 `forced-colors` 映射 | 在全局或卡片容器上写 `forced-color-adjust: none` 破坏高对比度模式 |
| **首屏防闪烁初始化** | 用外部同源脚本 `<script src="/theme-init.js"></script>` 在渲染前写入 `data-theme` | 在 `index.html` 写内联 `<script>` 破坏 Strict CSP `script-src 'self'` |

---

## 可机检不变量

1. **零 `light-dark()` 构建期门禁**：`packages/registry/scripts/build.ts` 与令牌构建脚本扫描全部产出 CSS/TS 文件，出现 `light-dark(` 直接构建失败。
2. **四大无障碍媒体查询覆盖检查（CSS Lint）**：自动化断言 `packages/registry/src/styles/openlinkos.css` 同时包含非空的 `@media (prefers-reduced-transparency: reduce)`、`@media (prefers-reduced-motion: reduce)`、`@media (prefers-contrast: more)`、`@media (forced-colors: active)` 四大非分层（Unlayered）规则块。
3. **Playwright 仿真环境 E2E 门禁**：
   - `page.emulateMedia({ reducedMotion: 'reduce' })`：断言常规控件 `transitionDuration <= 0.01ms`，所有 Canvas/光学组件在 `500ms` 采样窗口内 `requestAnimationFrame` 回调触发次数 **`=== 0`**；
   - `page.emulateMedia({ forcedColors: 'active' })`：断言所有按钮、输入框、Dialog、Switch 的 Computed `borderTopWidth >= 1px` 且 `backdropFilter === 'none'`；
   - `prefers-reduced-transparency: reduce` 环境下断言所有 `.ol-glass-*` 表面 `backdropFilter === 'none'` 且背景色 alpha `=== 1`。
4. **后台标签页零空转测试**：触发 `document.visibilityState = 'hidden'` 与 `visibilitychange`，断言动画引擎 `rAF` 句柄即刻清零。
5. **无障碍色彩逃避禁令（Lint）**：扫描 `packages/` CSS，除明确白名单色卡（Color Swatch）外，严禁出现 `forced-color-adjust: none`。

---

## 一手参考

- **W3C Media Queries Level 5 — User Preference Media Features (`prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`, `forced-colors`, `prefers-color-scheme`)**：<https://www.w3.org/TR/mediaqueries-5/>
- **W3C CSS Color Adjustment Module Level 1 — Forced Colors Mode**：<https://www.w3.org/TR/css-color-adjust-1/#forced-colors-mode>
- **W3C WCAG 2.2 — SC 2.3.3 Animation from Interactions**：<https://www.w3.org/TR/WCAG22/>
- **Microsoft Edge / Windows High Contrast — Styling for Forced Colors**：<https://blogs.windows.com/msedgedev/2020/09/17/styling-for-windows-high-contrast-with-new-standards-for-forced-colors/>
- **OpenLinkOS CSP & Accessibility Preferences Matrix**：[csp-and-accessibility.md](../../csp-and-accessibility.md)
