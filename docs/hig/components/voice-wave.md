# 语音谐波律动引擎（VoiceWave）

## 唯一职责

基于高分屏 Canvas 2D 多阶谐波包络引擎呈现语音监听或实时播报态的边缘辉光声波或径向声环，支持接入原生 Web Audio `AnalyserNode` 真实频谱或零依赖语音合成包络回退。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| AI 语音对话输入监听、语音合成实时播报、悬浮语音指令 HUD 边缘辉光与声波环（100% MIT 开源，超越 `libraries.dev` `Voice` & `Voice ring`） | **应当使用 `VoiceWave`** | 专职声学能量与人声频率包络可视化，支持真麦克风频谱与无权限演示态无缝切换 |
| 非语音纯文本推理、规划、检索、工具调用 | **严禁替代 `ThinkingOrb`** | 文本型智能体多阶段状态应使用 [`ThinkingOrb`](./thinking-orb.md) |
| 常规音频播放器精确进度条与拖拽时间轴 | **严禁替代 `KineticSlider` / `Progress`** | `VoiceWave` 表达实时声学活度而非可拖拽时间戳 |
| 静默无语音场景下的纯装饰闪烁彩带 | **严禁常亮空转** | `active={false}` 时必须平滑衰减归零并彻底休眠 `rAF` |

## 依赖原子规范

