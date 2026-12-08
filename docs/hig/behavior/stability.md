# 空间高度稳定（Stability）

## 唯一职责

本规范仅定义界面在模式切换、页签切换、展品切换、行内表单校验状态变更过程中的垂直空间高度稳定定律，涵盖三阶抗跳架构（固定舞台高度、CSS Grid `1 / 1` 同格高度预留堆叠、预留消息槽局部滚动）以杜绝操作锚点或页脚垂直位移。

本规范不负责横向字重宽度抖动（见 [states.md](./states.md)）、动效缓动曲线（见 [motion.md](./motion.md)）、栅格列宽断点（见 [grid.md](../visual/grid.md)）、圆角几何减法（见 [shape.md](../visual/shape.md)）。

---

## 第一性原理

OpenLinkOS v3 通过锁定字重与宽度预留根治了**横向布局抖动（Horizontal Bold Shift = 0px）**，但用户实测暴露了同等致命的**垂直空间地震（Vertical Layout Earthquake）**：切换登录模式（`Password` vs `Passkey & 2FA`）时底部 `Sign In` 主按钮骤然上下跳跃数十像素；切换展厅 `Preview | Install | Source | Spec` 页签或切换 Playground 展品与控制项时，下方操作区与页脚反复大幅弹跳，迫使用户不断追赶逃离鼠标指针的目标。本规范以五条第一性原理确立 **垂直空间稳定定律（Vertical Spatial Stability Law）**：

1. **运动记忆空间不变性（Motor-Memory Spatial Invariance）**：依据菲茨定律，高频交互的核心前提是目标坐标可预期。用户点击模式切换器、页签或参数开关时，手眼系统已锁定下方提交按钮、工具条与页脚的纵向坐标；一旦切换引发容器高度骤增或坍缩，就会制造“目标逃离指针（Target Fleeing）”与误点事故。
2. **超越首屏的交互期零 CLS（Interactive CLS = 0）**：Web Vitals 通常豁免点击后 500ms 内的布局偏移，但这只是测量口径妥协而非优质体验标准。在 OpenLinkOS 中，**由用户主动切换同级视图、模式、展品或触发行内校验引起的无必要垂直跳动，同样视为空间缺陷**。
3. **布局结构预留胜于运行时 JS 测量（Structural CSS Over JS Height Hacks）**：借助 JavaScript 读取 `offsetHeight` 再向内联 `style.height` 赋值不仅违反 Strict CSP（`style-src 'self'`），更会在首次渲染、字体加载或响应式缩放时产生帧间闪跳。真正的高度稳定必须依靠**原生 CSS 几何结构**（固定高度舞台、CSS Grid `1 / 1` 重叠网格单元格、预留槽位高度）在排版阶段一步到位。
4. **控制与预览空间解耦（Split-Studio Decoupling）**：在交互实验室与画廊中，若把高度可变的控制条堆叠在高度可变的预览区下方，两重变高叠加必将引发剧烈抖动。将**固定高度舞台**与**侧置固定控制轨**左右分栏（Split Studio），可以从物理拓扑上彻底消除纵向耦合。
5. **非活跃态无障碍隔离（Inertness of Reserved Geometry）**：采用同格占位保留不可见面板高度时，不可见面板绝不能残留于键盘 Tab 焦点序或屏幕阅读器遍历树中；必须借助 HTML 标准 `inert` 属性与 `aria-hidden="true"` 实现“物理占位、语义透明”。

---

## 量化规范

### 三阶垂直空间稳定架构（Three-Tier Stability Architecture）

针对不同内容尺度与高度方差的场景，按确定性判定树选择唯一匹配的稳定层级：

```mermaid
flowchart TD
    Q1{"待切换内容属于哪类场景？"}
    Q1 -->|"展品预览、AI 光学舞台、媒体画廊、Playground"| TA["Tier A · 固定高度舞台\nOpticalChamber 锁高 + Split Studio 侧栏控制"]
    Q1 -->|"2–6 项同级互斥面板、认证模式、紧凑设置页签\n且 maxH / minH <= 2.5"| TB["Tier B · Grid 1 / 1 同格高度预留堆叠\nTabs stabilizeHeight + TabsStableStack\n自动锁定 max(panel heights) · |ΔY| === 0px"]
    Q1 -->|"表单行内校验提示、超长代码块、API 表、无限列表\n或 maxH / minH > 2.5"| TC["Tier C · 预留消息槽 + 边界内局部滚动\nFormField reserveMessageSpace + 定高滚动盒"]
```

