# 光学补偿（Optics）

## 唯一职责

本规范仅规定打破严格数学对称以贴合人眼视觉感知的光学补偿法则、图形质心微调、边缘视错觉校正。

边界声明：投影染色公式见 [elevation.md](./elevation.md)；宏观留白分组见 [spacing.md](./spacing.md)；字阶排布见 [typography.md](./typography.md)。

## 第一性原理

1. **数学居中 ≠ 视觉居中**：CSS 盒模型只认识轴对齐外接矩形（Bounding Box），而人眼根据**像素墨水质量分布（视觉质心）**、**封闭面积（Overshoot）**以及**局部对比度边缘**判断对齐与轻重。只满足代码几何对称的界面往往在肉眼看来歪斜、死板或失重。
2. **质量守恒胜过像素等宽**：面积相同的圆形、三角形与正方形放进同一个 `20×20px` 盒子里，正方形占据 `100%` 面积，圆形只占 `78.5%`，等边三角形只占约 `43%`。顶级图标与按钮必须在视觉质量上求等，而非在矩形边框上求等。
3. **墨水密度决定视觉重量**：实心图标的单位面积像素覆盖率远高于镂空字形；高对比度实底块的边界吸引力远高于浅淡微底色块。必须按视觉重量而非 DOM 尺寸排列操作顺序、调节图标色阶并决定边缘对齐基准。
4. **现代原生 CSS 取代魔法负边距**：优先采用渐进增强的 Web 平台原生光学属性（`text-box: trim-both cap alphabetic`、`hanging-punctuation: first`）与声明式令牌工具类，严禁在组件里散落不可解释的 `margin-top: -1.5px` 魔法数字。
5. **微观 6–8px 模糊校验闭环**：一切光学偏移都不是玄学——对单个按钮或图标栏施加 `6–8px` 高斯模糊后，若墨团质心与容器中心重合、一排图标墨团灰度均匀，即证明补偿量恰到好处。

## 量化规范

### 1. 八大高频光学补偿公式

