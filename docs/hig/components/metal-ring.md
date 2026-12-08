# 液态拉丝金属高光环（MetalRing）

## 唯一职责

基于高分屏 Canvas 2D 各向异性角度反射着色算法，围绕按钮、图标或徽章绘制随指针方位角或环境巡航平滑流转的拉丝钛铬液态金属高光边环。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 旗舰入口图标徽章、品牌认证印章、AI 硬件/工具入口高光环、展厅物理材质展示（100% MIT 开源，超越 `libraries.dev` `Metal`） | **应当使用 `MetalRing`** | 在无 WebGL / Three.js 依赖前提下，用精密各向异性角向高光呈现冷冽的 CNC 拉丝钛/镀铬质感 |
| 常规业务列表里的 20 个普通图标按钮或表格行操作按钮 | **严禁批量滥用（Hard Anti-Pattern）** | 高反光金属边环属于稀缺焦点预算，单屏工作台仅允许点缀 1–2 处核心锚点，严禁铺满工具栏 |
| 表达 AI 推理活跃运行态的矩形输入框/任务卡边缘扫描 | **严禁替代 `BorderBeam`** | 矩形容器活跃任务流光应使用 [`BorderBeam`](./border-beam.md) |
| 常规键盘聚焦环（`:focus-visible`） | **严禁替代焦点环** | 金属环纯属装饰光学层（`aria-hidden="true"`），内部交互控件必须保有清晰 `>= 3:1` 的 `--ol-color-focus-ring` |

## 依赖原子规范

