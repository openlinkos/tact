# 空间栅格（Grid）

## 唯一职责

本规范仅规定 4px/8px 空间基线节奏、`@container` 容器查询响应式栅格、页面外壳帧结构、正文可读行宽上限。

边界声明：局部元素内外间距比例见 [spacing.md](./spacing.md)；字阶行高设定见 [typography.md](./typography.md)；视口坐标轴见 [viewport.md](../context/viewport.md)。

## 第一性原理

1. **4px 原子基线 + 8px 宏观节拍**：所有空间几何、控件高度、行高与栅格沟槽都源自 `4px`（`0.25rem = --ol-space-1`）原子网格，主要模块间隙与区块外边距以 `8px`（`0.5rem = --ol-space-2`）为节拍递增；仅允许 `2px`（`--ol-space-0-5`）作为极细微调半步（如分段轨道内边距、前置图标光学裁剪），杜绝奇数像素破坏子像素对齐。
2. **容器查询（`@container`）优先于视口断点**：传统全局 `@media (min-width: ...)` 假设组件始终独占整屏宽度，一旦组件被嵌入侧边栏、分屏抽屉、双栏工作台或弹窗中立即崩溃。现代 OpenLinkOS 栅格把响应式判断下沉到容器自身（`container-type: inline-size`），实现真正的上下文无关复用。
3. **外壳框架稳定，内容区流式伸缩**：工作台与文档页的顶级导航壳层（顶栏、侧栏、导轨）拥有确定几何尺寸，不随正文宽窄漂移；内容区在到达最大可读行宽后居中或左锚定并释放外侧负空间，绝不无限拉满超宽屏幕。
4. **阅读测度受人眼扫视生理上限约束**：人眼水平扫视超过约 `80ch` 后，换行回扫错误率陡增；少于 `45ch` 则频繁换行打断语义连贯。正文、表单列、设置卡片必须受测度上限保护。
5. **离屏渲染自动裁剪**：长页面与大型画廊按区块启用 `content-visibility: auto`，在维持视觉栅格稳定的前提下跳过视口外布局与绘制。

## 量化规范

### 1. `@container` 响应式列轨与断点矩阵

所有独立布局容器（主内容区 `ol-main`、面板槽位 `ol-panel`、卡片容器 `ol-card`）必须声明 `container-type: inline-size`，按**容器自身可用内联宽度**（而非整屏视口宽度）响应列数；下表同时给出与 [viewport.md](../context/viewport.md) 五档视口包络（`Micro < 400px`、`Compact 400–599px`、`Medium 600–839px`、`Expanded 840–1919px`、`Wall >= 1920px`）的常见对应关系：

| 内层容器 `@container inline-size` 档位 | 常见宿主视口包络（见 [viewport.md](../context/viewport.md)） | 网格列数 | 列沟 `gutter` | 容器外边距 `margin` | 典型容器内部布局行为 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `< 400px` | `Micro`（`< 400px` HUD / 扩展弹窗 / 窄抽屉）或嵌入窄分栏 | `1` 列（底层 4 轨） | `12px`（`space-3`） | `12px–16px` | 单列堆叠、标签省略、零横向多栏 |
| `400px – 599px` | `Compact`（`400–599px`，含 `360–399px` 全屏移动视口） | `4` 列（卡片 1–2 列） | `16px`（`space-4`） | `16px`（`space-4`） | 表单单列、KPI 卡 2 列、底部抽屉 |
| `600px – 839px` | `Medium`（`600–839px` 平板 / 半屏）或带侧栏后的主内容区 | `8` 列（卡片 2 列） | `16px–20px` | `24px`（`space-6`） | 双列卡片网格、List + Detail 主辅分栏 |
| `840px – 1399px` | `Expanded`（`840–1919px` 扣除侧栏/导轨后的标准主区） | `12` 列（卡片 3–4 列） | `24px`（`space-6`；紧凑工作台 `16px`） | `32px`（`space-8`） | 标准多列工作台与文档流；内容区受最大宽约束 |
| `>= 1400px` | `Expanded` 宽展无侧栏主区（`1400–1919px`）与 `Wall`（`>= 1920px` 大屏） | `12` 列（大屏监控 KPI 可至 16 列） | `24px`（`space-6`） | `32px–48px` | 文本/表单锁定最大宽居中；数据表与监控看板可切换宽幅模式 |

### 2. 页面外壳框架与内容测度硬性约束