| # | 视觉错觉痛点 | 物理成因 | 量化补偿公式 / 规则 | OpenLinkOS 落地方式 |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **视觉重量外锚单调排序** | 一排混合权重按钮若把最重按钮夹在中间或靠内，视线来回拉扯 | 动作条按视觉重量单调排列，最重的 **Primary CTA 必须锚定操作终点外侧边缘**（LTR 对话框/表单靠右端，Hero 左对齐行动区靠左起首） | 弹窗脚部 `[Ghost/Cancel] [Secondary] [Primary]`；Hero `[Primary] [Secondary]` |
| **2** | **图标在文字旁显脏显重** | 实心或粗线 SVG 墨水密度高于文字，同色值下显得更黑/更亮 | 与正文并排的辅助图标降低一档墨水对比度（正文用 `--ol-color-fg`，图标降为 `--ol-color-fg-muted` 或 `--ol-color-icon-subtle`，仍守住图形 `>= 3.0:1`） | 导航项、表单前缀图标、次级按钮图标默认降权；激活态同步提亮 |
| **3** | **播放三角图标视觉偏左** | 等边三角形重心位于距底边 $1/3$ 处，居中外接矩形时左侧质量远超右侧尖顶 | 沿指向方向偏移宽度的 **`+8.3%`**（实操：`translateX(0.08em)`，或 `20px` 图标右移 `1.5–2px`，或以内接圆圆心对齐） | `.ol-optical-play`（`transform: translateX(0.08em)`；媒体播放图标按 [directionality.md](../behavior/directionality.md) 在 RTL 下不镜像，维持物理右移） |
| **4** | **圆形与方形同排显小** | 等宽高下圆面积为 $\pi r^2$，比方形 $4r^2$ 少 `21.5%` | 圆形放大至方形边长的 **$\sqrt{4/\pi} \approx 112.84\%$**（例如 `20px` 方形对应约 `22–23px` 圆形，或 `24px` 图标画布内方形占 `18px`、圆形占 `20px`）；星形/镂空按凸包面积匹配后吸附像素格 | 图标体系 `24×24` 视觉键线（Keyline）：正方形 `18×18`、正圆 `20×20`（`111.1%` 吸附偶数像素） |
| **5** | **按钮带图标一侧显得过宽** | SVG `viewBox` 内部自带安全留白，叠加对称 `padding-inline` 后图标侧视觉间隙翻倍 | 图标所在侧（前置或后置）内边距裁剪 **`2–4px`**（如无图标 `padding: 8px 16px` → 带前置图标 `padding: 8px 16px 8px 12px`） | `.ol-optical-icon-lead` 与 `button.tsx` 内置 `getOpticalTrimClasses()`（自动识别首尾 `<svg>` 裁剪 `2–4px`） |
| **6** | **按钮/徽章文字垂直居中偏斜** | 字体 em-box 包含不对称的顶部行距与底部降部（Descender）空间，大写字母与数字无降部导致视觉偏上或偏下 | 以 **Cap-Height（大写字高）** 与基线为界居中：渐进增强声明 **`text-box: trim-both cap alphabetic;`**；回退态依赖 4px 对齐行高 + `line-height: 1` 居中，禁用魔法负 `margin` | 应用于单行按钮、徽章、Kbd 键帽、KPI 卡片头（搭配 `@supports (text-box-trim: trim-both)`） |
| **7** | **段首引号造成首行视觉内凹** | 左引号 `“` 或项目符号左侧大片留白削弱了垂直左对齐轴线 | 现代引擎开启 **`hanging-punctuation: first;`**；不支持时在 `@supports not (hanging-punctuation: first)` 下对引言块回退 `text-indent: -0.42em` | 应用于长文引用块（`blockquote`）、大号展示引语 |
| **8** | **浅底 vs 深底提示条/输入框边缘对齐** | 浅淡底色边界对比弱、视觉锚点在内部文字；深色实底或强边框边界重量极强、视觉锚点在外框 | **浅淡无框底色块**让内部文字左沿与上下正文对齐（底色微向外溢）；**深色实底 / 强边框提示条与输入框**让外框左沿与上下正文对齐 | 轻提示底块外溢匹配文字轴线；标准强边框 `Alert` / `Input` / `Card` 严格对齐外框网格轴线 |

### 2. OpenLinkOS 专项光学微校准

1. **窄分段轨道对称内凹补偿**：紧凑分段轨道（`.ol-well-segmented`）若采用大纵深单侧上阴影，会使内部居中滑块看起来向上漂浮。使用对称克制内凹阴影（浅 `inset 0 1px 2px rgb(15 23 42 / 0.06)` / 暗 `inset 0 1px 2.5px rgb(0 0 0 / 0.28)`），确保滑块垂直居中感绝对稳定。
2. **主按钮发丝高光 vs 塑料枕感**：实色按钮仅在顶沿施加 `1px` 极细镜面棱（`--ol-rim-control`），彻底杜绝厚重模糊的多像素内阴影（塑料玩具感）与喧宾夺主的彩色扩散外晕。
3. **按钮微按压与视觉重心不动**：按钮 `:active` 施加轻度中心缩放 `scale(0.97)`（`transform-origin: center`），提供清晰物理按压触感而不移动周围元素排布（详见 [motion.md](../behavior/motion.md)）。
4. **微调图标对齐像素格（Pixel Snapping）**：所有矢量补偿后的图标外框与关键笔画（`1.5px` 线宽）尽量落在整数或半像素对齐格上，避免在 `1x` 屏上发虚。

## OpenLinkOS 令牌映射

### 现有原语与类（`packages/registry/src/styles/openlinkos.css`、`button.tsx`）