- 上下文规则：[用户意图](../context/intent.md)、[输入模态](../context/modality.md)、[宿主模式](../context/hosting.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)
- 衍生场景范例：[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
MetalRing.Root (relative inline-flex items-center justify-center, isolate)
├── Canvas Specular Layer (aria-hidden="true", pointer-events-none, HiDPI devicePixelRatio 自适应)
│   ├── Base Brushed Anisotropic Ring (沿径向/切向多瓣余弦角向亮度分布 I(θ) = Σ w_k · cos^{p_k}(θ - φ_k))
│   ├── Micro-Chromatic Rim Dispersion (极克制 1px 边缘冷暖色散镶边，随主题宝石色微妙调制)
│   └── Specular Sweep Lobes (跟随指针方位角 atan2(dy, dx) 或缓慢环境巡航旋转的主/副高光瓣)
└── Inner Core Slot (z-10, 承载居中图标、按钮或微型徽章，完整透传交互与 :focus-visible 焦点)
```

## 微观工艺细则

### 一、各向异性拉丝金属光学模型（Anisotropic Brushed Specular Model）

1. **多瓣角向反射函数（零粗糙线性渐变）**：
   - 真实 CNC 拉丝圆环（如精密镜头对焦环、钛金属表圈）的反射并非单一平庸的线性斜切渐变，而是沿圆周呈**双对称主高光瓣 + 交叉次高光瓣 + 微弱拉丝高频纹理**的各向异性分布：
     $$I(\theta, \phi) = I_{\text{base}} + A_1 \cos^{6}(\theta - \phi) + A_2 \cos^{4}(\theta - \phi + \pi) + A_3 \cos^{10}\!\left(2(\theta - \phi) + \tfrac{\pi}{3}\right)$$
   - 在 Canvas 2D 中通过高分屏（`devicePixelRatio` 钳制 `<= 2` 兼顾锐度与带宽）分段角向弧段或 `createConicGradient` 叠加多层径向内倒角高光，呈现刀锋般锐利的液态金属光泽，零外部 WebGL / Three.js 依赖。
2. **四档合金表面（`variant`）、三档轮廓几何（`shape`）与微色散边缘折射**：
   - 完整开放 `variant?: 'titanium' | 'chrome' | 'obsidian' | 'gold'`、`shape?: 'circle' | 'pill' | 'rounded'`、`thickness?: 'thin' | 'normal' | 'bold'`（`2.5px / 4px / 6px`）与 `speed?: 'slow' | 'normal' | 'fast'` 全部正交组合。
   - 在金属主高光峰外侧叠加极薄（`0.5px–1px`）冷暖色散折射微边，使金属环在静止与微旋时既保持工业中性高冷，又自然呼应 OpenLinkOS 6 大 OKLCH 宝石主题。
   - **全部颜色实时经 `getComputedStyle(el)` 从 `--ol-color-*` CSS 令牌读取**，彻底杜绝组件 TS 源码硬编码 `#hex` / `rgb()`。
3. **双极性材质校准（暗房钛铬 vs 浅色霜珠铂银）**：
   - **暗色模式 / 浅色石墨舞台（`#14171f`）**：高光峰面向纯净冷银白，暗部沉入深石墨灰，强反差凸显暗房雕刻金属质感。
   - **浅色霜珠展柜（`#eef1f6`）与瓷白卡片（`#ffffff`）**：收紧纯白高光溢出，强化中灰—深冷钛的暗瓣对比与 `1px` 内凹冷灰接缝，确保金属环在浅色页面上同样如真实机械表圈般清晰立体，绝不“发白隐身”。

### 二、指针方位角追踪与环境巡航

4. **丝滑指针方位响应**：
   - 桌面精细指针（`@media (hover: hover)`）下，监听宿主或周边指针坐标计算相对中心方位角 $\phi_{\text{target}} = \text{atan2}(y - c_y, x - c_x)$，以平滑角速度阻尼（Shortest-Arc Lerp，避免 $-\pi \leftrightarrow +\pi$ 跳变）驱动金属高光随手腕转动；
   - 无指针悬停时自动进入极低速环境巡航（周期 `8s–12s` 柔和慢扫）或保持静止高光角（`ambient?: boolean` 可控）。
5. **交互穿透零遮挡**：
   - `<canvas>` 层强制 `pointer-events: none` 与 `aria-hidden="true"`，绝不阻挡内部按钮点击、悬停态或 `:focus-visible` 焦点轮廓。

### 三、Strict CSP、性能休眠与无障碍降级

6. **100% Strict CSP 零内联样式**：
   - 严禁 JSX `style={{}}`、`<style>` 或 `setAttribute('style')`；环体尺寸档位（如 `sm` / `md` / `lg`）通过静态 Tailwind / `.ol-metal-ring-*` CSS 类声明，Canvas 内部绘图缓冲区尺寸通过 DOM 属性 `canvas.width` / `canvas.height` 同步 `ResizeObserver` 测量值（非 CSS `style` 属性）。
7. **自动功耗休眠**：
   - 集成 `IntersectionObserver`（离屏立即取消 `rAF`）与 `document.visibilityState === 'hidden'` 后台挂起；当 `ambient={false}` 且指针静止收敛后主动停止 `rAF`，做到 **0% 空闲 GPU/CPU 占用**。
8. **`prefers-reduced-motion: reduce` 静态雕刻态**：
   - 停止全部环境巡航与动态追随，首帧在经典 `135°` 顶光角渲染一张高解析度静态拉丝金属高光环后立即退出 `rAF`，零持续动画但保留全部工艺美感。
9. **`forced-colors: active` 降级**：
   - 隐藏或淡化 Canvas 渐变反光，由宿主边框呈现清晰 `2px solid CanvasText` / `Highlight` 系统边界。

## 状态矩阵

| 状态 / 配置 | 高光相位驱动 | 帧循环策略 | 浅色霜珠适配 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :--- | :--- | :--- |
| `ambient`（环境慢扫） | 匀速低频角巡航（`8s–12s`） | 仅视口内可见时运行 `rAF` | 强化深钛暗瓣 + 清晰内凹边 | `135°` 单帧静态拉丝高光（0 `rAF`） |
| `pointer-active`（指针追踪） | 最短弧阻尼追踪 `atan2(dy, dx)` | 收敛误差 `< 0.002 rad` 后自动停帧 | 同左 | 静态 `135°` 单帧 |
| `paused` / 离屏 / 后台 | 冻结当前角度 | **0 持续计算** | 同左 | 静态单帧 |

## 自动化验收条件

1. **真实非空白像素断言（Playwright）**：渲染 `MetalRing` 后采样 `<canvas>` `getImageData()`，断言非透明有效像素数 `nonZeroPixels > 0`，且在暗色与浅色模式下均具备显著亮暗反差（峰值亮度与谷值亮度差 `> 40`）。
2. **Strict CSP 与零硬编码断言**：`STRICT_CSP`（`style-src 'self'`）下 `securitypolicyviolation === 0`、零 `<style>`、零 JSX `style={{}}`；静态代码扫描源码无裸 `#hex` / `rgb()` 色值直接写死渲染色。
3. **离屏休眠与减弱动效断言**：在 `prefers-reduced-motion: reduce` 或元素滚出视口时，确认仅执行单帧绘制后零持续 `rAF` 消耗。
4. **交互穿透与空间稳定断言**：点击 `MetalRing` 内部嵌套按钮 100% 触发回调且 `:focus-visible` 完整可见；切换主题、尺寸或状态不引起相邻控件垂直位移（置于固定舞台内 `|ΔY| === 0px`）。