- 上下文规则：[输入模态](../context/modality.md)、[交互范式](../context/paradigm.md)、[宿主模式](../context/hosting.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[几何圆角](../visual/shape.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)
- 衍生场景范例：[悬浮 HUD 合成示例](../compositions/overlay-hud.md)、[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
VoiceWave.Root (relative inline-flex items-center justify-center, overflow: clip; contain: paint layout style)
├── Canvas Harmonic Renderer (aria-hidden="true", pointer-events-none, HiDPI devicePixelRatio 自适应)
│   ├── [variant="edge"] 多阶正弦叠加丝带辉光 + 边缘声压弥散层（契合底部/顶部语音输入栏或 HUD 边缘）
│   └── [variant="ring"] 径向傅里叶闭合谐波声环 + 内核声能呼吸晕（契合语音通话/聆听中心焦点）
└── [Optional Status Live Region] (role="status", aria-live="polite", 播报 Listening / Speaking / Muted 状态)
```

## 微观工艺细则

### 一、双形态谐波物理模型（`variant="edge" | "ring"`）

1. **多阶叠加谐波丝带（`variant="edge"`）**：
   - 通过 3–4 层相位错开的叠加正弦包络（基频 + 2 次/3 次谐波，两端乘以汉宁窗函数 $w(x) = \sin^2(\pi x)$ 确保起止两端平滑归零不撞墙）绘制丝滑透明光带，搭配柔和底部光晕，复现并超越顶配语音助手边缘声波质感。
2. **闭合极坐标声环（`variant="ring"`）**：
   - 在极坐标半径上叠加整数阶角向谐波：
     $$r(\theta, t) = R_0 + \sum_{k=2}^{5} a_k(t) \sin\!\left(k\theta + \omega_k t + \phi_k\right)$$
   - 因为全部角频率系数 $k \in \mathbb{Z}^+$ 为正整数，首尾 $\theta = 0$ 与 $\theta = 2\pi$ 必然满足 $C^\infty$ 连续无缝闭合，绝不出现接缝折角。
3. **三档声学强度预设（`intensity?: 'calm' | 'listening' | 'speaking'`）**：
   - **`calm`**：极低振幅平缓基波，传达语音通道就绪待命但不干扰阅读。
   - **`listening`**：中频敏捷细微颤动，即时响应环境微弱收音与用户起音意图。
   - **`speaking`**：饱满多频段拟真语流起伏（叠加音节停顿包络，模拟自然人声顿挫而非机械单调正弦循环）。

### 二、真实 Web Audio `AnalyserNode` 与确定性回退

4. **零依赖真实音频桥接（`analyser?: AnalyserNode`）**：
   - 当调用方传入浏览器的原生 Web Audio `AnalyserNode` 时，组件每帧从预分配的 `Uint8Array`（零每帧 GC 分配）读取 `getByteFrequencyData()`，将低/中/高频段能量（人声共振峰区间 `85Hz–3.4kHz` 加权）经指数滑动平均（EMA）平滑后直接调制各阶谐波振幅，无突兀抖刺。
   - 未传入 `analyser` 时自动回退到**确定性多频率语音包络生成器**，无需请求麦克风权限即可在展厅、文档与流式播报场景呈现自然有机声波。
5. **激活与静默平滑衰减（`active?: boolean`）**：
   - 从 `active={true}` 切至 `false` 时，振幅在 `240ms` 内指数平滑收敛归零至细微静默基线，归零后立即释放 `requestAnimationFrame` 进入 **0% 功耗休眠**，绝不突然硬切消失或空转消耗电池。

### 三、双极性适配、Strict CSP 与无障碍护栏

6. **实时令牌取色（零硬编码）**：
   - 经 `getComputedStyle(el)` 读取 `--ol-color-jewel-*` / `--ol-color-accent-*` 令牌；暗色暗房与浅色石墨舞台（`#14171f`）采用叠加清透亮核辉光（`lighter` / 高亮透明叠加）；浅色霜珠展柜（`#eef1f6`）自动切换为高对比深宝石墨水丝带（常规合成模式），避免浅底亮线发白难辨。
7. **100% Strict CSP 零内联样式**：
   - 零 JSX `style={{}}`、零 `<style>`、零 `setAttribute('style')`；舞台尺寸由静态 CSS 类锁定（遵守 [stability.md](../behavior/stability.md) Tier A，切换 `variant` / `intensity` / `active` 时高度变化 `0px`）。
8. **离屏休眠与无障碍降级**：
   - `IntersectionObserver` 离屏挂起 + `document.visibilityState === 'hidden'` 后台休眠。
   - Canvas 视觉层标记 `aria-hidden="true"`；必须与可读语音状态文案（`aria-live="polite"`）配对，严禁只靠声波表达“麦克风正在录音”。
   - **`prefers-reduced-motion: reduce`**：停止波形高频摆动，渲染一条清晰安静的静态谐波轮廓线（激活态略增亮并配明确文字标签，零闪烁零持续 `rAF`）。
   - **`forced-colors: active`**：采用 `Highlight` 实线波形或清晰系统轮廓线。

## 状态矩阵

| 状态 / 配置 | 音频源 | 谐波表现 | 帧循环休眠 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :--- | :--- | :--- |
| `active=false` | 忽略 | 收敛为沉静基线/静默圆环 | **归零后 0 `rAF`** | 静默基线 |
| `active=true, calm` | `AnalyserNode` 或拟真低包络 | 柔和缓慢微幅波动 | 视口可见时运行 | 静态低幅谐波轮廓 |
| `active=true, listening` | 实时频谱或高敏监听包络 | 敏捷细密多谐波微振 | 视口可见时运行 | 静态中幅双线轮廓 + 状态文案 |
| `active=true, speaking` | 实时频谱或拟人语流停顿包络 | 饱满起伏多层光带/闭合声环 | 视口可见时运行 | 静态清晰高亮轮廓 + 状态文案 |

## 自动化验收条件

1. **双形态真实像素渲染断言（Playwright）**：分别渲染 `variant="edge"` 与 `variant="ring"`，断言 `<canvas>` 采样 `nonZeroPixels > 0`，且两种形态的像素分布存在显著差异。
2. **静默休眠与减弱动效断言**：设置 `active={false}`（等待 `300ms` 衰减收敛后）、滚出视口或开启 `prefers-reduced-motion: reduce`，断言零持续 `rAF` 回调消耗。
3. **空间稳定与 Strict CSP 断言**：连续切换 `variant`、`intensity`、`active`，断言容器外围锚点 `|ΔY| === 0px`；`STRICT_CSP`（`style-src 'self'`）下 `securitypolicyviolation === 0`、零 `<style>`、零 JSX `style={{}}`。
4. **无障碍树断言**：`<canvas>` 具备 `aria-hidden="true"`，启用状态标签时存在 `aria-live="polite"` 文本，`axe-core` 零违例。