- `.ol-optical-play`：`transform: translateX(0.08em)`（播放三角质心偏移）
- `.ol-optical-icon-lead`：`padding-inline-start: calc(var(--ol-space-3-5) - var(--ol-space-0-5))`（前置图标侧 `-2px` 修剪）
- `getOpticalTrimClasses`（`packages/registry/src/components/ui/button.tsx`）：按 `xs / sm / md / lg` 尺寸自动对前置/后置图标按钮执行 `2–4px` 内边距裁剪
- `--ol-color-icon-subtle`：文字旁低权辅助图标专用墨水令牌（保持 `>= 3.0:1` 图形对比度）

### v3 重构新增目标原语

- `.ol-cap-trim`：渐进增强大写字高垂直居中工具类：
  ```css
  @supports (text-box: trim-both cap alphabetic) {
    .ol-cap-trim {
      text-box: trim-both cap alphabetic;
    }
  }
  ```
- `.ol-hanging-quote`：悬挂引号原语（`hanging-punctuation: first` 配合 `@supports not` 降级 `text-indent: -0.42em`）。
- `.ol-optical-play` 在 `[dir="rtl"]` 下**不镜像**（媒体播放图标属于普世物理惯例，见 [directionality.md](../behavior/directionality.md)），始终保持物理右向质心微调 `translateX(0.08em)`。

## 防范红线（Do / Don't）

- **Do**：在 `Button`、`Badge`、`NavItem` 中常规启用图标侧 `2–4px` 内边距裁剪，并对伴随文字的次级图标下调一档对比度。
- **Do**：用微观 `6–8px` 高斯模糊检验每一个新图标或复合按钮的视觉质心与墨团均衡度。
- **Don't**：严禁在全站强依赖 `text-box: trim-both cap alphabetic` 而不写无 `text-box` 时的正常居中回退（2026 年仍属渐进增强特性）。
- **Don't**：严禁把最重的 Primary CTA 夹在两个轻量按钮正中央破坏视觉重量单调排序。
- **Don't**：严禁把等边播放三角形直接放进圆形播放按钮正中不做 `+8.3%` 质心偏移。

## 可机检不变量

1. **按钮光学裁剪覆盖**：带前置或后置 `<svg>` 的 `Button` 组件渲染时，图标侧 `padding-inline` 必须严格小于对称无图标按钮 `2px–4px`。
2. **播放三角补偿校验**：所有带 `.ol-optical-play` 标记的播放图标计算变换矩阵 `tx !== 0`（约 `+0.08em`）。
3. **图标降权对比度校验**：静默状态下位于正文旁的辅助图标须满足对比度 `>= 3.0:1` 且其与背景的对比度低于同组主文本墨水对比度。
4. **弹窗行动区外锚排序校验**：标准 `Dialog` / `AlertDialog` 脚部按钮组中，Primary / Danger 确认按钮在视觉终点外侧（LTR 最右侧）。
5. **零魔法负边距门禁**：代码审查拦截按钮与徽章中硬编码 `margin-top: -1px` / `-2px` 补偿文字偏斜的写法，统一收敛至 `.ol-cap-trim` 与 4px 行高契约。

## 一手参考

- Bjango — Optical Adjustments (Triangle Centroid +8.3%, Circle 112.84% Area Match)：`https://bjango.com/articles/opticaladjustments/`
- Slava Shestopalov — Optical Effects in User Interfaces (Alignment, Light vs Dark Edge Anchor)：`https://slavashestopalov.com/optical-effects-user-interfaces/`
- Gustavo Fior — Optical Alignment (Button Leading Icon Padding Trim)：`https://craft.gustavofior.com/optical-alignment`
- Anthony Hobday — Visual Design Rules (Visual Weight Ordering & Icon Contrast Dampening)：`https://anthonyhobday.com/sideprojects/saferules/`
- Detail — CSS `text-box-trim` (Cap-Height Centering)：`https://detail.design/detail/css-text-box-trim`
- CSS-Tricks — `text-box-trim` Almanac：`https://css-tricks.com/almanac/properties/t/text-box-trim/`
- Chris Coyier — `hanging-punctuation` in CSS：`https://chriscoyier.net/2023/11/27/the-hanging-punctuation-property-in-css/`
