# 流体元球融合指示器（LiquidGooey）

## 唯一职责

在严格隔离的光学展柜或受限连接态容器内，基于 SVG `feGaussianBlur` 叠加 `feColorMatrix` Alpha 阈值锐化渲染真实物理流体元球融合动效，表达智能体连接、聚合、液态分合形态。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| AI 会话建立连接、多节点融合聚合、交互画廊物理流体展品（100% MIT 开源，超越 `libraries.dev` `Liquid dots`） | **应当使用 `LiquidGooey`** | 提供真实表面张力液滴拉丝与融合反馈，在暗室或霜珠展柜内呈现高辨识度流体质感 |
| 常规业务表格加载、表单异步提交、接口等待 | **严禁使用 `LiquidGooey`** | 应使用 [`Button`](./button.md) 内嵌零宽抖 Spinner、`Skeleton` 或 `Progress` |
| 表达智能体 9 阶段认知推理状态（思考、检索、审批等） | **严禁替代 `ThinkingOrb`** | 应使用具完整 9 态语义映射的 [`ThinkingOrb`](./thinking-orb.md) |
| 对整页或超过 `320×320px` 的大面积内容面板全局施加 SVG 模糊滤镜 | **严禁全屏铺设（Hard Anti-Pattern）** | 大面积 SVG `feGaussianBlur` 会显著放大 Chromium Metal 离屏光栅化开销，必须严格锁在局部小尺寸舞台内 |

## 依赖原子规范

