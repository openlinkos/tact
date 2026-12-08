# 界面微文案（Copy）

## 唯一职责

本规范仅定义界面内交互微文案的写作结构、措辞规范、双语对等契约，涵盖动词先行的操作按钮标签、三段式清晰错误提示、引导行动的空状态文案、点名目标对象的破坏性确认话术、英中双语（`en` / `zh-CN`）简明对等规则。

本规范不负责中英字体混排字号行高（见 [typography.md](../visual/typography.md)）、响应时间对应的反馈容器选型（见 [feedback.md](./feedback.md)）、辅助技术角色属性（见 [semantics.md](./semantics.md)）、书写方向布局镜像（见 [directionality.md](./directionality.md)）。

---

## 第一性原理

1. **微文案本身就是交互界面（Words Are UI）**：界面文本不是写完代码后填进空位的装饰标签，而是直接降低决策摩擦的控件本体。晦涩的“提交 / 确定 / 操作失败”会让再精美的按钮沦为猜谜游戏。
2. **动词先行、结果透明（Verb-First Actionability）**：依据 Shopify Polaris 行动语言准则，按钮必须直接告知用户“点击后将发生什么具体变化”，让用户无需重读整段弹窗说明也能一眼选对按键。
3. **客观指路、绝不指责（Blameless & Solution-Oriented Errors）**：报错文案面向“如何立刻修好”而非宣泄机器状态码。严禁居高临下指责用户（“你输入了非法格式”），严禁裸抛冷冰冰的底层堆栈或 `Error 400`。
4. **空状态是起点而非死胡同（Forward-Looking Empty States）**：依据 Shopify Polaris 与 GitHub Primer `Blankslate` 模式，首次空态必须阐明区块价值并给出唯一清晰主行动；筛选零命中空态必须确认当前搜索条件并给出“清除筛选”恢复出口。
5. **双语按意等值，而非逐字直译（Semantic Bilingual Parity）**：OpenLinkOS 原生双语（`en` / `zh-CN`）要求两种语言在信息密度、语气克制度、动词清晰度与视觉占位宽度上保持对等，杜绝英文简洁而中文啰嗦翻译腔（或反之）。

---

## 量化规范

### 1. 动词先行操作标签规则（Verb-First CTA）

| 规则维度 | 英文标准（`en`） | 中文标准（`zh-CN`） | 典型反例（禁用） |
| :--- | :--- | :--- | :--- |
| **句式公式** | **`<Verb> + <Specific Object>`**（Sentence case，仅首词及专有名词大写，禁用全大写或 Title Case） | **`<动词> + <具体对象>`**（无冗余“去/点击/请”） | `Submit`、`OK`、`Yes`、`Proceed`、`Click here`、`确认`、`提交数据`、`立即点击创建` |
| **长度上限** | 常规按钮 **`1–3` 词**（`<= 24` 字符）；主 CTA 绝不折成两行 | 常规按钮 **`2–6` 汉字**；单行呈现不换行 | `Create a new production API access token now` / `点击这里开始新建生产环境访问密钥` |
| **上下文省对象原则** | 按钮紧邻明确标题（如卡片标题为 *API Keys*）时可省略重复对象：用 `Create key` 或 `Save`，但弹窗确认按钮**必须保留动词+对象**（如 `Delete key`） | 标题已明确对象时可用 `新建`、`保存`；模态确认主按钮**必须写全动词+对象**（如 `删除密钥`） | 对话框里两个按钮写成 `是` / `否` 或 `确定` / `取消`（让用户必须回去重读标题才敢点） |
| **取消与关闭区分** | 放弃未保存编辑用 `Cancel` / `Discard changes`；关闭只读信息弹窗用 `Close` / `Done` | 放弃编辑用 `取消` / `放弃更改`；关闭只读弹窗用 `关闭` / `完成` | 只读详情弹窗放一个 `取消` 按钮（用户并没有发起任何可取消操作） |

### 2. 清晰错误提示结构（What Failed + How to Fix）

遵循 Shopify Polaris 错误消息解剖公式：**`出了什么错（原因） + 如何修复（下一步操作）`**，单条行内报错控制在 **1–2 句（`<= 120` 英文字符 / `<= 45` 汉字）**：

