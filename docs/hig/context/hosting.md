# 语境轴二：宿主形态（Hosting Mode）

## 唯一职责

本文档唯一负责定义宿主形态（Hosting Mode）这一独立语境轴，规范界面相对操作系统或上级应用窗口呈现为 `Standalone`、`Embedded`、`Overlay` 三种空间寄生关系时的材质层级、边界隔离、进出场生命周期推导规则。

---

## 第一性原理

1. **宿主所有权决定视觉声量（Chrome Ownership）**：界面是否拥有当前视口的全部背景控制权，直接决定其材质策略、边框重量、导航深度与离开方式。
   - 独占整窗的 `Standalone` 应用必须为底层画布建立平静稳固的不透明秩序（Chrome 与 Content 严格分离）；
   - 寄生在第三方宿主内的 `Embedded` 面板必须向宿主让渡最高视觉主权，绝不重复绘制第二套顶栏或喧宾夺主的阴影；
   - 悬停于其他工作内容之上的 `Overlay` 浮层则借用背景上下文维持空间连续性，这正是 **Optical Liquid Glass** 唯一合法的物理主战场。
2. **Apple WWDC25 材质功能层定律**：*"Do not use Liquid Glass in the content layer."* 液态玻璃的物理意义在于建立**"悬浮操控层"**与**"底层内容层"**的景深差。把玻璃铺满 `Standalone` 的普通数据卡片会摧毁对比度并引发发灰脏污；而在 `Overlay` 悬浮窗、Spotlight HUD、系统控制中心、浮动导航岛上克制地使用液态玻璃，能让用户一眼识别该浮层是瞬态可控平面而非底层内容本身。
3. **瞬态性决定生命周期与取消成本**：`Overlay` 往往在用户工作流中途被临时召出，因此必须支持**零延迟或近零延迟唤起**、**单键 `Escape` 栈式关闭**、**轻触外部取消（Light Dismiss，非阻塞型）**，并在关闭后**100% 精确归还焦点**至触发源，不打断底层文档滚动与选区状态。
4. **单层模糊守恒（Single Backdrop Conservation）**：任何宿主组合下，同一像素垂直光路上最多只允许存在 **1 层**有效 `backdrop-filter` 采样表面。当 `Overlay` 弹出在 `L3` 玻璃顶栏上方时，必须升档为高不透明度 `L4 Thick Glass`（或实色隔离层），严禁出现双重半透叠加导致边缘混浊与 GPU 帧率暴跌。

---

## 坐标取值

| 坐标值 | 空间寄生关系 | 典型承载形态（仅作例证，非封闭清单） | 视觉主权归属 | 生命周期特征 |
| :--- | :--- | :--- | :--- | :--- |
| **`Standalone`** | 独占独立浏览器标签页、原生操作系统窗口、全屏移动应用或桌面 PWA | 运维控制台、双极组件展厅、独立桌面客户端、全屏移动运维端 | 拥有完整 L0 画布、全局路由、全局快捷键与主题主权 | 长期驻留；页面间通过 URL 路由或视图栈持久切换 |
| **`Embedded`** | 嵌套于外部宿主窗口的一个受限区域内，与宿主同屏共存 | IDE 插件侧栏（VS Code / Cursor Webview）、浏览器侧边栏（Side Panel）、第三方门户 `<iframe>`、文档内嵌交互 Sandbox | **客体服从宿主**：让渡全局顶栏与窗口边框；自动继承或平滑衔接宿主浅/暗极性 | 随宿主区域折叠/展开共存；不得劫持宿主全局快捷键或滚动惯性 |
| **`Overlay`** | 脱离普通文档流，以 Top-Layer 或系统悬浮窗形式覆盖在当前上下文之上 | 桌面悬浮 AI HUD、Spotlight / Raycast 式命令面板、macOS 控制中心浮岛、浏览器扩展 Toolbar Popup、上下文菜单、气泡 Popover、模态 Dialog / Sheet | **瞬态浮动操控层**：占据前景焦点但保留底层空间语境 | 瞬时唤起、完成单一意图即刻退场；受 Escape 栈与焦点恢复严格管控 |

### `Overlay` 的三档瞬态子模式

由于悬浮形态覆盖范围极广，工程推导须进一步声明 `Overlay` 的交互阻断级别（仍属宿主形态内部细分，不新增新轴）：

