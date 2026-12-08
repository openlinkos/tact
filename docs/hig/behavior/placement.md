# 浮层空间定位（Placement）

## 唯一职责

本规范仅定义触发器锚定型浮层（`Popover`、`Menu`、`Tooltip`、`Select`、`Combobox`）的二维空间锚定几何理论、容器内聚对齐律、边界避缝翻转律、视觉系留律、浮层内动作比例律、选位论证契约。

本规范不负责浮层材质透光级别（见 [material.md](../visual/material.md)）、动效时长曲线（见 [motion.md](./motion.md)）、焦点陷阱恢复（见 [focus.md](./focus.md)）、单组件代码解剖（见 [overlay-panel.md](../components/overlay-panel.md)）。

---

## 第一性原理

浮层不是漂浮在页面上的随机贴纸，而是从宿主控件生长出的瞬态空间延展。OpenLinkOS v3 曾暴露一类典型反例：在卡片底边左侧的触发按钮上，以 `side="bottom" align="center"` 打开无箭头气泡卡片，导致浮层左侧探出卡片边界悬空在页边距沟槽中、纵向骑跨卡片底缝、压碎下方页脚正文，且在纯说明型气泡内塞入全宽亮蓝主操作按钮。为彻底根除“凭感觉填 `side`/`align`”的随意性，本规范建立五条基于人因工程与格式塔心理学的空间定位第一性原理：

1. **格式塔共同区域原则（Gestalt Common Region, Palmer 1992）**：人眼通过容器边界感知逻辑归属。浮层若从卡片内部控件唤起，其几何轮廓应优先**向宿主容器内部开放空间延展**，并尽可能与宿主卡片左右边界共线内聚；骑跨卡片底缝或悬空探出卡片外缘进入页面留白沟槽，会直接撕裂空间归属感并制造视觉噪点。
2. **菲茨定律与视线流最小化（Fitts's Law & Reading Flow）**：用户点击触发器后，视觉焦点与指针均停留在触发器附近。在 LTR 阅读流下，视线自然沿 `start → end` 与向内开放画布扫视；浮层若与触发器起始边齐平（`align="start"`）或终点边齐平（`align="end"`），阅读起点与指针移动距离均取得最小值，同时避免反向遮挡相邻主阅读内容。
3. **几何余量优先与绝不压碎关键上下文（Clearance & Seam Avoidance）**：靠近卡片底边或视口下部的触发器若强行向下展开，不仅会被视口下缘截断，更会覆盖下方的页脚、版权声明、相邻卡片标题或主操作区。定位必须优先选择**净余量最大且不跨容器结构缝**的方向，并配备确定性碰撞翻转与安全边距。
4. **因果系留显性化（Explicit Visual Tether）**：人眼需要即刻确认“这个浮层归属于哪个按钮”。当浮层因对齐或翻转与触发器产生偏心时，必须依靠精确间距、激活态触发器视觉反馈、源点感知缩放与 1px 发丝线方向箭头建立无歧义的因果连接。
5. **交互权重比例对称（Action Proportionality）**：浮层承载的信息密度与交互风险必须与其内部按钮的视觉重量成正比。纯说明、预览或轻量状态气泡严禁渲染高饱和全宽主 CTA，避免违反 9px 模糊法单焦点铁律并诱发误操作。

---

## 量化规范

### 1. 容器内聚亲和律（Containment Affinity Rule）

设宿主容器水平区间为 $[C_{\text{start}}, C_{\text{end}}]$，宽 $W_C = C_{\text{end}} - C_{\text{start}}$，触发器中心点相对宿主容器的归一化横坐标为：

$$u = \frac{x_{\text{trigger, center}} - C_{\text{start}}}{W_C} \in [0, 1]$$

水平（交叉轴）对齐参数 `align` 严禁盲目使用 `center`，必须按以下三分区规则确定性选取：