| 错误类别 | 规范写法（`en`） | 规范写法（`zh-CN`） | 禁止写法 |
| :--- | :--- | :--- | :--- |
| **格式校验（Inline Field）** | `Enter a valid email address, like name@domain.com.` | `请输入有效的邮箱地址，例如 name@domain.com。` | `Invalid email.` / `邮箱格式非法，请重新输入！` |
| **必填缺失** | `Enter a monitor name.` | `请输入监控项名称。` | `This field is required.`（多字段同屏报错时缺乏主语区分） |
| **范围越界** | `Timeout must be between 5 and 300 seconds.` | `超时时间须在 5 至 300 秒之间。` | `Out of range (min=5, max=300).` |
| **权限/配额受限** | `You don't have permission to edit billing rules. Ask a workspace admin for access.` | `当前账号无权修改计费规则，请联系工作区管理员授权。` | `403 Forbidden` |
| **网络/服务故障** | `Couldn't save webhook settings. Check your connection and try again.`（配 `Retry` 按钮） | `Webhook 设置保存失败。请检查网络连接后重试。`（配 `重试` 按钮） | `Something went wrong! Oops, an unexpected error occurred.` |

### 3. 四类空状态文案契约（Empty States）

严禁将不同成因的空状态混用同一套模板（参考 Shopify Polaris 与 GitHub Primer `Blankslate`）：

| 空态类型 | 标题（Heading，1 行） | 说明（Body，1–2 句） | 唯一主行动（Primary Action） |
| :--- | :--- | :--- | :--- |
| **1. 首次使用（First-Use）** | 面向未来定义对象价值：`Create your first monitor` / `创建首个监控任务` | 说明创建后此处将呈现什么价值：`Track endpoint uptime and latency in real time.` / `实时追踪接口可用性与响应延迟。` | `Create monitor` / `创建监控任务` |
| **2. 筛选/搜索零命中（No Results）** | 明确点出当前条件：`No monitors match "prod-eu"` / `未找到匹配“prod-eu”的监控项` | 给出调整线索：`Check the spelling or clear active filters.` / `请检查拼写或清除当前筛选条件。` | `Clear filters` / `清除筛选`（绝不展示“创建首个”误导用户数据丢了！） |
| **3. 全部清零（Cleared / Inbox Zero）** | 平静确认完成态：`All alerts resolved` / `所有告警均已处理` | 简短告知后续触发条件：`New incidents will appear here automatically.` / `新触发的异常将自动显示在此处。` | 可省略主按钮，或提供次级链接（如 `View history` / `查看历史记录`） |
| **4. 权限受限或加载失败（Restricted / Error）** | 客观说明原因：`Couldn't load audit logs` / `无法加载审计日志` | 说明恢复方式或所需角色：`Try refreshing or check service status.` / `请重试加载或查看服务运行状态。` | `Retry` / `重试`（使用告警图标，绝不用俏皮卖萌插画） |

### 4. 破坏性确认话术规则（Destructive Confirmation）

不可逆或高影响破坏性操作弹出 `AlertDialog` 时，必须逐项满足 4 个刚性要素：
1. **标题直接点名动作与精确对象名**：
   - `en`：`Delete API key "prod-deploy-01"?`（**绝不写** `Are you sure?`）
   - `zh-CN`：`删除 API 密钥“prod-deploy-01”？`（**绝不写** `确定要执行此操作吗？`）
2. **正文明确交代不可逆后果与连带波及面**（1–2 句，不废话）：
   - `en`：`This action cannot be undone. Any service using this key will immediately lose access.`
   - `zh-CN`：`此操作不可撤销。所有正在使用该密钥的服务将立即失去访问权限。`
3. **按钮非对称命名（禁止 `OK` / `Yes` / `确定`）**：
   - 安全退出（默认焦点）：`Cancel` / `取消`；
   - 危险确认（`danger` 变体，动词与标题严格一致）：`Delete API key` / `删除 API 密钥`（若标题说 `Revoke`，按钮也必须说 `Revoke`，绝不可标题写“移除”按钮写“删除”）。
4. **极高危资源输入校验（Type-to-Confirm）**：删除整个工作区、生产数据库或清空密钥库时，要求输入精确资源标识符，提示语须直接展示目标字符串：`Type prod-deploy-01 to confirm` / `请输入 prod-deploy-01 以确认删除`。

### 5. 双语（`en` / `zh-CN`）简明对等与标点规则

