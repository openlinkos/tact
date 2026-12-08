# 延迟反馈（Feedback）

## 唯一职责

本规范仅定义系统响应耗时阈值对应的反馈形态升级阶梯、数据持久化保存确认模式、异步错误恢复提示策略，涵盖 Nielsen 响应时间三阈值、七级反馈升级阶梯、乐观更新回滚、自动保存状态机。

本规范不负责微观文案措辞模板（见 [copy.md](./copy.md)）、辅助技术实时播报角色规范（见 [semantics.md](./semantics.md)）、控件自身 `Loading`/`Invalid` 状态样式（见 [states.md](./states.md)）、AI 代理多阶段执行态表达（见 [paradigm.md](../context/paradigm.md)）。

---

## 第一性原理

1. **反馈必须严格按人眼延迟阈值分级升级（Nielsen 0.1s / 1s / 10s）**：人类对系统延迟存在三条硬生理门槛——`0.1s` 内感知为直接物理操纵，`1.0s` 内思维流不中断，`10s` 以上注意力流失。低于阈值的操作强行弹 Spinner 或 Toast 是视觉噪音；高于阈值却沉默无声则让用户怀疑系统死机。
2. **就近反馈永远优先于远端弹窗（Spatial Locality）**：用户视线此刻正停留在刚点击的按钮或刚修改的表单行上。能在原地直接完成的确认（如复制按钮图标变为对勾、行内出现“已保存”），绝不应把用户的眼睛拽去屏幕角落看一条稍纵即逝的 Toast。
3. **防闪烁延迟门控（Spinner Delay Gate）**：为 `150ms` 内就能结束的请求立即渲染加载动画，只会制造刺眼的帧闪烁并让体感更慢。过渡加载态必须设置延迟门限（`>= 200ms–300ms` 才显现），一旦显现则至少停留 `300ms` 防闪灭。
4. **乐观更新必须自带可逆退路（Optimistic with Rollback）**：对于成功率极高（`> 99%`）且副作用可逆的低风险操作（点赞、星标、切换开关、筛选归档），先零延迟切换 UI 再异步落库；失败时自动回滚至原态并给出清晰行内/Toast 失败原因与重试入口。
5. **高破坏性操作严禁静默或事后 Toast 补救**：不可逆或波及多人的危险操作必须前置阻断确认（`AlertDialog`），不可用“已删除 [撤销]”式的易失 Toast 替代高危拦截。

---

## 量化规范

### 1. Jakob Nielsen 响应时间阈值映射表

| 响应时长区间 | 心理阈值 | 用户体感 | 强制反馈策略 |
| :--- | :--- | :--- | :--- |
| **`<= 100ms`（0.1s）** | **瞬时阈值（Instant）** | 直接操纵物体，无等待感 | **仅原地状态变化**（如 Switch 滑动、Tab 切换、Checkbox 勾选、按钮原地变对勾），**严禁显示 Spinner、Skeleton 或 Toast** |
| **`100ms – 1,000ms`（0.1s–1.0s）** | **心流阈值（Flow）** | 察觉系统在工作，但思维流未断 | 延迟 **`200ms–300ms`** 后显现轻量局部指示（按钮原地锁定宽度 Spinner 或微弱状态标签）；高成功操作直接走 **乐观更新（Optimistic UI）** |
| **`1,000ms – 10,000ms`（1s–10s）** | **等待区间（Wait）** | 丧失直接操纵感，需要明确存活信号 | 首屏/区块加载渲染 **结构对齐的 `Skeleton` 骨架屏**（零布局跳变）；后台操作显示不确定或确定进度指示（`Progress`），并保持页面其余部分可交互 |
| **`> 10,000ms`（10s+）** | **注意力阈值（Attention）** | 注意力即将流失，准备切换任务 | 必须提供 **百分比确定进度条（Determinate Progress）** + 当前阶段文案 + **可取消（Cancel）或转入后台（Run in Background）** 能力，完成后再给非阻塞完成通知 |

### 2. 七级反馈升级阶梯（Escalation Ladder）

