# 智能体运行态光球（ThinkingOrb）

## 唯一职责

本规范仅定义智能体运行态光学球在隔离光学展柜或响应流状态锚点内的高分屏 Canvas 2D 九态粒子波动轨道物理渲染契约、指针引力响应、休眠节能机制、无障碍实时播报规则。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| AI 代理会话面板、悬浮 AI HUD、Agent 任务执行卡的实时状态可视化（对标并超越 `libraries.dev` `Thinking orbs`，100% 开源开放全部 9 态） | **应当使用 `ThinkingOrb`** | 专为 Agentic 交互范式设计，将不可见的模型推理/工具链阶段转译为平静、具辨识度的光学节律 |
| 常规非 AI 表单提交、接口保存、数据表加载 | **严禁使用 `ThinkingOrb`** | 应使用 [`Button`](./button.md) 内嵌零宽抖 Spinner、`Skeleton` 或 `Progress` |
| 装饰性铺满普通工作台顶栏、导航菜单、静态仪表盘卡片 | **严禁滥用** | 违反高信噪比克制原则与暗房隔离哲学；顶栏配色预览仅允许在主题弹窗内使用静态 `14px` 微缩色珠 |
| 需要展示精确百分比（如文件上传 `64%`、镜像拉取进度） | **严禁单用 `ThinkingOrb`** | 光球表达定性认知阶段，定量进度必须配对 `Progress` 与 `tabular-nums` 百分比 |
| 单独呈现光球却不配对可读状态文字（无障碍盲区） | **严禁无文字裸挂** | 必须与相邻 `aria-live="polite"` 状态文案配对（至少提供 `sr-only` 实时播报文本） |

## 依赖原子规范