| 区域 / 约束 | 令牌 / 目标数值 | 几何规则 |
| :--- | :--- | :--- |
| 吸顶顶栏高度 | `--ol-size-topbar`: `3rem`（`48px`） | 固定高度；吸顶面板起始 `inset-block-start` 对齐其下方 |
| 桌面展开侧栏宽度 | `--ol-size-sidebar`: `15rem`（`240px`） | 视口 `>= 1200px`（`Expanded` 宽展）默认展开，支持手动折叠至导轨 |
| 折叠图标导轨宽度 | `--ol-size-rail`: `3.5rem`（`56px`） | 严格遵循 `size.tokens.json`：桌面工作台在 `860px–1200px`（`Expanded` 紧展）自动收折为 `56px` 图标导轨；平板 `Medium`（`600–839px`）复用同宽 `56px` 导轨；`< 600px` 收折为抽屉或底部导航 |
| 常规工作台/文档最大内容宽 | `--ol-size-content`: `75rem`（`1200px`） | 超过后居中留白，保护信息扫视密度 |
| 展示画廊 / Bento 宽版最大宽 | `80rem`（`1280px`） | 仅用于 `Narrative` 叙事画廊与多列监控仪表盘 |
| 表单 / 设置单列测度 | `40rem–45rem`（`640px–720px`） | 禁止把单个表单输入框横跨 `1200px` 拉伸成“长条面条” |
| 长文阅读测度（`.ol-text-prose`） | **`60ch – 80ch`**（中文约 `30–40` 汉字/行） | 超出自动折行约束，保护连续阅读舒适度 |
| 控件高度基线（紧凑 / 舒适） | `xs: 24px` / `sm: 28px` / `md: 32px→36px` / `lg: 40px→44px` | 全部落在 4px 栅格上，并与 `[data-density]` 及 `@media (pointer: coarse)` 联动 |

### 3. 声明式容器查询样板（Strict CSP 零 JS）

```css
.ol-grid-stage {
  container-type: inline-size;
  container-name: ol-stage;
}

.ol-card-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ol-space-4);
}

@container ol-stage (min-width: 40rem) {
  .ol-card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container ol-stage (min-width: 60rem) {
  .ol-card-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--ol-space-6);
  }
}
```

> 所有网格轨道必须使用 `minmax(0, 1fr)` 而非裸 `1fr`，防止长代码块、长 URL 或宽表格撑爆列宽导致整页横向溢出。

## OpenLinkOS 令牌映射

### 现有 DTCG / CSS 令牌（`packages/tokens/tokens/size.tokens.json`、`space.tokens.json`、`openlinkos.css`）

- 页面帧尺寸：`--ol-size-topbar`（`3rem`）、`--ol-size-sidebar`（`15rem`）、`--ol-size-rail`（`3.5rem`）、`--ol-size-content`（`75rem`）
- 控件 4px 基线高度：`--ol-size-control-xs`（`1.5rem`）、`sm`（`1.75rem`）、`md`（`2rem` / comfortable `2.25rem`）、`lg`（`2.5rem` / comfortable `2.75rem`）、`--ol-size-target-min`（`1.5rem`）
- 栅格间距基础：`--ol-space-3`（`12px`）、`--ol-space-4`（`16px`）、`--ol-space-6`（`24px`）、`--ol-space-8`（`32px`）、`--ol-space-12`（`48px`）
- 离屏优化类：`.ol-section-auto`（`content-visibility: auto; contain-intrinsic-size: auto 560px`）

### v3 重构新增目标令牌

- `--ol-size-prose`: `68ch`（长文与文档正文默认最大行宽）
- `--ol-size-form`: `42rem`（`672px`，设置页与登录/2FA 表单最大单列宽）
- `--ol-size-gallery`: `80rem`（`1280px`，Bento 展厅最大框架宽）
- `--ol-grid-gutter`: `var(--ol-space-6)`（`[data-density="compact"]` 下自动收紧至 `var(--ol-space-4)`）

## 防范红线（Do / Don't）

- **Do**：为工作台主区、卡片容器、侧栏面板显式声明 `container-type: inline-size`，使用 `@container` 驱动组件列数变换。
- **Do**：在所有 CSS Grid 列定义中使用 `minmax(0, 1fr)`，并对长文与表单区施加 `max-inline-size` 测度上限。
- **Don't**：严禁把卡片内部响应逻辑写死在全局 `@media (min-width: 1024px)` 上（一旦卡片放进窄抽屉或双栏分屏立刻错乱）。
- **Don't**：严禁在 `1440px+` 宽屏上放任纯文本段落或单列表单输入框横向铺满 `100%` 宽度。
- **Don't**：严禁使用脱离 4px 基线的随意列沟或框架尺寸（如 `gap: 13px`、`sidebar: 253px`）。

## 可机检不变量

1. **零横向溢出门禁**：在 `375px`、`768px`、`1280px`、`1440px` 四个视口下，Playwright 断言 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`。
2. **4px 栅格整除校验**：所有 `--ol-size-*`（外壳与控件）及栅格 `gap` / `padding` 计算像素值必须为 `4px` 整数倍（极细微调允许 `2px`）。
3. **正文测度上限校验**：所有 `.ol-text-prose` 段落计算宽度须 `<= 80ch`（或 `<= 760px`）。
4. **容器查询使用覆盖**：新建复合卡片与多列网格布局在 `packages/registry` 中不得使用视口 `@media` 替代组件内 `@container`。

## 一手参考

- MDN — CSS Container Queries (`@container`)：`https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries`
- web.dev — Baseline: Container Queries (Widely Available)：`https://web.dev/baseline`
- HarmonyOS Design — Harmonic 4dp/8dp Baseline Grid：`https://developer.huawei.com/consumer/en/design/`
- Stripe & Material / Apple HIG — Readable Line Length (60–80ch)：`https://developer.apple.com/design/human-interface-guidelines/layout`
- OpenLinkOS 光学设计方法论 v2.1：`../../methodology/optical-design-methodology.zh-CN.md`
