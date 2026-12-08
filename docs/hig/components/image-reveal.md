# 渐进像素显影容器（ImageReveal）

## 唯一职责

基于高分屏 Canvas 2D 多分辨率分块量化管线呈现生成式图像或高分辨率媒体的马赛克到锐利成图渐进显影过程，在零外部 WebGL 引擎依赖下保持固定舞台高度稳定。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| AI 图像生成结果揭晓、设计资产高分辨率图块渐进加载、展厅视觉工艺演示（100% MIT 开源，超越 `libraries.dev` `Image` 且零 Three.js 重依赖） | **应当使用 `ImageReveal`** | 将等待生成或高分图解码的空白焦虑转化为克制、有层次的多尺度马赛克收敛显影体验 |
| 常规小头像（`24–40px`）、商品列表缩略图批量滚动加载 | **严禁泛滥使用** | 常规小图应使用轻量 `Avatar` / `Skeleton` 占位，严禁为列表中几十张缩略图同时启动 Canvas 显影循环 |
| 文本、表格行或纯结构骨架加载 | **严禁使用 `ImageReveal`** | 应使用 `Skeleton` 或 `StreamShimmer` |
| 需要逐像素编辑的画板或可缩放地图 | **严禁滥用** | `ImageReveal` 专职只读渐进显影展示 |

## 依赖原子规范