- 上下文规则：[交互范式](../context/paradigm.md)、[宿主模式](../context/hosting.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[几何圆角](../visual/shape.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[微文案规范](../behavior/copy.md)
- 衍生场景范例：[悬浮 HUD 合成示例](../compositions/overlay-hud.md)、[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
ThinkingOrb.Container (inline-flex items-center gap-2.5，对外暴露语义状态包装)
├── [Optional Optical Chamber] (.ol-optical-chamber, 暗色 #070708 / 浅色石墨舞台 #14171f 或霜珠展柜 #eef1f6，同心圆角锁光 + 固定高度防跳)
│   └── ThinkingOrb.Stage (aria-hidden="true", data-ol-orb-state="<9-state>", data-ol-jewel="<accent>", data-ol-orb-size="xs|sm|md|lg")
│       └── HiDPI Canvas 2D Physics Engine (devicePixelRatio <= 2, ResizeObserver 自适应, getComputedStyle 实时读取 --ol-color-jewel-* 令牌)
│           ├── 3D 透视投影粒子 / 谐波声环 / 星座连线 / 雷达扫描 / 齿轮双环 / 利萨如光带物理场
│           ├── Cursor Gravity 指针引力偏转场 (cursorGravity={true} 时粒子实时微倾响应指针方向)
│           └── 离屏自动休眠控制器 (IntersectionObserver + document.visibilitychange + prefers-reduced-motion 单帧静画)
└── ThinkingOrb.StatusText (showLabel 控制显隐，role="status" aria-live="polite" aria-atomic="true"，与光球同步的状态标签)
```

## 微观工艺细则

### 一、HiDPI Canvas 2D 九态独立有机形态引擎（全面超越 `libraries.dev` 付费墙）

1. **100% MIT 开源真物理引擎（告别静态 CSS 径向渐变蓝球）**：
   - v3 的纯 CSS `radial-gradient` 旋转层在不同状态之间差异微弱；v4 彻底重构为**零外部依赖的高分屏 Canvas 2D 粒子、波动与 3D 轨道物理引擎**，将全部 **9 个 Agentic 阶段**映射为一眼即辨的独立几何/流体形态，并支持实时 **`cursorGravity?: boolean`**（粒子群随鼠标坐标产生轻柔物理引力偏转），100% 开源零付费墙。
   - 4 档确定性尺寸契约：**`xs`（`20px`）、`sm`（`32px`）、`md`（`64px`）、`lg`（`112px`）**，通过静态尺寸类锁定（零内联 `style={{}}`），在固定高度的 `OpticalChamber` 内切换尺寸不引发外部布局跳动（[stability.md](../behavior/stability.md)）。

| # | 状态枚举 (`state`) | 对应 Agentic 阶段 | v4 Canvas 2D 独立物理形态签名 | 色相与对比策略 | 默认配对文案（EN / zh-CN） |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `idle` | 待命 / 空闲 | 沉静 3D 斐波那契点阵球体（Fibonacci Dot-Sphere）在 3D 透视投影下极缓深呼吸 | 低饱和宝石基色 + 深度排序明暗 | `Ready` / `就绪` |
| 2 | `listening` | 语音/输入监听 | 响应式同心声学涟漪环 + 随谐波起伏的声振点阵 | 活跃宝石主色与亮核（默认 `cobalt`） | `Listening…` / `正在聆听…` |
| 3 | `thinking` | 深度链式推理 | 反向双轨 3D 轨道粒子晶格（Depth-Sorted Luminance + 柔和轨迹拖尾） | `cobalt` / 选定宝石色全谱 | `Thinking…` / `思考中…` |
| 4 | `planning` | 拆解步骤/编排 | 清晰多节点几何星座图（Constellation）+ 半透明动态连接丝线 | 偏理性几何高亮 + 节点微闪 | `Planning steps…` / `正在规划步骤…` |
| 5 | `searching` | 外部检索/查库 | 旋转发光雷达扇形扫描弧（Sweeping Radar Arc），掠过点阵时点亮余晖脉冲 Ping | 高辨识亮核雷达束 + 衰减余晖点 | `Searching sources…` / `正在检索资料…` |
| 6 | `tool-calling` | 执行外部工具/API | 同步双联锁动能环（Interlocking Kinetic Rings）+ 精密机械相位刻度跳动 | 宝石主色 + 锐利白光相位脉冲 | `Running tool…` / `正在调用工具…` |
| 7 | `streaming` | 持续生成输出 | 流动的多股利萨如 / 正弦丝绸光粒子带（Lissajous Silk Ribbons） | 柔和宝石浅阶，稳频不抢阅读焦点 | `Responding…` / `正在生成回复…` |
| 8 | `waiting-approval` | **Human-in-the-Loop 等待人类审批** | 悬停稳态双光晕信标（Double-Halo Beacon）+ 平静呼吸聚焦环，明确传达等待人类拍板 | 语义警示琥珀（`--ol-color-warning-solid`） | `Approval required` / `等待你的确认` |
| 9 | `done` | 任务完成 | 晶格星环收敛定格（Crystalline Star-Ring）完成对称收束，随即平稳归静 | 短暂 `--ol-color-success-solid` 晶亮收尾 | `Completed` / `已完成` |

2. **状态无缝形变过渡**：9 态切换时不销毁重建 `<canvas>`，而是平滑插值形态权重与色板采样，确保连续状态流转（`thinking → planning → searching → tool-calling → waiting-approval → streaming → done`）无闪黑断帧。

### 二、双极光学展柜与浅色去黑洞适配（联动 [`surface.md`](../visual/surface.md)）

3. **双极同心光学展柜（Standalone / Showcase / Card 头部形态）**：
   - 当 `ThinkingOrb` 以 `md` / `lg`（`64px` / `112px`）作为独立焦点展示时，安放于同心双层圆角展柜（`.ol-optical-chamber`）：暗色模式为 `#070708` 哑光暗室；**浅色模式严禁生硬戳入纯黑 `#000000` 黑盒**，改用配柔和瓷灰内凹双框的 **石墨暗光舞台（`#14171f`）** 或按需切换 **霜珠展柜（`#eef1f6`）**。
   - 渲染器自动检测当前主题极性，在浅色画布内联模式（`showChamber={false}`）下提升深宝石色墨水权重与清晰边缘对比，绝不发白融失，同时绝不向外散射脏蓝雾影。

### 三、Strict CSP、零硬编码实时令牌采样与自动休眠

4. **100% Strict CSP 与实时 `getComputedStyle` 取色**：
   - **零 JSX `style={{}}`、零 `<style>`、零 `setAttribute('style')`、零源码硬编码渲染色值**。
   - 渲染器通过 `getComputedStyle(el)` + `1×1` 离屏颜色探针实时解析 `--ol-color-jewel-<accent>-solid/bright/deep`、`--ol-color-warning-solid`、`--ol-color-success-solid` 并自动响应主题与宝石色切换（监听 `MutationObserver` / 主题事件刷新调色板）。
5. **高分屏锐度与自动功耗休眠**：
   - Canvas 缓冲区根据 `Math.min(window.devicePixelRatio || 1, 2)` 与 `ResizeObserver` 同步物理像素尺寸，保证 Retina 屏幕粒子与星座丝线毫厘锐利。
   - 内置 `IntersectionObserver`（`autoPauseOffscreen={true}` 默认开启）与 `document.visibilityState === 'hidden'` 后台挂起 + 外部 `paused?: boolean` 开关；滚出视口或标签页隐藏时立刻取消 `requestAnimationFrame`（0% 空闲 CPU/GPU）。

### 四、无障碍与系统偏好铁律

6. **强制 `aria-live="polite"` 文本配对**：
   - Canvas 视觉层标记 `aria-hidden="true"`；外层同步输出 `role="status"` + `aria-live="polite"` + `aria-atomic="true"` 状态文案，支持 `showLabel` 与 `labelVisibility="visible" | "sr-only"` 控制视觉呈现而不丢失读屏播报。
7. **`prefers-reduced-motion: reduce` 清晰静态单帧降级**：
   - 检测到系统减弱动效偏好时，**彻底取消连续 `rAF` 循环**，直接针对当前 9 态绘制对应形态最具代表性的高清晰度**单帧静态构成**（例如 `planning` 静态星座、`searching` 静态雷达扇面、`waiting-approval` 静态双环信标），零眩晕风险且 9 态仍一眼可辨。
8. **`prefers-contrast: more` 与 `forced-colors: active`**：
   - 高对比度与强制色模式下提升线条权重并由外层状态文案与清晰边界确保完整可读性。

## 状态矩阵

| `state` | Canvas 2D 物理构图 | 指针引力响应 | 离屏/后台休眠 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :---: | :---: | :--- |
| `idle` | 3D 斐波那契点阵球体慢呼吸 | 轻柔响应 | 自动休眠 | 静态 3D 点阵球单帧（0 `rAF`） |
| `listening` | 同心声学涟漪环 + 谐波振点 | 轻柔响应 | 自动休眠 | 静态同心声环单帧 |
| `thinking` | 反相双轨 3D 粒子晶格与柔尾 | 响应 | 自动休眠 | 静态 3D 轨道晶格单帧 |
| `planning` | 多节点几何星座与连接丝线 | 响应 | 自动休眠 | 静态星座连线单帧 |
| `searching` | 发光雷达扇形扫描与余晖 Ping | 响应 | 自动休眠 | 静态雷达扇面单帧 |
| `tool-calling` | 双联锁机械动能环与相位刻度 | 轻柔响应 | 自动休眠 | 静态双环刻度单帧 |
| `streaming` | 多股利萨如/正弦丝绸粒子带 | 响应 | 自动休眠 | 静态光带单帧 |
| `waiting-approval` | 琥珀双光晕信标与呼吸聚焦环 | 沉稳微倾 | 自动休眠 | 静态清晰琥珀双环单帧 |
| `done` | 晶格星环对称收束定格 | 静止 | 收束后休眠 | 静态晶格星环单帧 |

## 现有实现审计（v4 重构记录）

1. **v3 静态 CSS 渐变蓝球痛点（已在 v4 彻底重构）**：v3 基于 CSS `radial-gradient` 的旋涡圆球在 9 态切换时视觉差异不明显，缺少粒子景深与指针交互张力。**v4 升级**：全面替换为 HiDPI Canvas 2D 九态独立物理形态引擎，加入 `cursorGravity`、6 宝石令牌实时采样与 `ResizeObserver` / `IntersectionObserver` 休眠。
2. **浅色模式黑洞割裂修复**：配合 v4 `OpticalChamber` 引入浅色石墨舞台（`#14171f`）与霜珠展柜（`#eef1f6`），彻底消除纯白页上的生硬纯黑块。

## 自动化验收条件

1. **9 态非空白像素与形态区分断言（Playwright）**：依次切换全部 9 个 `state` 值，断言 `<canvas>` `getImageData()` 有效非零像素 `nonZeroPixels > 0`，且不同状态间采样像素分布存在显著差异；相邻 `[aria-live="polite"]` 文本实时同步；`axe-core` 零违例。
2. **休眠与减弱动效断言**：在 `paused={true}`、滚出视口或 `prefers-reduced-motion: reduce` 下，断言单帧绘制完成后 `rAF` 持续帧计数增量 `=== 0`。
3. **空间高度稳定断言**：在锁定高度的 `OpticalChamber` 内依次切换 `size`（`xs` / `sm` / `md` / `lg`）与全部 9 态，断言展柜外部下方锚点 `|ΔY| === 0px`。
4. **Strict CSP 与零硬编码断言**：`STRICT_CSP`（`style-src 'self'`）下切换 9 态 × 6 宝石色，断言 `securitypolicyviolation === 0`、零 `<style>`、零 JSX `style={{}}`、源码零硬编码渲染色值。