按**打扰程度由低到高**严格逐级升级；能用低级别解决的问题，禁止越级使用高级别：

| 层级 | 反馈形态 | 打扰等级 | 适用场景 | 核心约束 |
| :--- | :--- | :--- | :--- | :--- |
| **L1** | **原地微反馈（Local In-Place Micro-Feedback）** | 最低（零视线迁移） | 复制到剪贴板（按钮原地图标切 `Check` + 文案切 `Copied` 持续 `1.5s–2s`）、切换开关、收藏 | 严禁为“一键复制”这类高频原地动作每次弹出远端 Toast（*注意：现有 `toast.tsx` 中 `copyText()` 默认强制弹出全局 Toast，v3 应改为优先由触发控件原地反馈，仅在无原地触发器或复制失败时回退 Toast*） |
| **L2** | **乐观更新（Optimistic Update）** | 极低 | 列表项星标、状态切换、排序拖拽、轻量配置项 Toggle | 必须在请求失败时无损回滚原状态，并降级为 L3/L5 报错提示 + 重试按钮 |
| **L3** | **行内提示 / 局部 Callout（Inline Alert / Validation）** | 低（原地常驻） | 单字段校验失败、卡片/表单级业务规则提示、局部权限受限说明 | 紧贴出错字段或所属区块顶部，持久可见直至用户修正；关联 `aria-describedby` |
| **L4** | **骨架屏 / 进度指示（Skeleton / Progress）** | 中低（非阻塞） | 区域数据拉取（`> 300ms`）、文件上传、批量导入导出 | `Skeleton` 几何外形必须与真实内容对齐（行高、圆角、列数一致），杜绝加载完成后剧烈 CLS 跳动；`> 10s` 提供取消按钮 |
| **L5** | **礼貌轻提示（Polite Toast）** | 中（瞬态非阻塞） | 离开原触发上下文后的后台异步结果（如弹窗已关闭后的“导出任务已生成”）、提供短暂 `Undo` 撤销入口的操作 | 仅限 `role="status"` / `aria-live="polite"`；同屏堆叠上限 **`<= 3–4` 条**；常规停留 **`4,000ms`**，含错误/操作按钮 **`>= 8,000ms`** 且**鼠标悬停或键盘聚焦时必须暂停倒计时**；绝不承载需要复制的长错误信息或必读关键错误 |
| **L6** | **页面级阻塞/常驻横幅（Persistent Banner）** | 高（跨区可见） | 网络断连/离线模式、API 配额耗尽、计费逾期、系统维护通知 | 置顶于内容区或 AppShell 顶部，不可自动消失；提供明确修复操作链接 |
| **L7** | **破坏性模态确认（Blocking `AlertDialog`）** | 最高（阻断全页） | 不可逆删除生产资源、吊销密钥、覆盖未保存长表单离开 | 仅用于**高成本不可逆**操作；必须明确点名被销毁对象名称与后果，极端高危启用“输入对象名确认（Type-to-Confirm）” |

### 3. 数据持久化保存反馈模式（GitHub Primer Saving Pattern）

依据表单复杂度与业务风险，在以下两种保存模式中二选一，严禁在同一表单中混用造成认知混乱：