---

### Tier A：固定高度舞台与分栏工作室（Fixed-Height Stage & Split Studio）

适用于：组件展厅（`apps/showcase`）、交互 Playground、`OpticalChamber`、AI 光学实验室（`ThinkingOrb`、`BorderBeam`、`LiquidGooey`、`MetalRing`、`VoiceWave`、`ImageReveal`）、媒体对比舞台。

1. **显式锁定舞台高度档位**：
   - `OpticalChamber` 提供三档确定性固定高度预设（`height?: 'auto' | 'sm' | 'md' | 'lg'`），通过静态 CSS 类与 `data-ol-chamber-height` 驱动（零内联样式）：
     | 档位枚举 | 锁定高度 | 适用场景 |
     | :--- | :---: | :--- |
     | `sm` | **`240px`**（画廊紧凑格可选 `280px` 舞台带） | 紧凑单控件展品（`Button`、`Switch`、`Badge`、`MetalRing` 徽章） |
     | `md` | **`340px`**（画廊标准格可选 `360px` 舞台带） | 标准交互展品（`ThinkingOrb`、`BorderBeam`、`LiquidGooey`、`VoiceWave`、`Popover` 锚定演示） |
     | `lg` | **`420px`** | 复杂复合件、大型媒体显影（`ImageReveal`）、多状态实时画布与完整微切片 |
   - 严禁在 Playground 切换不同尺寸（如 `ThinkingOrb` 从 `xs 20px` 切到 `lg 112px`）、不同变体或不同组件条目时，让舞台高度随内容裸露伸缩。
2. **左右分栏 Split Studio 控制拓扑**：
   - 桌面宽屏（`@container (min-width: 768px)`）下，交互实验室强制采用 **左侧固定高度预览舞台 + 右侧固定独立参数控制轨（Split Studio）**，彻底禁止把参数滑块/开关堆叠在可变高度预览区下方。
   - 移动端（`< 768px`）垂直堆叠时，由于上方舞台已由 Tier A 锁死高度（`240px / 340px / 420px`），切换展品参数时下方控制区与页脚依然保持 **`|ΔY| === 0px`**。

---

### Tier B：CSS Grid `1 / 1` 同格高度预留堆叠（Grid `1 / 1` Height-Reserved Stack）

适用于：认证模式切换（如 `Password` vs `Passkey & 2FA`）、紧凑卡片内多页签（`Tabs`）、属性检查器多面板、弹窗内步骤视图——凡满足**同级面板数 `2–6` 个且高度比 `maxH / minH <= 2.5`** 的场景，一律强制采用 Tier B。

1. **纯 CSS 零跳动几何原理**：
   - 将全部互斥子面板放入同一 CSS Grid 容器（`.ol-tabs-stable-grid`），并使所有面板共同占据唯一网格单元格 **`grid-area: 1 / 1`**（`.ol-tabs-stable-panel`）。
   - 浏览器布局引擎天然将网格行高计算为 **`max(H_1, H_2, ..., H_n)`**，无需一行 JS 测量，无首帧闪跳，100% 兼容 Strict CSP（`style-src 'self'`）：
     ```css
     .ol-tabs-stable-grid {
       display: grid;
       grid-template-columns: minmax(0, 1fr);
     }

     .ol-tabs-stable-grid > * {
       grid-area: 1 / 1;
       min-width: 0;
     }

     .ol-tabs-stable-panel[data-ol-stable-hidden="true"],
     .ol-tabs-stable-panel[data-hidden],
     .ol-tabs-stable-panel[data-ending-style] {
       visibility: hidden;
       opacity: 0;
       pointer-events: none;
     }
     ```
2. **强制无障碍隔离（`inert` + `aria-hidden`）**：
   - 非激活面板在保留文档流占位的同时，**必须同步挂载 `inert` 属性与 `aria-hidden="true"`**（并保留 Base UI `keepMounted` 以保持节点挂载），确保键盘 `Tab` 键绝对不会落入不可见的隐藏输入框，屏幕阅读器也绝对不会朗读非激活模式的内容。
   - 激活面板设 `data-ol-panel-active="true"`、`visibility: visible`、`opacity: 1`，无 `inert`。
