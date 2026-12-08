# 动作触发按钮（Button）

## 唯一职责

在当前页面上下文内触发离散命令、表单提交或模态动作，以克制的 6 级视觉权重阶梯向用户清晰传达操作优先级、可逆性、即时按压物理反馈。

## 语义边界（何时用 / 何时不用）

| 判定场景 | 结论 | 说明与替代原语 |
| :--- | :--- | :--- |
| 提交表单、发起 API 变更、打开对话框/抽屉、执行复制/导出/删除命令 | **应当使用 `Button`** | 原生 `<button type="button|submit|reset">`，具备明确动作语义与反馈态 |
| 跳转到另一页面 URL（需要支持中键打开、右键复制链接、悬停预览地址） | **严禁使用裸 `Button`** | 必须渲染原生 `<a href>`；若视觉上需要按钮外观，使用 `@base-ui/react/button` `render={<a href="..." />}` 或 [`NavTabs`](./nav-tabs.md) |
| 互斥切换 2–5 个视图模式、密度或时间窗 | **严禁使用按钮组硬拼** | 应使用 [`SegmentedControl`](./segmented-control.md) |
| 即时开启/关闭系统设置项并立即生效 | **严禁使用普通 `Button`** | 应使用 `Switch`（`role="switch"`）；仅在工具条内低频状态切换（如粗体/斜体、静音）时使用带 `aria-pressed` 的 `Toggle` |
| 同一行放置两个以上 `primary` 主按钮 | **严禁反模式** | 每个视口/对话框仅允许 1 个最高视觉权重的主按钮（见 [色彩系统](../visual/color.md)） |

## 依赖原子规范

- 上下文规则：[视口包络](../context/viewport.md)、[输入模态](../context/modality.md)、[用户意图](../context/intent.md)
- 视觉原子：[色彩系统](../visual/color.md)、[表面阶梯](../visual/surface.md)、[材质分层](../visual/material.md)、[层次光影](../visual/elevation.md)、[几何圆角](../visual/shape.md)、[间距韵律](../visual/spacing.md)、[排版系统](../visual/typography.md)、[光学补偿](../visual/optics.md)
- 行为原子：[动效规范](../behavior/motion.md)、[交互状态机](../behavior/states.md)、[焦点管理](../behavior/focus.md)、[热区人因](../behavior/hit-target.md)、[系统反馈](../behavior/feedback.md)、[无障碍语义](../behavior/semantics.md)、[系统偏好响应](../behavior/preferences.md)、[微文案规范](../behavior/copy.md)

## 结构解剖

```text
Button (@base-ui/react/button, 默认 type="button", inline-flex items-center justify-center relative)
├── [Leading Icon] (可选, 14–16px, stroke 1.5–1.75px, 触发左侧光学裁剪 -2px 至 -4px)
├── Button.Label (grid-area: 1/1 或 inline-flex, loading 时切 opacity: 0 保持原宽)
├── [Trailing Icon / Kbd] (可选, 触发右侧光学裁剪 -2px 至 -4px)
└── [Loading Overlay] (loading=true 时于 button 中心绝对叠加 spinner，不挤压文字宽度)
```

## 微观工艺细则

### 一、6 级变体视觉阶梯（根治“亮塑 vs 扁平”风格割裂）