| 触发器在宿主容器内的水平分区 | 强制默认 `align` | 几何推导依据 | 严禁做法 |
| :--- | :---: | :--- | :--- |
| **起始 1/3 区**（$u \le \frac{1}{3}$，LTR 左侧） | **`align="start"`** | 浮层起始边与触发器起始边严格齐平，向容器右侧腹地自然延展，确保水平外探量 $\text{overhang}_{\text{start}} = \max(0, C_{\text{start}} - P_{\text{start}}) = 0$ | 严禁使用 `align="center"` 导致左半边浮层吊挂出卡片左缘进入页面沟槽 |
| **终止 1/3 区**（$u \ge \frac{2}{3}$，LTR 右侧，如顶栏右侧设置/头像） | **`align="end"`** | 浮层终止边与触发器终止边严格齐平，向容器左侧腹地收拢，确保 $\text{overhang}_{\text{end}} = \max(0, P_{\text{end}} - C_{\text{end}}) = 0$ | 严禁使用 `align="start"` 或 `align="center"` 顶撞视口右边缘触发粗暴贴边平移 |
| **中央 1/3 区**（$\frac{1}{3} < u < \frac{2}{3}$） | **`align="center"`**（有条件） | **仅当**浮层宽度 $W_P \le W_C - 2 \cdot \text{inset}$ 且居中后双侧均不越过宿主容器边界时允许 `align="center"`；否则回落至净余量更大的一侧 `start` 或 `end` | 严禁在窄卡片居中窄按钮上弹出超宽居中浮层刺穿卡片左右双边 |

> **LTR / RTL 逻辑对称**：上述 `start` / `end` 语义自动服从 [directionality.md](./directionality.md)，在 `dir="rtl"` 下自动镜像。

### 2. 余量避缝律（Clearance & Seam Avoidance Rule）

垂直（主轴）方向参数 `side` 按**宿主容器位置**与**视口相对位置**双重约束确定，目标是不跨结构缝、不压碎页脚或相邻区块：

1. **宿主容器内底区触发器（Card Bottom / Footer Band）**：
   - 当触发器位于卡片底栏（`CardFooter`）、或触发器底边距宿主卡片底边距离 $< 35\%$ 卡片高度（或距底边 $< 96\text{px}$）时，**默认必须设置 `side="top"`**，使浮层向上朝卡片内部或上方开阔画布展开，彻底避免骑跨卡片底缝压碎下方页脚文案或相邻卡片标题。
2. **视口底部 35% 区域触发器（Bottom Viewport Zone）**：
   - 当触发器位于固定底栏、吸底工具条或视口底部 $35\%$ 高度带内（$y_{\text{trigger}} / H_{\text{viewport}} \ge 0.65$）时，**默认必须设置 `side="top"`**。
3. **顶部区域与中部宽敞区触发器**：
   - 顶栏（`Topbar`）与卡片头部区（上方余量不足）使用 `side="bottom"`（配合 `align="end"` 或 `align="start"`）。
   - 细长左侧图标导航轨（`Sidebar Rail`）或右侧属性检查器边缘使用 `side="right"`（LTR）或 `side="left"`（右侧轨向画布中心内展）。
4. **全量碰撞保护底线（Collision Avoidance Contract）**：
   - 所有锚定型定位器（`@base-ui/react` `Popover.Positioner`、`Menu.Positioner`、`Tooltip.Positioner`、`Select.Positioner`、`Combobox.Positioner`）必须强制配置：
     - **`collisionPadding={12}`**（硬下限 `>= 12px`，严禁贴死视口 `0px` 边缘造成阴影裁切与视觉窒息）；
     - **`collisionAvoidance={{ side: 'flip', align: 'shift' }}`**（主轴空间不足时自动翻转至对侧，交叉轴超界时沿边平滑移入安全区）。

### 3. 视觉系留律（Visual Tether Rule）

浮层展开时必须通过四重耦合信号明确表达其空间归属与触发源头：