3. **OpenLinkOS `Tabs` 工程契约**：
   - `Tabs` 原语支持 **`stabilizeHeight?: boolean`**（并导出 **`TabsPanels` / `TabsStableStack`** 容器组件）。启用后，不论在 `Password`（两行输入框 + 忘记密码链接）与 `Passkey & 2FA`（硬件密钥引导块）之间如何往返切换，卡片下方 `Sign In` 主按钮与页脚的纵向坐标变化严格等于 **`0px`**（`|ΔY| === 0px`）。
4. **防空洞护栏（Height-Ratio Guardrail）**：
   - 若某组页签中某一面板极短（如 `120px`）而另一面板极长（如 `960px`，比值 `> 2.5`），强用 Tier B 会使短面板底部留下巨大的死白空洞；此时必须升级至 **Tier C（定高容器 + 局部滚动）**，严禁放任 `800px` 空白。

---

### Tier C：预留消息槽与作用域内局部滚动（Reserved Slot & Scoped Scroll）

适用于：高频表单行内校验、含超长源码或 API 表格的多页签面板（如 Registry `Preview | Install | Source | Spec`）、日志流与长列表。

1. **表单行内校验槽预留（`FormField` `reserveMessageSpace?: boolean`）**：
   - 当输入控件下方存在异步/失焦校验错误或辅助提示时，启用 `reserveMessageSpace={true}` 在控件下方静态预留固定最小高度槽位（`min-block-size: 1rem` / `min-h-4` 至 `1.25rem`，单行提示精确匹配行高）。
   - 切换空态 ↔ 错误提示 ↔ 帮助说明时，提交按钮及后续表单项纵向位移严格为 **`0px`**。
   - 仅当出现多行长解释或表单级阻断 `Alert` 时，允许在独立消息区平滑展开，且绝不允许震动顶栏或页脚固定锚点。
2. **多模态长面板作用域滚动（Scoped Scroll Container）**：
   - 当 `Preview`（`340px` 舞台）、`Install`（`140px` CLI 命令）、`Source`（`600px` 代码块）与 `Spec`（`720px` 参数表）共用一组页签时，所有页签面板统一约束在相同高度盒（如 `height: 360px` 或 `420px`）内，超长内容（`Source` / `Spec`）在面板自身内部滚动（`overflow-y: auto; overscroll-behavior-y: contain; scrollbar-gutter: stable`）。
   - `scrollbar-gutter: stable` 同时消灭纵向滚动条出现/消失引起的横向 `15px` 宽度跳动，实现横纵双向全维度稳态。

---

### 量化稳定边界总表

| 交互触发场景 | 强制架构层级 | 观测锚点（Anchor Target） | 允许垂直偏移硬阈值 |
| :--- | :---: | :--- | :---: |
| 切换 `Auth` 登录模式（`Password` ↔ `Passkey & 2FA`） | **Tier B** | 底部 `Sign In` 按钮、`CardFooter`、页面页脚 | **`\|ΔY\| === 0px`** |
| 切换紧凑 `Tabs`（`stabilizeHeight={true}`） | **Tier B** | 下方操作区、紧邻兄弟卡片、页脚 | **`\|ΔY\| === 0px`** |
| 切换 Registry `Preview \| Install \| Source \| Spec` | **Tier A + C** | 标签栏底边、Split Studio 边界、底部页脚 | **`\|ΔY\| <= 1px`** |
| 切换 Playground 展品条目或 `size`/`state` 参数 | **Tier A** | 控制栏顶边、底部导航、页面页脚 | **`\|ΔY\| <= 1px`** |
| 表单输入触发/消除行内错误（`reserveMessageSpace`） | **Tier C** | 下一字段顶边、提交按钮顶边 | **`\|ΔY\| === 0px`** |
| `CommandPalette` 输入过滤导致列表行数 `20 → 1 → 0` | **Tier C**（顶部锚定 `13vh`） | 顶部搜索输入框 `y` 坐标（见 [overlay-panel.md](../components/overlay-panel.md)） | **`\|ΔY\| === 0px`** |

---

## 防范红线（Do / Don't）

