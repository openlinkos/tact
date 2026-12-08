# 活跃边界流光指示器（BorderBeam）

## 唯一职责

在处于活跃执行、正在生成或聚焦推理状态的 AI 提示输入框、运行中任务卡或独立暗室展柜外缘渲染克制的 GPU 合成层单道微光扫边，将用户的视觉注意力精确引导至当前正在发生智能计算的唯一焦点。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 正在接收或生成回复的 AI 提示输入框（Prompt Composer）、正在执行推理/工具链的 Agent 任务卡片、独立暗室画廊展柜（对标并超越 `libraries.dev` `Border beam`） | **应当使用 `BorderBeam`** | 精准编码“此刻正在发生智能计算或聚焦激活”的高价值动态信号 |
| 常规静态业务卡片、定价表套餐卡片、数据表格外框、普通表单卡片、空闲仪表盘面板 | **严禁大面积铺设（Hard Anti-Pattern）** | 给静态卡片盲目加流光边框是典型“AI 垃圾风（AI Slop）”，彻底破坏高信噪比与 9px 模糊法视觉单焦点铁律 |
| 同屏同时点亮超过 2 个 `BorderBeam` | **严禁同时泛滥** | 流光属于最高级动态注意力预算，单视口常规工作台严格限制 **同时仅 1 处活跃**（展厅画廊展示模式除外） |
| 常规按钮、输入框的键盘聚焦状态提示 | **严禁替代 `:focus-visible`** | 键盘焦点必须使用即时响应、满足 `>= 3:1` 对比度的静态 `2px` `--ol-color-focus-ring` 轮廓环（见 [焦点管理](../behavior/focus.md)） |
| 静态选中的表格行、卡片或导航项 | **严禁使用流光动画** | 静态选中态应使用静默高亮边框或表面阶梯抬升，零持续循环动画 |

## 依赖原子规范