| 规则项 | 英文规范（`en`） | 中文规范（`zh-CN`） |
| :--- | :--- | :--- |
| **大小写体例** | 全站 UI 统一使用 **Sentence case**（按钮、导航、Tab、表单标签、标题仅首字母大写）；专有名词保持官方拼写（`OpenLinkOS`、`GitHub`、`WCAG`、`OKLCH`、`CSP`） | 不受大小写影响；内嵌英文专有名词保持精确大小写 |
| **标点纪律** | 按钮、标题、短标签、单句 Tooltip **末尾不加句号**；完整多句错误提示与确认说明加句号；**界面常规提示与报错全面禁用感叹号 `!`**（极罕见重大里程碑庆祝除外） | 按钮、标题、短标签末尾**不加句号**；完整说明句使用全角中文标点（`，` `。` `：` `？` `“”`）；**全面禁用感叹号 `！`** |
| **中西混排间隙** | 标准英文词间空格 | 遵循 W3C CLREQ 与 OpenLinkOS 文本约定：汉字与拉丁词/阿拉伯数字之间保留稳定阅读间隙（鉴于 `text-autospace` 尚未全引擎一致 Baseline，静态中文微文案中汉字与英文/数字之间人工保留单个半角空格，如 `至少 8 位字符`、`删除 API 密钥`，汉字与全角标点间不加空格） |
| **语态与人称** | 客观平静、第二人称直接对话（`your`），避免系统拟人化撒娇（禁用 `Oops!`、`Whoops!`、`Yay!`、`Awesome!`） | 简洁克制的专业工具语态，避免翻译腔（禁用“你确定你想要删除这个密钥吗？” -> 改“删除密钥‘xxx’？”；禁用“糟糕！出错了！”） |
| **术语双语冻结表** | 全站同一概念固定单一译法，严禁同页混用（如 `Delete` vs `Remove`、`Save` vs `Apply`） | 明确区分不可逆删除（`删除` / `Delete`）与可重新关联的移出（`移除` / `Remove`）；明确区分立刻落库（`保存` / `Save`）与暂存生效（`应用` / `Apply`） |

---

## 防范红线（Do / Don't）

| 场景 | Do（强制做法） | Don't（绝对禁止） |
| :--- | :--- | :--- |
| **按钮标签** | `Save changes` / `保存更改`、`Revoke token` / `吊销令牌` | `Submit`、`OK`、`Yes`、`确定`、`提交`（语义模糊） |
| **破坏性弹窗** | 标题点名 `Delete "prod-db"?`，按钮写 `Delete database` | 标题写 `Are you sure?`，按钮写 `Confirm` / `Yes` |
| **错误语气** | `Enter a password with at least 12 characters.` / `密码至少需要 12 位字符。` | `Oops! Invalid input error (code 422)!` / `糟糕！您输入的密码不合法！` |
| **搜索零结果** | `No results for "abc". Clear filters to see all items.` + `Clear filters` | 复用首次空态显示“你还没有任何监控项，点击创建” |
| **大小写与标点** | `Create API key`（Sentence case，无句号无感叹号） | `CREATE API KEY!` 或 `Create Api Key.` |
| **双语翻译腔** | `此操作不可撤销。` / `未找到匹配结果` | `这个动作将不能够被撤销！` / `这里没有任何的匹配项目被找到。` |

---

## 可机检不变量

1. **模糊按钮黑名单静态扫描（i18n / Lint）**：扫描全部双语词条字典与组件默认文案，按钮类 Key（`*.cta`、`*.confirm`、`*.submit`）严禁出现孤立的 `OK`、`Yes`、`No`、`Click here`、`Submit`、`确定`、`是的`、`点击这里`；所有 UI 文案 Key 严禁出现感叹号 `!` / `！` 与 `Oops` / `Whoops` / `糟糕`。
2. **双语 Key 100% 对等门禁**：自动化校验 `en` 与 `zh-CN` 语言包键集合严格相等（无缺 Key、无空串、无未翻译英文残留在 `zh-CN` 词条中），且插值占位符变量集合（如 `{name}`、`{count}`）完全一致。
3. **按钮文案长度预算检查**：断言按钮级词条长度满足 `en <= 28 chars`（或 `<= 4 words`）、`zh-CN <= 8 汉字`，防止紧凑工具栏与弹窗操作区按钮意外折行。
4. **破坏性弹窗插值断言**：所有 `*.deleteConfirm.*` / `*.revokeConfirm.*` 模板必须包含目标名称占位符（如 `{name}` / `{resource}`），且配套确认按钮文案不得等于 `Confirm` / `确定`。
5. **错误文案动作性审计**：CI 词条审查规则检查表单/接口错误字典（`*.error.*`）不得仅含裸 HTTP 状态码或英文 `Invalid` 单词，必须包含修复指引或关联重试操作。

---

## 一手参考

- **Shopify Polaris — Content Guidelines (Actionable Language, Error Messages, Empty States, Voice & Tone)**：<https://polaris.shopify.com/content/actionable-language> & <https://polaris.shopify.com/content/error-messages>
- **GitHub Primer — Empty States (`Blankslate`) & Content Patterns**：<https://primer.style/ui-patterns/empty-states>
- **Apple HIG — Writing & Inclusive Language**：<https://developer.apple.com/design/human-interface-guidelines/writing>
- **W3C Requirements for Chinese Text Layout (CLREQ)**：<https://www.w3.org/TR/clreq/>
- **OpenLinkOS Bilingual Parity Rules**：[AGENTS.md](../../../AGENTS.md)