1. **非阻塞瞬态浮窗（Light-Dismiss Overlay）**：如扩展 Popup、Popover、状态栏浮岛、非锁定 HUD。点击外部或按 `Escape` 即刻收起，底层保持可见上下文。
2. **模态阻断浮窗（Modal Overlay）**：如 `Dialog`、`AlertDialog`、需独占焦点的 `CommandPalette`。通过原生 `<dialog>` 或 Top-Layer `popover` 施加半透遮罩（Scrim）并锁死焦点陷阱（见 [`../behavior/focus.md`](../behavior/focus.md)），显式关闭后归还焦点。
3. **固定悬浮伴随窗（Pinned Floating HUD）**：如桌面常驻 AI 伴随浮条、画中画工具条、实时状态胶囊。始终置顶于宿主之上但不阻断底层操作（`pointer-events` 仅作用于浮窗自身轮廓），支持一键收折为极简胶囊（Compact Pill）以最小化遮挡。

---

## 推导规则

| 目标原子规范 | `Standalone` | `Embedded` | `Overlay` |
| :--- | :--- | :--- | :--- |
| **[`../visual/surface.md`](../visual/surface.md)** | 完整启用 `L0` 基础画布 → `L1` 凹槽 → `L2` 实色抬升卡片阶梯；严格遵守暗色 `≤ 12%` / 浅色 `≤ 7%` HSB 明度差 | 取消独立厚重外壳，直接对齐宿主底色或以单一 `L1/L2` 平面承接内容，避免"框中框"套娃 | 以高辨识度浮层表面脱离底层背景；内容文本区保持高对比度可读基底 |
| **[`../visual/material.md`](../visual/material.md)** | **内容区 100% 不透明实色**；仅吸顶顶栏浮岛、底部悬浮 Dock 等 Chrome 可启用 `L3` 玻璃 | **默认 100% 不透明实色**；避免在未知宿主（如 IDE 暗灰面板或第三方网页）内盲目开启 `backdrop-filter` 造成发脏或性能抖动 | **Optical Liquid Glass 核心主场**：常规浮窗/HUD/Popover 用 `L3 Regular` 或 `Island`；模态对话框与命令面板用 `L4 Thick`；媒体角标用 `Clear`（禁承载密集文本） |
| **[`../visual/elevation.md`](../visual/elevation.md)** | 内容卡片以 `1px` 半透明细边 + 极轻接触影分层；暗色模式靠明度步进 + 顶部细微内高光 | 以 `1px` 半透明细边与宿主区隔，**禁用大弥散外投影**（易被宿主 `overflow: hidden` 粗暴裁切） | 启用强景深多层接触影 + 环境影（`--ol-shadow-glass` / `--ol-shadow-modal`）与方向性菲涅耳边缘高光，建立鲜明 Z 轴悬浮感 |
| **[`../visual/shape.md`](../visual/shape.md)** | 外框按屏幕边缘自然贴合；内部遵循三层同心圆角阶梯 | 贴合宿主面板直角边缘时外框取 `0px`（`--ol-radius-none`），仅内部控件保持同心圆角 | 独立悬浮容器必须具备清晰外框圆角（`12px–20px`）与严格同心减法（`R_inner = max(0, R_outer - d)`），并锁定几何轮廓防月牙伪影 |
| **[`../behavior/motion.md`](../behavior/motion.md)** | 路由切换克制轻过渡；高频工具控件 `0ms` 瞬切 | 面板内部状态切换 `≤ 160ms`；禁止触发影响宿主滚动条的布局动画 | **快捷键唤起 HUD / Command Palette 必须 `0ms` 瞬开**；指针触发的 Popover / HUD / Dialog 使用 `@starting-style` 源点缩放（`scale(0.95–0.97)` + `opacity: 0`，Popover / 指针 HUD `80–120ms`、`Menu / Dialog` `120–180ms ease-out`），绝不从 `scale(0)` 弹出 |
| **[`../behavior/focus.md`](../behavior/focus.md)** | 具备完整 Skip Link、主地标与全局快捷键（如 `Cmd/Ctrl+K`、`/`） | **严禁在挂载时强抢宿主编辑器焦点**；仅在用户显式点击或触发专属插件快捷键后接管焦点；快捷键须加宿主命名空间隔离 | 模态浮窗必须启用严格 Focus Trap、Escape 栈逐层关闭、退出后精确归还焦点至触发元素；浏览器扩展 Popup 挂载即聚焦主输入槽 |
| **[`../behavior/preferences.md`](../behavior/preferences.md)** | 响应系统与用户手动主题切换，完整支持四项无障碍偏好 | 优先同步宿主主题变量（Light/Dark），禁止自带与宿主冲突的全局主题按钮 | 在 `@media (prefers-reduced-transparency: reduce)` 下立刻将所有 `L3/L4/Island/Clear` 玻璃剥离为高对比实色表面与清晰边框 |
| **[`../components/overlay-panel.md`](../components/overlay-panel.md) / [`../components/dialog.md`](../components/dialog.md)** | 作为内部局部浮层按需挂载于 Top-Layer | 浮层优先使用原生 Popover API / Top-Layer 避免被宿主 `overflow: hidden` 截断，并启用视口边缘自动翻转（Flip/Shift） | 直接作为根级主容器实例化，强制包含清晰关闭通道、防越界定位与单任务聚焦骨架 |