- 上下文规则：[交互范式](../context/paradigm.md)、[用户意图](../context/intent.md)、[视口包络](../context/viewport.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[几何圆角](../visual/shape.md)
- 行为原子：[动效规范](../behavior/motion.md)、[空间高度稳定](../behavior/stability.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)
- 衍生场景范例：[展厅画廊合成示例](../compositions/showcase-gallery.md)

## 结构解剖

```text
ImageReveal.Root (relative overflow-clip rounded-container, 锁定固定尺寸/宽高比防 CLS)
├── Offscreen Source Buffer (承载已加载 <img> src 或内置确定性建筑光学程序化艺术底图)
├── Canvas Progressive Lattice (aria-hidden="true", HiDPI devicePixelRatio 渲染多分辨率像素格网)
│   ├── Generating Phase (低分辨率闪烁呼吸晶格 + 微弱扫描波，传达潜空间去噪生成态)
│   ├── Revealing Phase (像素块尺寸按对数阶梯 28px → 16px → 8px → 4px → 1px 有机分片收束至锐利原图)
│   └── Revealed Phase (绘制 1:1 清晰最终像素或无缝切换至原生锐利图像并立即彻底停帧休眠)
├── Accessible Image Semantics (role="img" + aria-label={alt} 或语义 <img> alt 描述，配合状态播报)
└── [Optional Replay Control] (交互演示场景右上/右下角紧凑次级重播按钮，严禁遮挡主体焦点)
```

## 微观工艺细则

### 一、多分辨率分块量化显影管线（Zero-WebGL Canvas 2D）

1. **三态确定性生命周期（`state?: 'generating' | 'revealing' | 'revealed'`）**：
   - **`generating`（生成去噪中）**：以粗粒度像素格（块边长约 `18px–24px`）呈现柔和潜空间色块呼吸与极克制微光脉动，颜色采样自目标底图或当前主题 OKLCH 宝石调色板，零刺眼雪花噪点。
   - **`revealing`（有机收敛显影）**：采用非均匀有机波前（例如从中心或对角柔波向外扩散，配合每个图块的确定性哈希相位偏移），在 **`900ms–1400ms`（`ease-out` 阻尼节奏）** 内将像素量化粒度连续细化（`24px → 12px → 6px → 2px → 1px`），最终落定到 100% 锐利成图。
   - **`revealed`（成图定格）**：渲染全分辨率锐利图像并**立即终止一切 `requestAnimationFrame`**（0% 持续 GPU/CPU 占用）。
2. **自定义图像源与零外部依赖程序化艺术底图**：
   - 支持传入标准图像地址 `src` 与描述 `alt`（自动处理跨域安全降级与加载失败优雅回退）；
   - 当未提供外部 `src`（如离线展厅、Strict CSP 禁外链图片环境或初始演示态）时，内置**纯 Canvas 2D 程序化建筑光学渐变艺术图（Procedural Architectural Gradient Artwork）**——读取当前主题 `--ol-color-jewel-*` 与表面令牌生成精致光影层次，确保在无外网环境依然呈现高格调成图效果。
3. **重播机制（Replay）**：
   - 支持通过受控 `state` 切换或暴露的 `replayKey` / 内置可选紧凑重播触发器随时重演 `generating → revealing → revealed` 过程；重播切换期间容器宽高严格保持 **`0px` 变化**。

### 二、空间高度稳定与双极性外框

4. **刚性舞台尺寸锁（联动 [stability.md](../behavior/stability.md)）**：
   - 无论处于 `generating`、图片加载中、`revealing` 还是 `revealed`，外层容器必须通过固定高度预设或显式 `aspect-ratio` 类锁死几何边界，彻底杜绝图像到达瞬间引发页面垂直弹跳（`CLS === 0`，`|ΔY| === 0px`）。
5. **同心圆角裁切与浅色和谐**：
   - 容器自身带 `overflow: clip`，嵌于 `OpticalChamber`（暗色暗房 `#070708` 或浅色霜珠 `#eef1f6`）内部时遵循 `R_inner = max(0, R_outer - pad)` 同心圆角减法（[shape.md](../visual/shape.md)），并配极细 `1px` 内框边防止浅色图像边缘与浅色画布融糊。

### 三、Strict CSP、性能休眠与无障碍降级

6. **100% Strict CSP 零内联样式**：
   - 零 JSX `style={{}}`、零 `<style>`、零 `setAttribute('style')`；严禁将 `src` 拼入内联 CSS `background-image: url(...)`；全部像素重采样在内存 Canvas 2D 中完成，安全通过 `style-src 'self'`。
7. **离屏自动休眠**：
   - `IntersectionObserver` 离屏挂起 + `document.visibilityState === 'hidden'` 后台暂停；进入 `revealed` 终态后自动注销帧循环。
8. **完整替代文本与状态播报**：
   - 必须提供有意义的 `alt`（映射至容器 `role="img" aria-label` 或隐藏语义描述）；当从 `generating` 过渡至 `revealed` 时，通过低打扰 `aria-live="polite"` 通知屏幕阅读器图像已生成就绪。
9. **`prefers-reduced-motion: reduce` 零闪烁清晰降级**：
   - 严禁播放马赛克高频块状闪烁与逐格翻动；`generating` 态展示一张平稳静止的柔和低对比占位图，`revealing` / `revealed` 态以单步轻柔不透明度过渡（`<= 160ms`）直接呈现 100% 锐利最终图像，零马赛克眩晕风险。
10. **`forced-colors: active` 降级**：
    - 为图像外框保留清晰 `1px solid CanvasText` 边界，确保图像区域边界明确可辨。

## 状态矩阵

| `state` | 视觉管线 | 帧循环策略 | 容器高度变化 | `prefers-reduced-motion` 回退 |
| :--- | :--- | :--- | :---: | :--- |
| `generating` | 粗晶格柔和呼吸潜空间色块 | 视口可见时低频渲染 | `0px` | 静止柔和占位帧（0 `rAF`） |
| `revealing` | 对数阶梯像素块有机收敛至 `1px` | 收敛至 `100%` 自动停帧 | `0px` | 直接切换清晰终图（无马赛克闪烁） |
| `revealed` | 1:1 全分辨率锐利图像 | **彻底休眠（0 `rAF`）** | `0px` | 1:1 锐利终图 |

## 自动化验收条件

1. **真实像素显影与状态区分断言（Playwright）**：分别渲染 `state="generating"` 与 `state="revealed"`，断言 `<canvas>` 采样 `nonZeroPixels > 0`，且两态像素哈希/方差存在可验证差异（`revealed` 具备高频锐利细节）。
2. **终态休眠与减弱动效断言**：进入 `state="revealed"` 或启用 `prefers-reduced-motion: reduce` 后，断言 `rAF` 持续帧计数增量 `=== 0`。
3. **空间高度绝对稳定断言**：依次切换 `generating → revealing → revealed` 并触发重播，断言容器 `boundingBox.height` 及下方锚点 `y` 坐标变化严格为 **`0px`**。
4. **Strict CSP 与无障碍断言**：`STRICT_CSP`（`style-src 'self'`）下 `securitypolicyviolation === 0`、零 `<style>`、零 JSX `style={{}}`；验证存在有效 `role="img"` / `aria-label`（或 `<img>` `alt`），`axe-core` 零违例。