| 系留通道 | 量化规范 | 适用范围与 Engineering Contract |
| :--- | :--- | :--- |
| **精确呼吸间距（`sideOffset`）** | `Popover` / `Menu` / `Select`：**`8px`**；紧凑 `Tooltip`：**`6px`**（统一落在 `6–8px` 区间） | 间距过小（`<= 2px`）导致触发器边框与浮层边框黏连脏边；过大（`>= 16px`）则触发格式塔邻近性断裂 |
| **触发器激活态锁定（`[data-popup-open]`）** | 浮层打开期间，原触发器必须通过 `[data-popup-open]` 呈现清晰压低/抬升底色（`--ol-color-fill-hover` / `--ol-color-surface-elevated`）与强化边框（`--ol-color-border-hover`） | 让用户一眼分辨众多并列按钮中究竟是哪一枚打开了当前浮层；禁止触发器在浮层开启时回归静息态 |
| **源点感知缩放（Origin-Aware Scale）** | `transform-origin: var(--transform-origin)`，入场由 `scale(0.95–0.96)` + `opacity: 0` 在 `80ms–120ms ease-out` 内展开（详见 [motion.md](./motion.md)） | 即使发生碰撞翻转（`bottom → top`），缩放源点也自动跟随新方向从触发器一侧长出 |
| **1px 发丝线方向箭头（Directional Arrow）** | `PopoverArrow`（`.ol-popover-arrow`，`16px × 8px` 柔和圆尖 SVG 矢角，`.ol-popover-arrow-fill` + `1px` `non-scaling-stroke` `.ol-popover-arrow-stroke`）与 `TooltipArrow`（`.ol-tooltip-arrow`，`12px × 6px`） | **信息说明型 `Popover`、教学提示、`Tooltip` 默认强制开启（`showArrow={true}`）**；与触发输入框等宽齐平的下拉选择列表（`Select`、`Combobox`）及紧贴边缘的 `Menu` 默认省略箭头以维持对齐几何纯净 |

> **Strict CSP 约束**：`PopoverArrow` 与 `TooltipArrow` 必须通过静态 CSS 类（`.ol-popover-arrow`、`.ol-tooltip-arrow`）与 `@base-ui/react` 的 `[data-side="top|bottom|left|right"]` 属性自动旋转与对齐，严禁在 React JSX 中写入内联 `style={{}}`。

### 4. 动作比例律（Action Proportionality Rule）

依据浮层的业务语义，内部操作区的视觉权重、宽度与对齐方式分为两档严格执行：

| 浮层类型 | 典型场景 | 合法动作区规范（`PopoverFooter`） | 绝对红线（Hard Anti-Pattern） |
| :--- | :--- | :--- | :--- |
| **信息/解释/预览型 Popover** | 指标解释、权限说明、快捷预览、组件示例气泡卡片 | 采用 `PopoverFooter` 右对齐布局（`justify-end gap-2`），关闭或辅助按钮使用紧凑 **`size="sm"` `variant="secondary"` 或 `variant="ghost"`**（仅包裹文字宽，自然停靠右下角），或仅依赖外点轻取消与 `Esc` 而无需额外按钮 | **严禁使用全宽（`w-full`）高饱和电光蓝 Primary CTA 按钮**（如在说明气泡底端横铺一条巨大的亮蓝“关闭 / 知道了”按钮，视觉重量反客为主） |
| **显式事务型 Popover** | 筛选条件应用、标签分配、单步快速新建/邀请 | `PopoverFooter` 右对齐放置紧凑 **`size="sm"` 次级“取消 / 重置” + 紧凑 `size="sm"` 主色提交按钮**（如“应用筛选”），仅在确认后提交并关闭 | 严禁在小尺寸气泡内塞入多步向导、长表单或全宽横幅式主按钮（复杂流程必须升级为 [dialog.md](../components/dialog.md) 或 `Drawer`） |