1. **全变体统一哑光工程质感**：彻底移除旧版 `.ol-btn-primary` / `.ol-btn-danger` 上夸张的径向塑料高光（`radial-gradient(110% 85% at 50% -10%, ...)`）与暗色模式大面积外溢蓝光晕（`0 10px 26px -10px ... 58%`），同时消除 `.ol-btn-secondary` 不合理的 `backdrop-filter` 玻璃模糊（内容层按钮严禁玻璃化）。所有 6 种变体共享同一套克制的平面光影语言：
   - **`primary`**：唯一最高优先级主动作。实心 `--ol-color-accent-solid` 底色 + `--ol-color-accent-on-solid` 文本（WCAG AA `>= 4.5:1`）+ 极细顶部 `inset 0 1px 0 rgba(255,255,255,0.18)` 内高光 + 同色系收口 `1px` 边框 + 极轻染色接触影。**每屏/每弹窗严格上限 1 枚**。
   - **`secondary`**：标准并列次动作（如取消、导出、筛选）。不透明中性实底（浅色纯白 `#ffffff` 或极浅灰 `--ol-color-surface` + 轻接触影 + `--ol-color-border-strong` 细边；暗色高一阶哑光灰 `--ol-color-surface-elevated` + 顶部 `1px` 微亮边 `rgba(255,255,255,0.08)`），与 `outline` 形成肉眼清晰可辨的“实面 vs 透底”层级差。
   - **`soft`**：温和色调次级动作（如卡片内次级操作、筛选确认）。低饱和半透明主色底（浅色 `10%` / 暗色 `16%`）+ 高对比 `--ol-color-accent-text-strong` 文字 + 极淡同色边框，严禁发光。
   - **`outline`**：低重量描边动作。**严格透明底色**（`background: transparent`）+ 清晰 `1px` 半透明边框 `--ol-color-border-strong` + `--ol-color-fg` 文字；悬停态显露 `--ol-color-fill-subtle`。用于视觉降噪的辅助动作，与实底 `secondary` 明显区分。
   - **`ghost`**：最低视觉权重工具动作（表格行内操作、顶栏辅助图标、关闭按钮）。静息态零边框、零底色、`--ol-color-fg-muted` 文本；悬停态浮现 `--ol-color-fill-subtle` 圆角底与 `--ol-color-fg` 文本。
   - **`danger`**：不可逆破坏性确认动作（删除集群、吊销令牌、清空密钥）。实心 `--ol-color-danger-solid` + `--ol-color-danger-on-solid`（`>= 4.5:1`）+ 极细顶部 `1px` 内高光，严禁夸张红光雾；在低层级列表触发入口优先用 `ghost` / `outline` 配 `--ol-color-danger-text`，仅在最终确认弹窗内使用实心 `danger`。
2. **视觉重量外锚单调排序**：一排多按钮组合时必须按视觉重量单调排列，最重的 `primary` / `danger` 按钮锚定在阅读与操作流终点外侧（对话框底部右侧 `Cancel (secondary) → Delete (danger)`；表单左对齐时主操作锚定在起点左侧），严禁把最重的实心按钮夹在两个幽灵按钮中间。

### 二、比例、光学对齐与排版细节

3. **2:1 黄金长宽呼吸比**：常规文本按钮维持 **`padding-inline ≈ 2 × padding-block`**（参考：`xs` 高 `24px` 配 `px-2.5 (10px)`；`sm` 高 `28px` 配 `px-3 (12px)`；`md` 高 `32px` 配 `px-4 (16px)`；`lg` 高 `40px` 配 `px-5 (20px)`），确保在 9px 模糊法测试下仍可一眼辨识为可点击按钮而非孤立文字块。
4. **图标侧光学裁剪（Optical Padding Trim）**：图标自带 SVG `viewBox` 内部留白，与文本同排时若左右对称填充会显得图标侧视觉偏宽。保留并强化 `getOpticalTrimClasses` 机制：当按钮首节点为图标时，起始侧 `padding-inline-start` 自动向内裁剪 **`2px–4px`**（`xs/sm` 裁 `2px`，`md/lg` 裁 `4px`）；尾节点为图标时末端侧同理裁剪 `2px–4px`。全部使用 CSS 逻辑属性 `padding-inline-start` / `padding-inline-end` 以兼容 RTL。
5. **图标对比度与线宽配比**：`14px` 按钮字号配 `16px` 图标（`sm`/`xs` 配 `14px` 图标），线宽 `1.5px`；次级或幽灵按钮中图标相对文字适度降权（如 `--ol-color-fg-muted`），避免模糊态下变成一排抢眼墨点。
6. **播放三角与非对称图标质心补偿**：纯图标按钮承载三角形播放图标时应用 `.ol-optical-play`（`translateX(0.08em)`，约宽度 `8.3%`）对齐几何质心而非外接矩形中心（见 [光学补偿](../visual/optics.md)）。
7. **大写字高垂直居中**：通过 `leading-none` 并在支持的浏览器渐进增强 `text-box: trim-both cap alphabetic`，彻底消除英文标签或全大写按钮文字目视偏下 `1px` 的通病；中文环境 `:lang(zh)` 维持 `letter-spacing: 0`，字重锁定 `500`（防止高笔画汉字加粗 `700` 糊成墨团）。
8. **图标专用尺寸与无障碍命名**：`icon-sm` (`28px`)、`icon` (`32px`)、`icon-lg` (`40px`) 强制正方 1:1 比例；无可见文字时**强制要求 `aria-label`**（开发态缺失即告警），并搭配暖机 `Tooltip`。

### 三、加载态零宽度抖动与状态保护