- 上下文规则：[交互范式](../context/paradigm.md)、[宿主模式](../context/hosting.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[几何圆角](../visual/shape.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)
- 衍生场景范例：[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
LiquidGooey.Root (relative inline-flex items-center justify-center, overflow: clip; contain: paint layout style)
└── SVG Stage (viewBox="0 0 W H", aria-hidden="true", role="presentation")
    ├── <defs>
    │   ├── <filter id="ol-gooey-<useId>">
    │   │   ├── <feGaussianBlur in="SourceGraphic" stdDeviation="7..10" result="blur" />
    │   │   ├── <feColorMatrix in="blur" mode="matrix"
    │   │   │     values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
    │   │   └── <feComposite in="SourceGraphic" in2="goo" operator="atop" /> (保留高光锐利细节)
    │   └── <radialGradient id="ol-gooey-grad-<useId>"> (消费 --ol-color-jewel-* 令牌，零硬编码色值)
    └── <g filter="url(#ol-gooey-<useId>)"> (Strict CSP 合规：使用原生 SVG filter 属性而非 CSS inline style)
        ├── Core Droplet(s) (轨道/停靠/分裂流体主液滴，rAF 更新 SVG cx/cy 几何属性，零 style={{}})
        └── [Interactive Pointer Droplet] (interactive={true} 时带阻尼弹簧追踪指针，离开时回融主液滴)
```

## 微观工艺细则

### 一、元球流体物理管线（SVG Metaball Mathematics）

1. **高对比度 Alpha 阈值矩阵**：
   - 先由 `<feGaussianBlur stdDeviation="8" />` 将相近圆形液滴的边缘 Alpha 场平滑叠加；当两滴液珠中心距 $d < 1.85(r_1 + r_2)$ 时，重叠区 Alpha 产生凸起桥接。
   - 再经 `<feColorMatrix mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />` 对 Alpha 通道做陡峭线性拉伸 $\alpha' = \text{clamp}(22\alpha - 9,\; 0,\; 1)$，把柔和模糊场锐化成光滑连续的液态等势面（Isosurface），产生真实的液桥拉丝与表面张力融合效应。
   - 严禁仅放模糊不配阈值矩阵，导致画面发雾浑浊。
2. **三大确定性流体预设（`preset`）与三档黏滞强度（`intensity`）**：
   - **`LiquidGooeyFilter` / `LiquidGooeyCluster` / `LiquidGooey`**：拆分导出可复用滤镜定义（`intensity?: 'subtle' | 'normal' | 'viscous'`，分别对应 `stdDeviation = 7 / 10 / 13` 与对应 Alpha 锐化矩阵）、自定义液滴簇容器及开箱即用预设演示组件。
   - **`orbit`（默认）**：多枚液滴围绕中心核做非对称相位公转，周期性掠过核体拉出液丝再回落融合。
   - **`dock`**：液滴沿水平轴依次从主胶囊中析出、短暂停靠后再次回吸融合，契合连接握手与多节点聚合语义。
   - **`split`**：对称双核反复拉伸形成细颈（Pinch-off）分裂为子滴，再由表面张力拉回单体。
3. **指针磁吸交互液滴（`interactive?: boolean`）**：
   - 仅在 `@media (hover: hover)` 桌面精确指针下激活：指针进入舞台后，一枚子液滴经临界阻尼弹簧平滑追随指针，从主核体拉出液态丝桥；超出断裂阈值后干净断丝成独立小液珠；指针离开舞台时自动回弹融入主核。
4. **双极性光学适配**：
   - **暗色模式 / 浅色石墨舞台（`#14171f`）**：使用 6 宝石色槽 `--ol-color-jewel-<accent>-bright` 与 `--ol-color-jewel-<accent>-solid` 构筑清透内光液滴，辅以极轻高光点增加液态体积感。
   - **浅色霜珠展柜（`#eef1f6`）**：提高 `--ol-color-jewel-<accent>-solid` 与 `--ol-color-jewel-<accent>-deep` 墨水比重，防止高明度液滴在浅底发白丢轮廓。

### 二、Strict CSP 与性能安全红线

5. **100% Strict CSP 零内联样式**：
   - SVG `<filter>` 通过原生 XML 属性 `<g filter="url(#...)">` 绑定（而非 CSS `style={{ filter: ... }}`），液滴位置通过原生 SVG 几何属性 `cx` / `cy` / `r` 更新，**零 JSX `style={{}}`、零 `<style>`、零 `setAttribute('style')`**，100% 通过 `style-src 'self'` 校验。
   - 所有 `<filter>` 与 `<radialGradient>` ID 必须由 React `useId()` 隔离，杜绝同页多实例碰撞。
6. **Chromium Metal 离屏功耗护栏**：
   - SVG 舞台必须锁定紧凑边界尺寸（如 `<= 280×220px`）并声明 `contain: paint layout style`，防止过滤光栅区扩散至整屏。
   - 挂载 `IntersectionObserver`（离屏即停 `rAF`）与 `document.visibilityState === 'hidden'` 后台自动休眠；支持 `paused?: boolean` 手动冻结。
7. **空间高度稳定**：
   - 组件自身拥有固定宽高比与确定尺寸档位，置于锁定高度的 `OpticalChamber`（[stability.md](../behavior/stability.md) Tier A）内切换 `preset` / `speed` / `accent` 时高度变化严格为 **`0px`**。

### 三、无障碍与系统偏好降级

8. **语义配对与隐藏装饰**：
   - 流体 SVG 节点自身标为 `aria-hidden="true"`；当作为加载或连接状态指示器使用时，外层宿主必须提供 `role="status"` + `aria-live="polite"` 可读文案（或由上层容器提供）。
9. **`prefers-reduced-motion: reduce` 静态平衡态**：
   - 彻底停止 `requestAnimationFrame` 循环，直接将液滴定格在最具辨识度的**静态液桥半融合平衡构图**，保留液态美学识别度且零持续位移闪烁。
10. **`forced-colors: active` 降级**：
    - 取消半透渐变与复杂滤镜依赖，采用 `Highlight` 实心圆与 `CanvasText` 轮廓确保高对比可见。

## 状态矩阵

| 状态 / 配置 | 渲染机制 | GPU / CPU 开销 | 指针交互 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :--- | :--- | :--- |
| `active` (`orbit` / `dock` / `split`) | SVG `feGaussianBlur` + `feColorMatrix` + `rAF` 更新 `cx/cy` | 严格限于紧凑局部光栅盒 | `interactive` 时拉出磁吸液滴 | 静态半融合液桥定格，零 `rAF` |
| `paused` / 离屏 / 后台标签 | 挂起 `rAF`，保留末帧 SVG 几何 | **0 持续计算** | 暂停追踪 | 静态定格 |
| `forced-colors: active` | 高对比 `Highlight` 几何轮廓 | 极低 | 无复杂滤镜 | 静态高对比圆组 |

## 自动化验收条件

1. **真实流体渲染断言（Playwright）**：渲染 `LiquidGooey` 并校验 `<filter>` 内存在 `<feGaussianBlur>` 与 `<feColorMatrix>`，且 `<g>` 正确引用 `useId()` 生成的唯一 `url(#...)`；切换 `preset`（`orbit` / `dock` / `split`）可见有效非空白像素变化。
2. **Strict CSP 与多实例隔离断言**：同页渲染 2 枚 `LiquidGooey`，断言 `<filter>` ID 互不冲突；`STRICT_CSP`（`style-src 'self'`）下 `securitypolicyviolation === 0`、零 `<style>`、零 JSX `style={{}}`、零 `[style]` 属性。
3. **离屏休眠与减弱动效断言**：在 `prefers-reduced-motion: reduce` 或元素滚出视口时，断言 `rAF` 循环完全休眠（帧回调增量 `=== 0`）。
4. **空间高度零跳动断言**：连续切换 `preset`、`speed`、`accent`、`interactive`，断言容器及下方锚点 `|ΔY| === 0px`。