### 5. 选位论证契约（Decision Rationale Contract）

任何组件规范、业务页面或展厅示例声明锚定型浮层时，禁止只写参数不写依据。设计评审与代码审查必须可核验以下 **四元组选位论证（Placement Rationale 4-Tuple）**：

```text
PlacementRationale = (
  TriggerZone:       宿主容器与视口中的物理分区,
  ChosenAnchor:      最终选定的 side + align + sideOffset + collisionPadding,
  RejectedFallback:  被否决的替代方向及明确否决理由（越界/跨缝/遮挡阅读流）,
  TetherAndAction:   是否启用箭头 + 触发器 [data-popup-open] + 动作区比例档位
)
```

#### 标准高频场景选位论证表

| 触发器位置（`TriggerZone`） | 选定参数（`ChosenAnchor`） | 否决方案与理由（`RejectedFallback`） | 系留与动作（`TetherAndAction`） |
| :--- | :--- | :--- | :--- |
| **卡片底部左侧按钮**（如 Showcase 气泡卡片演示、卡片底栏说明按钮） | `side="top" align="start" sideOffset={8} collisionPadding={12}` | 否决 `side="bottom" align="center"`：向下展开跨过卡片底缝并压碎页脚正文；居中对齐令左半浮层吊挂出卡片左侧进入页边距 | `showArrow={true}`（底向箭头指向触发器）、`[data-popup-open]` 高亮、`PopoverFooter` 紧凑右对齐 `secondary sm` 关闭键 |
| **顶栏最右侧操作**（外观设置、用户账户、通知 Popover） | `side="bottom" align="end" sideOffset={8} collisionPadding={12}` | 否决 `side="top"`（顶栏贴视口上缘无余量）与 `align="start"`（向右冲出视口触发位移偏心） | `showArrow={true}`（指向顶栏图标）或对齐菜单省略箭头、`[data-popup-open]` 中性抬升 |
| **卡片左上或表格左侧单元格操作** | `side="bottom" align="start" sideOffset={8} collisionPadding={12}` | 否决 `align="center"`（悬空跨出卡片/表格左侧边界） | 信息卡启 `PopoverArrow`；动作菜单 `Menu` 省略箭头贴齐起始边 |
| **折叠侧边栏图标轨（56px Rail）** | `side="right" align="center" sideOffset={8} collisionPadding={12}`（RTL 自动为 `left`） | 否决 `side="bottom"`（遮挡下方紧邻的同列导航图标，破坏垂直扫视与 Fitts 连续操作） | `TooltipArrow` 指向图标中点 + `TooltipProvider` 暖机 `0ms` 切换 |
| **输入框附属下拉（`Select` / `Combobox`）** | `side="bottom" align="start" sideOffset={6} collisionPadding={12}` + `flip/shift` | 否决 `align="center"` 与方向箭头（输入列表宽度常与输入框对齐，箭头会破坏表单边界视觉延续性） | 无箭头；列表宽度对齐触发器，底部不足时自动 `flip` 至 `top` |

---

## 防范红线（Do / Don't）

| 维度 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **左侧触发器对齐** | 位于容器左 1/3 的触发器强制 `align="start"`，浮层起始边与触发器齐平向内延展 | 在左对齐按钮上放任默认 `align="center"`，令浮层左翼悬空吊挂在卡片外沿 |
| **卡片底区方向** | 卡片底部 35% 或底栏触发器默认 `side="top"`，朝容器内部开阔区展开并配 `flip/shift` | 在卡片底边强行 `side="bottom"` 骑跨卡片底缝、盖住页脚文字或下排卡片 |
| **视口碰撞边距** | 全量锚定浮层统一设置 `collisionPadding >= 12` 与 `collisionAvoidance={{ side: 'flip', align: 'shift' }}` | `collisionPadding={0}` 令浮层贴死浏览器边壁、裁切投影与圆角 |
| **因果视觉系留** | 信息型 `Popover` 与 `Tooltip` 渲染 1px 细边方向箭头，触发器保留 `[data-popup-open]` 高亮 | 无箭头、无触发器激活态、中心盲目缩放，让用户看不出浮层归属于哪个按钮 |
| **信息浮层按钮** | 说明类 Popover 仅在 `PopoverFooter` 右对齐放置紧凑 `size="sm"` `secondary`/`ghost` 控件 | 在纯说明气泡底部放全宽（`w-full`）电光蓝 Primary CTA 喧宾夺主 |
| **定位论证习惯** | 每个浮层声明必须能回答“为何选此 `side/align`、为何否决其余方向” | 直接复制无参数的 `<PopoverContent>` 默认居中向下堆砌 |