9. **加载态绝对零宽度抖动（Zero-Width-Shift Loading）**：
   - **严禁**像当前 `button.tsx` L151–L164 那样在 `loading={true}` 时直接把 `<svg className="ol-spin">` 插入 `{children}` 左侧把按钮猛然撑宽 `18px–22px`、挤跑右侧相邻按钮！
   - **标准结构**：按钮内容层包裹在 `<span className="ol-btn-content">` 中；当 `loading={true}` 时，`.ol-btn-content` 切换为 `opacity: 0; visibility: hidden;`（**继续保留原有排版占位宽度**），居中叠加 `position: absolute; inset: 0; display: grid; place-items: center;` 的 Spinner 图标（`aria-hidden="true"`）。若调用方显式传入 `loadingText` 才允许切换显示文本并同步读屏提示。
10. **加载态焦点保持与防重入**：`loading={true}` 时设置 `aria-busy="true"` 与 `aria-disabled="true"`（并拦截 `onClick` / `Enter` / `Space`），优先保留键盘焦点不突然丢回 `<body>`（避免提交按钮进入加载态瞬间焦点逃逸）。
11. **就地微反馈优先（如复制按钮）**：高频轻量命令（复制命令、拷贝密钥）优先在按钮内部原地将图标 `Copy → Check` 切换 `1.5s`（使用 `aria-live="polite"` 隐藏文本播报“已复制”），避免每次复制都弹出打断视线的远端 Toast。

### 四、物理按压微动效、焦点与热区人因

12. **克制按压缩放**：`:active:not(:disabled)` 施加 **`transform: scale(0.97)`**，过渡时长 **`160ms ease-out`**（严禁使用过冲弹簧 `ease-spring` 或过度下沉的 `translateY` 漂移）；`@media (prefers-reduced-motion: reduce)` 下关闭 `scale` 缩放，仅保留底色瞬切。
13. **悬停隔离与零延迟响应**：所有 `:hover` 样式包裹于 `@media (hover: hover)` 内，防止触控端点击后残留粘滞悬停底色；过渡仅限 `transform, background-color, border-color, color, box-shadow`，时长严格 **`<= 160ms`**。
14. **焦点环规范**：`:focus-visible` 呈现 `2px solid var(--ol-color-focus-ring)`、`outline-offset: 2px`（WCAG 2.2 对比度 `>= 3:1`）；鼠标点击不触发外圈焦点环。
15. **热区与触控 44px 兜底**：
    - 桌面最小尺寸 `xs` 为 `24px`（严格守住 WCAG 2.5.8 `--ol-size-target-min: 1.5rem` 底线）。
    - 在 `@media (pointer: coarse)` 触控设备下，`xs` / `sm` / `md` / `icon*` 按钮必须通过 `min-block-size: 44px; min-inline-size: 44px` 或透明定位伪元素 `::after { content: ""; position: absolute; inset: min(0px, calc((100% - 44px) / 2)); }` 扩展不可见点击热区至 **`>= 44×44px`**（不破坏紧凑视觉外观的同时保证手指零误触）。
16. **Strict CSP 与强制色回退**：零 JSX `style={{}}`、零 `<style>`；在 `@media (forced-colors: active)` 下移除内高光与阴影，`primary`/`danger` 采用 `ButtonFace` / `Highlight` 显式系统边框，禁用态明确使用 `GrayText` 保持 `opacity: 1` 可读性。

## 状态矩阵