| 维度 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **认证 / 同级面板切换** | 用 CSS Grid `1 / 1` 同格占位（`Tabs stabilizeHeight`）+ `inert`，自动锁死最大高度 | 条件渲染 `{mode === 'a' ? <PanelA/> : <PanelB/>}` 令下方提交按钮上下剧烈跳跃 |
| **Playground 舞台与控制** | `OpticalChamber` 显式锁定 `sm/md/lg` 高度 + 桌面端 Split Studio 左右分栏 | 让预览区高度随子组件尺寸裸露涨缩，且把控制面板堆在预览区正下方 |
| **表单校验反馈** | 为表单字段启用 `reserveMessageSpace={true}` 静态预留 1 行提示槽位 | 报错时凭空插入 `<p className="mt-1">` 把下方所有输入框与提交按钮顶下去 20px |
| **长源码 / 规格页签** | 为 `Preview / Install / Source / Spec` 锁定一致舞台高度，`Source/Spec` 内部 `overflow-y: auto` + `scrollbar-gutter: stable` | `Preview` 300px、`Install` 90px、`Source` 900px 导致每次点页签页脚狂飞 800px |
| **隐藏占位面板无障碍** | 非激活的 Grid `1 / 1` 面板强制挂载 `inert` + `aria-hidden="true"` + `visibility: hidden` | 仅设 `opacity: 0` 保留占位，导致 Tab 键焦点钻进看不见的隐藏输入框 |
| **CSP 与动效纪律** | 纯静态 CSS 类完成高度锁定（零内联 `style={{ height }}`、零 `transition: height`） | 用 JS 测 `scrollHeight` 写 `el.style.height` 并做 `transition: height 200ms` 触发布局重排与 CSP 违规 |

---

## 可机检不变量

1. **垂直空间稳定 CI 门禁（Playwright E2E）**：对所有关键切换路径（Auth 模式切换、启用 `stabilizeHeight` 的 `Tabs` 2 行 ↔ 6 行面板切换、Registry `Preview | Install | Source | Spec` 切换、Playground 展品与 `size` 切换、启用 `reserveMessageSpace` 的表单校验切换），记录切换前后目标锚点（提交按钮、控制栏、页脚）的 `getBoundingClientRect().y` 以及容器高度 `rect.height`，断言 **`Math.abs(yAfter - yBefore) <= 1`**（Tier A 与 Tier B 内部面板切换严格 **`=== 0`**，浮点容差 `<= 0.5px`）。
2. **Tier B 焦点与无障碍隔离断言**：在启用 `stabilizeHeight` 的 `Tabs` 中，断言所有非激活面板同时具备 `[inert]` 与 `aria-hidden="true"`，且计算样式 `visibility === "hidden"`、`pointerEvents === "none"`；键盘连续按 `Tab` 键绝不会聚焦到隐藏面板内的任何元素，`axe-core` 零违例。
3. **零布局属性过渡断言（CSS Lint）**：静态扫描 `packages/registry/src/styles/openlinkos.css`，确认 `.ol-tabs-stable-grid`、`.ol-tabs-stable-panel` 及全表不存在对 `height`、`min-height`、`max-height` 的 CSS `transition`。
4. **Strict CSP 零内联高度断言**：高度锁定切换全程 `securitypolicyviolation === 0`，源码零 `style={{ height` / `style={{ minHeight` 及 `setAttribute('style'` 调用。
5. **防空洞比值审查门禁**：文档与组件评审确认使用 Tier B `stabilizeHeight` 的面板组满足自然高度比 `maxH / minH <= 2.5`；超过该比值的多面板视图已切换为 Tier C 局部滚动。

---

## 一手参考

- **W3C Web Performance Working Group — Layout Instability API & Cumulative Layout Shift (CLS)**：<https://wicg.github.io/layout-instability/>
- **MDN — HTML `inert` Global Attribute**：<https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert>（保留几何占位同时屏蔽焦点与无障碍树）
- **MDN — CSS `scrollbar-gutter: stable`**：<https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter>（消除局部滚动条引发的横向宽跳）
- **CSS Grid Layout Module Level 2 — Explicit Grid Placement (`grid-area: 1 / 1`)**：<https://www.w3.org/TR/css-grid-2/>
- **Base UI — Tabs Panel (`keepMounted`)**：<https://base-ui.com/react/components/tabs>
- **Rauno Freiberg — Web Interface Guidelines (Spatial Stability)**：<https://github.com/raunofreiberg/interfaces/blob/main/README.md>