- 上下文规则：[交互范式](../context/paradigm.md)、[宿主模式](../context/hosting.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[几何圆角](../visual/shape.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[焦点管理](../behavior/focus.md)、[系统反馈](../behavior/feedback.md)、[系统偏好响应](../behavior/preferences.md)
- 衍生场景范例：[悬浮 HUD 合成示例](../compositions/overlay-hud.md)、[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
Host Container (relative, 指定标准圆角如 rounded-container 12px / rounded-overlay 16px, isolation: isolate)
├── BorderBeamLayer (.ol-border-beam-host, aria-hidden="true", pointer-events: none, absolute inset-0 rounded-[inherit])
│   ├── Bloom Layer (.ol-border-beam-bloom, -inset-px overflow-clip, 柔和光学辉光彗尾层，严格收束在边缘附近)
│   └── Crisp Core Mask Frame (.ol-border-beam-core, mask-composite: exclude 精准镂空 1–2px 边框槽)
│       └── Beam Rotor (family="rotate" 旋转彗尾转子 / family="pulse" 对称呼吸光晕，纯 GPU transform/opacity 合成层)
└── Host Content (z-index: 1，不透明或 L4 玻璃正常内容区，与流光层完全解耦无指针阻挡，切换 active 零布局抖动)
```

- **装饰层零语义干扰**：`BorderBeam` 必须标记 `aria-hidden="true"` 与 `pointer-events: none`，绝不拦截宿主点击、文本选中或屏幕阅读器焦点；与 [`ThinkingOrb`](./thinking-orb.md) 配合使用时，由任务容器自身提供 `aria-busy` 或 `aria-live="polite"` 语义状态。

## 微观工艺细则

### 一、双运动家族（`rotate` / `pulse`）× 三质感变体（`glow` / `dither` / `mono`）

1. **100% 开源全维度参数开放**：完整开放 **`family`（`rotate` / `pulse`）**、**`look`（`glow` / `dither` / `mono`）**、`speed`（`slow` / `normal` / `fast`）、`active` / `state`（`active` / `paused` / `idle`）、`tone`（`accent` / `warning` / `success` / `danger`）、`thickness`（`1` / `1.5` / `2`）与 `radius`（`control` / `container` / `overlay` / `frame` / `full`）全部正交组合，零付费锁，同时补齐浅色瓷白与浅色石墨舞台（`#14171f`）双极调校。
2. **双运动家族（`family`）**：
   - **`rotate`（默认 · 彗尾轨道扫边）**：双层光学结构（外层柔和 Bloom 尾迹 + 内层锐利高光亮核），沿宿主边框做匀速彗尾巡航，显著超越 v3 单薄平线质感。
   - **`pulse`（对称呼吸边缘脉流）**：面向聚焦语音输入、等待确认或需要低方向性干扰的静态任务容器，采用纯 `opacity` / 柔和对称周界呼吸，避免持续单向扫光分散文字阅读视线。
3. **三档光学质感（`look`）**：
   - **`glow`（宝石辉光彗尾）**：`70°–95°` 光学弧段，亮核采用 `--ol-color-accent-bright` 混合高光白点，尾迹经 `--ol-color-accent-solid` 平滑衰减归零；浅色瓷白下自动降低白核权重、强化主色深度以维持边缘锐度，并严禁超过 `2px` 霓虹外泄。
   - **`dither`（光学半调点阵脉冲）**：通过静态重复半调遮罩呈现克制、精密的虚点/分段脉冲光学刻度边，极具终端与硬核研发仪器的辨识度，同时零主线程重绘。
   - **`mono`（建筑级单色拉丝银光）**：面向极高密度开发者工作台（代码 Agent 输入框、终端执行框），采用零彩度中性银白/冷石墨扫光，在 9px 模糊法测试下几乎不引入额外色彩噪点。
4. **语义色槽映射（与 Agentic 状态联动）**：
   - `accent`（默认）：常规推理、流式生成、AI 提示输入激活；
   - `warning`（`solar`）：需要人类审批（Human-in-the-Loop）的暂停提示边框，搭配 `family="pulse"` 或 `speed="slow"` 平缓提示；
   - `success` / `danger`：仅在单次终态短促收敛闪过（`<= 600ms` 后自动转 `idle` 熄灭），严禁无限循环绿/红跑马灯。

### 二、纯 GPU 合成层动画与 Axiom 8 Metal 性能安全

5. **纯 `transform: rotate()` 合成层驱动（拒绝主线程重绘）**：
   - 虽然 CSS Houdini `@property --angle` + `conic-gradient(from var(--angle), ...)` 写法简短，但在多数浏览器引擎中会每帧触发主线程 Paint 重绘。
   - **OpenLinkOS 强制采用零重绘合成层架构**：在 `mask-composite: exclude` 镂空的 `1px–1.5px` 边框槽内部放置一个边长为宿主对角线上限（如 `width: max(150%, 150cqb); aspect-ratio: 1` 或居中大圆盘）的静态 `conic-gradient` 转子元素 `.ol-beam-rotor`，仅对其执行 **`@keyframes ol-beam-spin { to { transform: translate(-50%, -50%) rotate(360deg); } }`**，配合 `will-change: transform` 与 `contain: strict` 锁定到独立 GPU 合成层，确保在 120Hz ProMotion 屏幕与 macOS Chromium ANGLE/Metal 下 `p95 <= 16.7ms` 且零主线程 Paint 开销。
6. **严守 Axiom 8 金属安全红线**：
   - 转子层与遮罩层**严禁同时挂载 `backdrop-filter`、`filter: blur()` 或大半径 `box-shadow`**；若宿主是 L4 液态玻璃（如悬浮 AI HUD），`BorderBeam` 必须作为与玻璃底盘平级的独立绝对定位遮罩层，绝不触发玻璃层重采样。
7. **旋转周期与节奏克制**：
   - 三档离散周期：`slow`（`6s`，审批等待/温和待机提醒）、`normal`（`3.6s`，默认 AI 推理/输入活跃）、`fast`（`2.0s`，短促工具调用/搜索峰值）。**严禁低于 `1.5s`**，避免高速旋转跑马灯诱发视觉疲劳与前庭不适。
8. **平滑启停淡入淡出**：
   - 从 `idle → active` 时，流光层以 **`200ms ease-out`** 从 `opacity: 0 → 1` 淡入；从 `active → idle`（AI 生成结束）时，流光层以 **`240ms ease-out`** 淡出至 `opacity: 0` 后彻底挂起动画（`animation: none`），释放全部合成层内存，绝不留一个隐形元素在后台持续空转。

### 三、几何同心锁定与 Strict CSP 架构

9. **严格继承宿主圆角轮廓**：
   - `.ol-beam-layer` 强制 `border-radius: inherit`；严禁在宿主或遮罩层使用与宿主几何不匹配的 `corner-shape: squircle` 导致四角流光脱轨断层（遵循 [几何圆角](../visual/shape.md) 轮廓锁定定律）。
   - 宿主原有静态 `1px` 细边（`--ol-color-border`）保留在底层，流光槽精准叠加覆盖在同位置 `inset: 0` 上，保证流光未扫过的另外 270° 边依然保持结构清晰、不发虚。
10. **Strict CSP 零内联样式契约**：
    - **零 JSX `style={{}}`、零 `setAttribute('style')`、零运行时 `<style>`、零 `light-dark()`**。
    - 全部外观与状态通过有界 `data-*` 属性控制：`data-ol-beam-state="active|paused|idle"`、`data-ol-beam-family="rotate|pulse"`、`data-ol-beam-look="glow|dither|mono"`、`data-ol-beam-speed="slow|normal|fast"`、`data-ol-beam-tone="accent|warning|success|danger"`、`data-ol-beam-thickness="1|1.5|2"`，对应规则静态编译在 `openlinkos.css` 中，100% 通过 `STRICT_CSP`（`style-src 'self'`）门禁。
    - 切换 `active={true | false}` 仅渐变 `opacity`，宿主容器尺寸与外围锚点偏移严格为 **`0px`**（[stability.md](../behavior/stability.md)）。
11. **不可见自动休眠**：宿主移出视口（`IntersectionObserver`）或页面切换至后台（`visibilitychange`）时，自动设置 `data-ol-beam-state="paused"` 挂起 GPU 动画（`animation-play-state: paused`）。

### 四、无障碍与系统偏好降级

12. **`prefers-reduced-motion: reduce` 明确替代方案**：
    - 彻底停止转子旋转（`animation: none`）。
    - 当 `data-ol-beam-state="active"` 时，不直接消失导致丢失运行态反馈，而是**降级为清晰、平静的静态高亮细边框**（`glow` 态用 `1.5px solid --ol-color-accent-solid` 低饱和静态边；`mono` 态用 `1.5px solid --ol-color-border-strong`），确保动效敏感用户同样能清晰识别活跃 AI 容器。
13. **`prefers-contrast: more` 与 `forced-colors: active`**：
    - 高对比度模式下将边框槽厚度提升至 `2px`；
    - Windows 强制色模式下隐藏渐变转子遮罩，活跃态直接为宿主外框应用 `2px solid Highlight` 静态系统色轮廓，保证高对比可读性。

## 状态矩阵

| `state` | `rotate` 彗尾形态 | `pulse` 呼吸形态 | GPU 合成开销 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :--- | :--- | :--- |
| `idle` | 不可见（`opacity: 0`，宿主显正常静态细边） | 同左 | **0（`animation: none`）** | 不可见（宿主正常静态边） |
| `active` | 双层 Bloom + 亮核弧匀速扫行（支持 `glow` / `dither` / `mono`） | 对称柔和周界呼吸微辉（支持 `glow` / `dither` / `mono`） | 极低（纯 `transform` / `opacity` 合成层） | **静止高亮细边框**（零旋转零呼吸） |
| `paused` (失焦/离屏) | 暂停在当前相位 | 暂停在当前相位 | **0（`animation-play-state: paused`）** | 静止高亮细边框 |
| `forced-colors` (`active`) | 隐藏流光遮罩，显示 `2px solid Highlight` | 同左 | **0** | `2px solid Highlight` |

## 现有实现审计（v4 演进记录）

1. **v3 单薄平线升级为双层彗尾流光**：v3 单层边框线在暗室与浅色模式下层次单薄且仅有单一旋转模式。**v4 重构**：在 `packages/registry/src/components/ui/border-beam.tsx` 升级为 `.ol-border-beam-bloom` + `.ol-border-beam-core` 双层光学架构，完整落地 `family="rotate | pulse"` 与 `look="glow | dither | mono"`，全部采用令牌驱动（零硬编码颜色）与 Strict CSP `data-*` 控制。

## 自动化验收条件

1. **合成层零重排零重绘断言（Playwright + CDP Trace）**：启用 `state="active"` 分别测试 `family="rotate"` 与 `family="pulse"` 录制 1 秒动画，断言零 Layout 事件、主线程长任务为 `0`，转子层仅动画 `transform`/`opacity` 且 `p95` 帧间隔 `<= 16.7ms`。
2. **圆角轮廓贴合、零指针拦截与零布局偏移断言**：宿主设 `rounded-overlay`（`16px`）时，断言 `.ol-border-beam-host` 计算 `borderRadius === "16px"`、`pointerEvents === "none"`、`aria-hidden === "true"`；切换 `active`、`family`、`look` 期间宿主尺寸与下方锚点变化严格 `0px`。
3. **休眠与暂停释放断言**：切换 `state="idle"` 或将元素滚出视口，断言转子计算 `animationName === "none"` 或 `animationPlayState === "paused"`。
4. **偏好回退断言**：在 `prefers-reduced-motion: reduce` 下 `state="active"`，断言零旋转/呼吸动画且呈现清晰静态高亮边框；在 `forced-colors: active` 下流光层隐藏并展示系统 `Highlight` 边界。
5. **Strict CSP 与范围自律断言**：在 `STRICT_CSP`（`style-src 'self'`）下切换全部 `family` × `look` × `speed` × `tone` × `state` 组合，断言 `securitypolicyviolation === 0`、零 `<style>`、零 `[style]` 属性；Showcase 常规工作台基准页同时处于 `data-ol-beam-state="active"` 的实例数严格 `<= 1`。