---

## 可机检不变量

1. **视口安全边距硬断言（Playwright E2E）**：将锚定型浮层（`Popover`、`Menu`、`Tooltip`、`Select`、`Combobox`）触发器置于视口四角及卡片底边左侧，打开后采集浮层 `getBoundingClientRect()`，断言四边均严格满足：`rect.left >= 12`、`rect.top >= 12`、`rect.right <= viewportWidth - 12`、`rect.bottom <= viewportHeight - 12`（零裁切、零横向滚动条）。
2. **容器左/右边界零外悬断言**：当触发器位于父卡片左 1/3 且浮层宽度 `<= containerWidth` 时，打开后断言 `popoverRect.left >= containerRect.left - 1`；位于右 1/3 时断言 `popoverRect.right <= containerRect.right + 1`。
3. **卡片底缝避跨断言**：当触发器位于卡片底部 35% 且上方存在充足画布余量（`triggerTop >= popoverHeight + 24`）时，断言默认展开满足 `popoverRect.bottom <= triggerRect.top`（`data-side="top"`），不跨越卡片底边覆盖页脚文本。
4. **视觉系留完整性断言**：信息型 `Popover` 与 `Tooltip` 开启时，断言触发器具备 `[data-popup-open]` 属性且可见状态色与静息态不同；开启 `showArrow` 时，断言 `.ol-popover-arrow` / `.ol-tooltip-arrow` 存在且 `boundingBox.width > 0 && boundingBox.height > 0`；`transform-origin` 非空且随 `[data-side]` 正确切换。
5. **信息浮层动作比例断言**：扫描非事务型信息 `Popover` 实例，断言内部不存在占据 `>= 80%` 内容宽度的 Primary 实心主按钮；`PopoverFooter` 按钮尺寸属于紧凑档位（`height <= 32px`）。
6. **Strict CSP 零内联断言**：浮层展开、碰撞翻转与箭头对齐全程保持 `securitypolicyviolation === 0`、零 `<style>` 标签注入、源码零 JSX `style={{}}`。

---

## 一手参考

- **Paul M. Fitts (1954)** — *The Information Capacity of the Human Motor System in Controlling the Amplitude of Movement*, Journal of Experimental Psychology（菲茨定律与目标距离最小化）
- **Stephen E. Palmer (1992)** — *Common Region: A New Principle of Perceptual Grouping*, Cognitive Psychology（格式塔共同区域原则与容器归属感）：<https://doi.org/10.1016/0010-0285(92)90014-S>
- **Apple Human Interface Guidelines — Popovers**：<https://developer.apple.com/design/human-interface-guidelines/popovers>（方向箭头因果系留、避开遮挡上下文、聚焦轻量操作）
- **Base UI — Popover Positioner & Collision Avoidance (`side`, `align`, `collisionPadding`, `collisionAvoidance`, `Arrow`)**：<https://base-ui.com/react/components/popover>
- **W3C CSS Anchor Positioning Level 1 (`position-try-fallbacks`, `flip-block`, `flip-inline`)**：<https://www.w3.org/TR/css-anchor-position-1/>