| 状态 | `primary` | `secondary` | `soft` | `outline` | `ghost` | `danger` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Rest` | `--ol-color-accent-solid` + `1px` 顶微光 | 实底 `--ol-color-surface` (光) / `elevated` (暗) + 细边 | 淡主色底 + `--ol-color-accent-text-strong` | 透明底 + `--ol-color-border-strong` | 透明无边 + `--ol-color-fg-muted` | `--ol-color-danger-solid` + `1px` 顶微光 |
| `Hover` (`hover: hover`) | `--ol-color-accent-solid-hover` | 表面微抬 + 边框加深 | `--ol-color-accent-bg-hover` | `--ol-color-fill-subtle` | `--ol-color-fill-subtle` + `--ol-color-fg` | `--ol-color-danger-solid-hover` |
| `Active` (按压) | `scale(0.97)` + 底色微沉 | `scale(0.97)` + `--ol-color-fill` | `scale(0.97)` + `--ol-color-accent-bg-active` | `scale(0.97)` + `--ol-color-fill` | `scale(0.97)` + `--ol-color-fill` | `scale(0.97)` + 底色微沉 |
| `Focus-Visible` | `2px` `--ol-color-focus-ring` (`offset 2px`) | 同左 | 同左 | 同左 | 同左 | 同左 |
| `Loading` | 原宽锁定 + 居中 Spinner + `aria-busy` | 同左 | 同左 | 同左 | 同左 | 同左 |
| `Disabled` | `opacity: 0.45` + `pointer-events: none` | 同左 | 同左 | 同左 | 同左 | 同左 |

## 现有实现审计

审计 `packages/registry/src/components/ui/button.tsx`（L1–L167）与 `openlinkos.css`（L256–L358、L919–L952）：

1. **塑料发光与扁平风割裂**：`openlinkos.css` L256–L337 为 `.ol-btn-primary` 与 `.ol-btn-danger` 叠加了径向高光梯度 + `inset 0 1px 0 rgb(255 255 255 / 0.4)` + `0 10px 26px -10px ... 58%` 暗色大面积蓝光雾，而 `outline` / `ghost` 完全扁平，混排时风格割裂；同时 L343–L344 对 `.ol-btn-secondary` 错误施加了 `backdrop-filter: blur(...)` 玻璃滤镜，违反内容层禁用玻璃原则。**修复**：收掉径向塑料高光、外溢蓝光雾及 `secondary` 玻璃模糊，统一克制实面与 `1px` 顶内边线。
2. **加载态严重撑宽布局抖动**：`button.tsx` L151–L164 在 `loading=true` 时直接在 `{children}` 左侧追加 `<svg>` 图标，导致按钮瞬间变宽并推挤右侧按钮；且同时将 `disabled={disabled || loading}` 设死导致键盘焦点丢失。**修复**：改用内容层 `opacity: 0` 占位 + 居中叠加 Spinner，且用 `aria-disabled="true"` 保留焦点。
3. **硬编码色值未回 Token 层**：`openlinkos.css` L342–L354 硬编码 `rgb(255 255 255 / 0.94)`、`rgb(15 23 42 / 0.06)`、`#ffffff`，且在暗色模式下通过 L932、L1082 重复手写两遍覆盖块。**修复**：全部收回 DTCG 控制面语义 Token。
4. **光学裁剪与缩放系数未对齐**：`button.tsx` L44–L56 使用物理方向 `pl-*` / `pr-*`（不支持 RTL 逻辑镜像），`SIZE_CLASSES` 的 `md` 为 `px-3.5`（`14px`）略小于 2:1 呼吸比 `16px`，`active:scale-[0.985]` 微弱且 `ease-spring` 带过冲。**修复**：改用逻辑类 `ps-*` / `pe-*`、`md` 升至 `px-4`、按压统一 `active:scale-[0.97]` + `160ms ease-out`。
5. **触控热区未补 44px**：`xs` (`24px`)、`sm` (`28px`)、`icon-sm` (`28px`) 在 `@media (pointer: coarse)` 下无自动热区扩展。**修复**：补齐触控端 44px 伪元素或最小尺寸兜底。

## 自动化验收条件

1. **加载态零宽度抖动断言（Playwright）**：切换 `loading` 从 `false → true → false`，断言按钮自身 `boundingBox.width` 与相邻右侧按钮的 `boundingBox.x` 变化严格为 `0px`（误差 `< 0.1px`）。
2. **材质与色阶合规断言**：断言内容层 6 种 `Button` 变体的计算 `backdrop-filter === "none"`；所有变体前景/背景对比度经自动检验 `>= 4.5:1`（`primary`、`secondary`、`soft`、`outline`、`ghost`、`danger` 全 6 种 Accent × Light/Dark）。
3. **焦点保持与无障碍断言**：点击触发 `loading=true` 后断言 `document.activeElement` 仍停留在按钮上且 `aria-busy="true"`；纯图标按钮缺失 `aria-label` 时 `axe-core` 报错并拦截。
4. **触控热区断言**：在桌面端所有按钮尺寸 `>= 24×24px`；在 `pointer: coarse` 移动端视口下，所有按钮可点击热区（含扩展伪元素或外框）`>= 44×44px`。
5. **RTL 光学裁剪断言**：在 `dir="rtl"` 下带前导图标的按钮，断言 `padding-inline-start < padding-inline-end`（即物理右侧裁剪）。
6. **Strict CSP 断言**：`STRICT_CSP` 下零违例、零 `<style>`、零 JSX `style={{}}`。