| 模式 | 适用场景 | 完整状态流转 | 失败与离开保护 |
| :--- | :--- | :--- | :--- |
| **显式提交保存（Explicit Save）** | 强关联多字段配置（安全策略、Webhook、密钥规则、告警静默），半成品不可生效 | `Clean`（保存按钮静默或禁用） -> `Dirty`（显式呈现“有未保存变更”浮动保存条或激活主按钮 + 放弃修改按钮） -> `Saving`（按钮锁定宽度 `Loading` + `aria-busy="true"`） -> `Saved`（原地变 `Saved` 持续 `2s` 后回 `Clean`） | 失败保持用户输入不丢失，顶部渲染 L3 错误摘要 + 字段级内联错误；`Dirty` 态切页弹出离开确认 |
| **自动保存（Auto-Save）** | 独立开关（Settings Toggle）、文档草稿、过滤器偏好、拖拽排序 | 输入防抖 **`400ms–800ms`** -> 顶部/标题旁静默显示 `Saving...`（延迟 `250ms` 出现防闪） -> `Saved` + 相对时间戳（`aria-live="polite"` 节流播报，避免每敲一字读屏播一次） | 断网/失败立即转持久错误态 `Failed to save` + 原地 `Retry` 按钮，并在本地暂存未同步草稿防丢失 |

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **极快请求（`< 200ms`）** | 抑制加载动画直接落位终态，或仅在耗时超过 `200–300ms` 后才显现 Spinner | 给 `50ms` 本地过滤或接口拉取挂整页全屏 Loading 遮罩造成屏幕频闪 |
| **复制操作反馈** | 在复制按钮原地把图标切为对勾 `1.5s–2s` 并通过 `aria-live="polite"` 静默播报 | 每次点小复制按钮都在右下角狂弹一串绿色 Toast 遮挡底部表格分页器 |
| **错误承载容器** | 字段报错用 L3 行内提示；关键系统失败用 L6 常驻 Banner 或带错误详情的 L3 Callout | 把包含 200 字校验失败原因的报错塞进 `4s` 自动消失的 Toast，用户还没读完就没了 |
| **Toast 悬停暂停** | 用户指针悬停或焦点落入 Toast 时暂停自动关闭计时器 | 用户正准备点 Toast 里的“撤销”按钮时，Toast 突然在鼠标底下消失 |
| **全屏阻塞转圈** | 用局部结构化 `Skeleton` 或单控件 `Loading` 保持其余导航与侧栏可用 | 单个卡片刷新时锁死整张页面放一个居中大 Spinner |
| **破坏性撤销替代** | 不可逆核心资源删除前置 L7 `AlertDialog`；轻量可逆操作（归档/移除草稿）才用 L5 Toast `Undo` | 无确认直接硬删生产密钥，或给“删除整个项目”仅给一个 4 秒 `Undo` |

---

## 可机检不变量

1. **防闪门控断言（E2E Timing Test）**：模拟 `80ms` 快速 API 响应，断言 DOM 中 Spinner / Skeleton 可见帧数为 `0`；模拟 `600ms` 响应，断言加载指示在 `200ms–300ms` 窗口后显现且无布局跳变（`CLS === 0`）。
2. **Toast 堆叠上限与悬停暂停断言**：连续触发 6 条非关键 Toast，断言可见 Toast 数量 `<= 4`（`limit <= 4`）；将鼠标悬停于活跃 Toast 超过默认 `timeout`，断言该 Toast 保持挂载不提前销毁。
3. **保存状态机幂等与回滚测试**：模拟提交接口返回 HTTP `500`，断言表单已填内容 100% 保留、出现 L3 错误提示且重试可恢复；乐观开关失败后在 `100ms` 内自动回滚至原 `aria-checked` 值。
4. **原地反馈优先级审计**：检查“复制代码/复制密钥”等高频动作组件，确认提供原地视觉状态切换与辅助文本，不强依赖全局 Toast 作为唯一反馈通道。
5. **长耗时取消能力检查**：耗时超过 `10s` 的异步任务（上传、导出、AI 长时间执行）DOM 内必须存在可键盘聚焦的取消/停止按钮。

---

## 一手参考

- **Nielsen Norman Group (Jakob Nielsen) — Response Times: The 3 Important Limits (0.1s / 1s / 10s)**：<https://www.nngroup.com/articles/response-times-3-important-limits/>
- **GitHub Primer — Saving Pattern & Progressive Disclosure Pattern**：<https://primer.style/ui-patterns/saving> & <https://primer.style/ui-patterns/progressive-disclosure>
- **Shopify Polaris — Feedback Patterns (Inline Error, Banner, Toast, Modal)**：<https://polaris.shopify.com/patterns>
- **Rauno Freiberg — Web Interface Guidelines (Optimistic Updates & Local Feedback)**：<https://github.com/raunofreiberg/interfaces/blob/main/README.md>
- **Base UI — Toast Manager & Priority / Timeout Semantics**：<https://base-ui.com/react/components/toast>