---

## 防范红线（Do / Don't）

| 维度 | Do（强制遵循） | Don't（严禁踩踏） |
| :--- | :--- | :--- |
| **液态玻璃作用域** | 仅在 `Overlay` 浮层、HUD、吸顶浮岛 Chrome 使用 Liquid Glass，内容面严守实色平面 | 在 `Standalone` 数据卡片或 `Embedded` 侧栏内容区内套用 `backdrop-filter: blur(...)` |
| **防止玻璃叠玻璃** | 在 `L3` 顶栏上方唤起模态框时使用高不透明度 `L4 Thick`（或遮罩隔离），确保光路单层模糊 | 在玻璃浮窗内部再嵌套半透明玻璃子卡片，造成字迹发灰、边框混浊、GPU 掉帧 |
| **宿主主权尊重** | `Embedded` 面板自动贴合宿主底色与圆角边界，省略多余外框、Logo 顶栏与大阴影 | 在 IDE 侧栏或浏览器 Side Panel 内部塞入一整套带大阴影的 `Standalone` 页头与页脚 |
| **Overlay 唤起延迟** | 键盘快捷键唤起的 Spotlight / HUD / Command Palette 做到 `0ms` 瞬开，立刻接受键入 | 给高频唤起的命令浮窗套用 `350ms` 弹跳入场动画，导致用户敲下的前两个字母丢失 |
| **遮挡与退场控制** | 所有 `Overlay` 提供明确的 `Escape` 关闭、外部点击退场（非模态）或一键收折为极简胶囊 | 做出无法用键盘关闭、抢占底层指针事件或关闭后焦点丢失回 `<body>` 的幽灵浮窗 |
| **Top-Layer 隔离** | 优先依托原生 Popover API / `<dialog>` / Base UI Portal 脱离局部层叠上下文 | 在业务 CSS 中堆砌 `z-index: 999999` 进行层叠大战 |

---

## 可机检不变量

1. **零玻璃叠玻璃静态检查**：DOM 树中任意带有 `.ol-glass-*`（或计算样式 `backdrop-filter !== 'none'`）的元素，其祖先链路中不得同时存在另一个有效半透明玻璃容器（`L4` 模态浮层配合不透明或高遮蔽 Scrim 隔断时除外）。
2. **内容层零毛玻璃不变量**：在 `data-ol-hosting="standalone"` 或 `data-ol-hosting="embedded"` 区域内，常规内容卡片（`.ol-surface-card`）、表格（`table`）、表单容器的计算样式必须恒为 `backdrop-filter: none`。
3. **降低透明度无障碍回退**：在 Playwright 模拟 `prefers-reduced-transparency: reduce` 时，所有 `Overlay` 容器的计算 `backdrop-filter` 必须降级为 `none`，且背景不透明度 `alpha === 1`（完全不透明实色表面），文本对比度满足 WCAG 2.2 AA `≥ 4.5:1`。
4. **焦点无损往返（Lossless Focus Round-Trip）**：对任意模态 `Overlay` 执行"触发 → 渲染 → 按 `Escape` 关闭"自动化断言后，`document.activeElement` 必须精确等于原触发元素（或指定的有效回退元素），不得退化为 `document.body`。
5. **Embedded 零焦点劫持**：`data-ol-hosting="embedded"` 容器首次挂载渲染完成时，不得在无用户手势前提下主动改变外部宿主的 `document.activeElement`。
6. **热键唤起瞬态门禁**：由键盘快捷键触发的 `Overlay` 命令面板进入可见可输入状态的时间预算须满足过渡时长 `transition-duration === 0s`（首帧立即可键入，零输入吞字）。
7. **Strict CSP 零内联定位**：悬浮面板锚定定位通过 CSS Anchor Positioning、静态类名或合规 CSSOM 变量契约完成，禁止向 JSX 注入 `style={{ top, left }}` 或内联 `<style>` 标签。

---

## 一手参考

- [Apple Human Interface Guidelines — Materials (WWDC25)](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Apple Human Interface Guidelines — Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- [Apple AppKit — `NSVisualEffectView.Material`](https://developer.apple.com/documentation/appkit/nsvisualeffectview/material)
- [MDN — Popover API & Top Layer](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)
- [W3C CSS Anchor Positioning Module Level 1](https://www.w3.org/TR/css-anchor-position-1/)
- [VS Code UX Guidelines — Webviews & Sidebars](https://code.visualstudio.com/api/ux-guidelines/overview)
- [Chrome Extensions — Popup & Side Panel Design](https://developer.chrome.com/docs/extensions/develop/ui)
