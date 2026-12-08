# dsh-taskbearing

**中文** | [English](README.en.md)

**dsh-taskbearing —— 给「人」的工作方向板，不是给 AI 的工具箱。**
它把你们一起做过的事，落成一块随时能看懂、能追溯、能交接的板：最初要什么（逐字原话）、现在到哪（双线状态）、为什么转向（追溯链）、哪几件在等你拍板（钉顶）。**AI 负责记账，你负责看方向。**

> A **direction board for you**, not a toolbox for the AI: a workspace-scoped task memory plugin for DeepSeek Harness (DSH) — what was wanted (verbatim originals), where it stands (dual status lines), why direction changed (trace chain), and what awaits your call (pinned rulings).

---

## 它解决什么（人的视角）

- **方向感丢失**：聊了几十轮，忘了最初要什么、为什么改方向 → 逐字原话基线 + 需求树
- **隔天断档**：新会话接不上子步骤级进度 → 任务板 + 一键交接复制
- **不知道先做哪个**：一堆任务分不清哪几件在等你拍板 → 钉顶「待裁决」+ 三视图
- **分不清「放弃」还是「暂时收起来」** → 双线状态 + 回收站（可还原）
- **不敢信 AI 写的进度**：路径靠编、状态靠说 → 完成说明三闸门 + 路径强校验 + 追溯链，让板上的字可信
- **问答不撞车**：就某条任务追问时，问答挂在同一条追溯链上（只追加、不改状态）；有未答复时每步提醒 AI，交接稿会带出「未答复问题」
- **变更看得见**：每次变更记 `from → to`，详情按变更折叠，折叠行显示「问答 N」——一眼看出「怎么变的、之后讨论了什么」

设计原则：**人定方向、AI 记账、板给人读。** 判断权在人与 AI；插件只做格式、完整性与事实性校验——**目的是让这块板对你可信，而不是替你做决定**。

## 典型场景

> 六个真实用法，按日常最常遇到的顺序排。

### 场景 1：找回「我记得我聊过这个」

你对某个方案有印象，隐约记得跟 AI 讨论过，但翻遍代码、搜遍历史会话就是找不到当时的 ID 和上下文——只能凭记忆再问一遍，而 AI 早就忘了。用 dsh-taskbearing，你只需要问一句：

> 我记得我聊过这个问题，是在那个会话，或者任务板哪个 id 能跳过去？

![一句话找回当时的讨论](docs/images/find-context-chat.png)

- **精确到原话与会话**：它不靠「记得」——原话从会话日志**逐字取回**，会话与轮次由任务板的追溯链给出。截图里就是当时那句原话（seq 149）、时间（17:13）和会话链接。
- **查不到就明说**：如果当时只是聊过、没有落板，它会直接告诉你「没有对应 id，没裁决没落地」，不编一个给你（截图下半段就是这种情况）。
- **一键跳转**：任务板详情里的追溯链点【跳到第 97 轮】回到当时的开发现场——真的滚动过去并复核可见，**跳转成功后弹窗自动收起**（顶部一条提示告诉你落到哪轮，含「按时间还原」这类修正）；失败留在弹窗里如实说原因，不谎报「已定位」。

![任务板详情：追溯链跳转 + 文件锚点 + 复制 ID](docs/images/find-context-board.png)

- **文件锚点直达**：当时改过的文件（截图里的 `ledger_ingest.py` 等）在详情里可点击打开，不用再翻仓库。
- **ID 可反查**：AI 只说了 `R-033-T-6` 这种编号也不怕——面板搜索框认完整 ID 与末段短号，详情还能一键复制 ID。

### 场景 2：隔天接手，新会话不掉线

第二天开新会话，不用回忆昨天做到哪——打开板就是需求树 + 钉顶待裁决 + 已执行计数：

![任务板：需求树 + 钉顶 + 状态](docs/images/takeover-board.png)

要接着干时，点详情里的「复制交接内容」，粘进新会话即可：

![详情底部：复制交接内容](docs/images/takeover-handoff.png)

- 交接内容 = 任务路径 + 双线状态 + 追溯链 + AI 详情 + 你的备注；
- 下个会话的 AI 拿到它就能接着做，不用你口述「上次做到哪」。

### 场景 3：AI 不能自说自话

让 AI 把任务标「已执行」，但没写完成说明、或详情里的路径是编的——插件**写前硬校验直接拒绝**，报错一次给全「缺什么 / 正确格式 / 示例 / 下一步」：

![硬校验报错：四要素](docs/images/gate-rejected.png)

- 三闸门：完成说明（修改型/查询型两套标准）+ 需求完成汇总 + 整条祖先链同批更新；
- 详情里引用的文件路径必须真实存在，编不出来。

### 场景 4：等你拍板的事，钉在最上面

一堆任务分不清哪几件在等你点头——待裁决/冲突的任务跨层级钉在顶部，其余折叠，打开面板第一眼就是「现在需要我决定什么」：

![钉顶：待裁决](docs/images/pinned-rulings.png)

### 场景 5：一次性问题，不污染清单

顺手问的小事被 AI 建了任务？行尾垃圾桶一键丢进回收站——整棵子树跟着隐藏，可随时还原，不改状态、不要理由：

![行内丢弃到回收站（可还原）](docs/images/trash-row.png)
![回收站：可还原，需求层不可物理删除](docs/images/trash-drawer.png)

### 场景 6：装插件之前的老会话，也能有板

插件安装前就存在的工作区没有任务板——面板识别历史会话数，给「回填历史会话 / 暂不回填」两个选择；不点就不写盘：

![空态：任务板暂无数据 + 回填选择](docs/images/backfill-idle.png)

- 回填由 AI 执行（先 init，再用 `compass_import` 预览→应用），原话由插件从会话日志逐字取回，不由 AI 代写。

## 特性

> 下面这些机制主要是「**为什么这块板可信**」（AI 侧纪律）；日常你不需要手动维护它。

- **需求树**：需求 → 任务 → 步骤，层级按从属关系组织，支持中间插入（`after`/`before`）与换父。
- **双线状态**：执行线（未开始 / 进行中 / 已阻塞 / 已执行）+ 裁决线（待裁决 / 冲突 / 已废弃 / 已替代）。
- **逐字原话基线**：需求原话与会话消息**逐字一致**（当前会话可由 AI 传入 `original_text`，插件逐字校验；跨会话由插件从会话日志取回），支持版本追加。
- **追溯链**：每次变更记录会话 / 时间 / 轮次 / 说明，详情内可跳回原会话、定位到原轮次并高亮。
- **右侧栏任务板**：三视图（只看当前 / 只看在动 / 完整轨迹）、待裁决钉顶、详情与备注（备注自动保存）、一键复制交接内容。
- **跨会话撞车提示**：任务在最近 30 分钟被另一个会话操作时，行上给极小提示（不误报历史变更）。
- **文件锚点**：详情/备注中的文件路径变成可点击锚点；打开详情时先做存在性检测——**不存在的路径弱化显示、点击复制，不再点开报错**。
- **detail 路径强校验**：AI 写详情前，插件用 `fs.existsSync()` 校验其中所有文件路径；**任一不存在直接拒绝写入**，并返回「核实真实文件结构、使用真实路径、严禁捏造」的整改指引。三态 UI 只作为历史数据兜底。
- **完成说明三闸门**：标记「已执行」必须写完成说明（修改/构建型与查询/调研型两套标准，三段须各起一行）；需求被机械聚合为「已执行」前必须先有需求完成汇总（验收范围 / 完成结论 / 遗留风险）；写任何详情必须同时更新**整条祖先链**（父任务、父级的父级、需求），缺一项直接拒绝、整次不落盘。
- **轮次与追溯可信**：轮次来源三级——宿主 `turn/start` 事件 → 会话日志还原 → 留空，**绝不按消息条数猜**；点击追溯记录前用会话日志核验轮次（旧数据写错的轮次按 `at` 还原），子代理会话自动跳到**父会话**对应轮次。
- **会话可用性核验**：客户端会话列表看不到的历史会话，按会话日志存在性核验（不再误报「会话不可用」）。
- **健康自检**：`compass_status.health` 机械暴露疑似重复任务、已执行但没有详情、父链陈旧（子节点详情比祖先新）。
- **旧会话暂无数据空态**：插件安装前的旧会话（工作区还没有任务板）不再显示「读取失败/旧版宿主」，而是识别本工作区历史会话数，给「回填历史会话 / 暂不回填」两个选择——**不点不写盘、不发 AI 指令**；回填时 AI 走 `compass_init → compass_import(preview) → apply`，原话仍由插件逐字取回。
- **详情与面板自动刷新**：AI 刚落板的详情/追溯链在已打开的详情弹窗里自动更新（你正在编辑备注时不覆盖草稿）；面板切回立即刷新，不用关掉重开。
- **回收站（v1.33）**：一次性咨询/临时问题也会被塞进清单——任务行上一个垃圾桶按钮就丢进回收站：**只打删除标记，不改执行态、不改裁决态、不要理由、不进追溯链**，整棵子树跟着隐藏，三视图/搜索/计数/钉顶全部不出现；顶栏「回收站 (N)」可随时还原（原样回来），任务/步骤还能彻底删除（先备份到 `data/trash/` 保留 30 天）；**需求带着基线原话与追溯链，只能留在回收站、不能彻底删除**。它和裁决态「已废弃」是两件事：已废弃是裁决（AI 写、要理由、进追溯链），回收站是你个人的清理动作（面板写、无理由、可逆）。
- **轮次跳转真的会滚过去**：点「跳到第 N 轮」会走宿主自己的轮次导航加载历史，再直接把聊天滚动容器滚到目标轮次并高亮；随后复核目标是否真的进入视口，失败会如实提示「已高亮但未能滚动」，不再出现「提示已跳转、也高亮，但画面没动」的假成功。
- **面板健壮性**：样式显式声明归属并能在被宿主热替换连带删除后 ≤2s 自愈；client bundle 原子写，避免热加载读到半截文件。
- **生命周期管理**：设置页列出本机全部任务板数据，检测原始路径已失效（项目被删/移动），支持手动清理；**不是看板切换器**。
- **数据本地化**：全部数据存 `$DSH_HOME/storages/compass/<工作区名>-<hash>/`，无网络上报。

- **板面新鲜度逐步注入（B-64）**：AI 做了事却忘记落板时，插件会在它**每一步**的上下文里注入一句机械提醒（只统计有工具活动的轮次，纯问答/纯阅读不算；落板后自动消失）；**只提醒、不拦截**任何工具。
- **节点 ID 反查（B-65）**：AI 说的 `R-033-T-6` / `T-6` 在面板里能直接查——搜索框认完整 ID 与末段短号、搜索态行尾显示节点 ID、详情可一键复制 ID。

## 截图

| 右侧栏任务板（只看当前） | 节点详情：追溯链 + 详情 / 备注 |
|---|---|
| ![右侧栏任务板](docs/images/task-board.png) | ![节点详情：追溯链、详情与备注](docs/images/node-detail.png) |

> 截图来自真实 DSH 会话（本地数据，已隐去与任务无关的上下文）。追溯链里的「跳到第 N 轮」会先按会话日志核验轮次再定位。

## 环境要求

- Node.js **≥ 22.15**（会话日志解码使用 Node 内置 zstd；插件运行在 DSH 进程内，实际以 DSH 自带运行时为准）
- DSH（DeepSeek Harness）**0.2.x**（host/client facet 与右侧栏 tab 体系）

## 安装

本插件由 host facet + client facet 组成，作为 DSH profile 的一个插件加载。

1. 把包装进你使用的 DSH profile（任选其一）：
   ```bash
   cd "$DSH_HOME/profiles/<profile>"
   # 方式一：npm 官方 registry（推荐，版本固定、可追溯）
   npm install dsh-taskbearing
   # 方式二：直接从 GitHub 安装（追主干，最新提交）
   npm install github:wangshouyong/dsh-taskbearing
   # 方式三：下载 GitHub Release 的 tarball 后本地安装（与 npm 包同一份产物）
   #   https://github.com/wangshouyong/dsh-taskbearing/releases
   npm install ./dsh-taskbearing-<version>.tgz
   # 或开发期本地链接（Windows junction / Unix symlink）
   #   <profile>/node_modules/dsh-taskbearing -> 本仓库路径
   ```
2. 在 profile 的 `cordis.patch.yml` 中注册插件：
   ```yaml
   - insert:
       - id: dsh-taskbearing
         name: 'dsh-taskbearing'
   ```
3. 重启 DSH。打开任意会话右侧边栏 →「任务板」卡片。

首次使用让 AI 调用 `compass_init`：初始化当前工作区数据目录，并把使用规则写入 `$DSH_HOME/AGENTS.md` 的标记区块（新会话生效）。

> 开发调试：client facet 修改后运行 `npm run build:client` 重新生成 `lib/client.js`，刷新页面即可（host facet 修改需重启 DSH）。

## 快速开始

```
compass_init                                  # 初始化工作区 + 安装全局规则
compass_require  (title/human_line/surface)   # 落第一条需求（默认从当前会话取原话）
compass_plan     (parent_id/title/human_line) # 拆任务（可 after/before 定位）
compass_update   (task_ids/exec_state/pointer_note)  # 推进状态
```

之后每轮结束前，AI 按 `$DSH_HOME/AGENTS.md` 的规则自查并用 `compass_update/compass_plan` 落板；UI 2 秒轮询自动刷新。

## 工具一览

| 工具 | 作用 |
|---|---|
| `compass_init` | 初始化工作区数据 + 安装/升级全局规则区块（幂等） |
| `compass_require` | 新建需求 + 基线 v1（`original_text` 当前会话原话，插件逐字校验） |
| `compass_plan` | 建任务节点（支持 `after`/`before` 中间插入） |
| `compass_update` | patch 语义批量更新状态/裁决/详情（写 detail 前做路径强校验） |
| `compass_read` | 只读：`tree` / `tree-lite` / `detail:<id>` / `baseline` |
| `compass_change` | 需求变更：追加基线版本（原话规则同 require） |
| `compass_merge` | 标记合并关系（不挪节点、不删数据） |
| `compass_move` | 换父节点（ID 不变、防环） |
| `compass_import` | 历史回填（preview/apply，仅用于新会话溯源或跨会话修复，见规则） |
| `compass_status` | 只读自查：板面新鲜度机械计数（轮次/工具调用） |
| `compass_migrate` | 旧 `status.md` 迁移（preview/apply） |

## 面板

- **三视图**：只看当前 / 只看在动 / 完整轨迹；需求行显示子任务机械计数。
- **详情弹窗**：AI 详情（只读）｜用户备注（自动保存）｜追溯链（可跳原会话/原轮次）｜文件锚点。
- **设置弹窗**：偏好 / 诊断 / 迁移与备份（导出/导入）/ 本机任务板数据清理 / 卸载。
- 明暗主题跟随宿主；窄面板（≤340px）自动重排，长文本省略或换行，不横向滚动。

## 开发

```bash
npm install          # 仅构建 client 需要 devDependency: vite
node --test          # 全部单元测试（当前 320 个）
npm run build:client # 构建 client facet → lib/client.js
```

目录结构：

```
src/core/    宿主无关核心层（存储 / 校验 / 状态机 / 基线 / 路径识别与校验）
src/host/    DSH 宿主接入（工具注册 / 路由 / 规则区块 / 会话与轮次）
src/client/  右侧栏面板（React + 原生 CSS）
lib/         构建产物（client.js 供 DSH 加载）
test/        node --test 单元测试
docs/        设计文档（philosophy / schema-v2 / ui-design）
```

## 文档

- [设计哲学与使用指南](docs/philosophy.md)（中文）｜[English](docs/philosophy.en.md)（面向用户/开发者：业务规则、状态机、术语表）
- [数据与接口契约 schema-v2](docs/schema-v2.md)（中文）｜[English](docs/schema-v2.en.md)（面向二次开发：JSON 结构、字段、工具 API、错误码）
- [UI 实现细则](docs/ui-design.md)（历史设计文档，仅中文）

## 已知限制

- 文件路径识别要求**扩展名白名单**且不含空格/中文（如 `dsh-compass 技术方案 v1.25.md` 会被截断）——这是 `file-anchor` 识别层的既有边界。
- detail 强校验只作用于 `compass_plan` / `compass_update` 的新写入；`compass_import`（别的工作区数据）与 `compass_migrate`（历史文档原文）不校验。
- 需要 DSH 宿主 API（工具注册、右侧栏 tab、webServer 路由）；独立 Node 进程无法运行 UI。
- 追溯跳转依赖会话日志（`$DSH_HOME/sessions`）：会话没有持久化日志时只能「打开原会话」，无法核验轮次（会显式提示，不猜）。
- 祖先链硬校验作用于「写详情 / 标记已执行」；纯状态推进（未开始 → 进行中）不阻断，父链是否陈旧由 `compass_status.health.stale_chains` 机械暴露。
- `compass_migrate`（历史文档）与整板 bundle 恢复豁免祖先链校验；`compass_import` 回填「已执行」节点必须自带合格完成说明。
- CI 单测在 **Windows + Linux** 双平台（node 22/24）跑；构建 client facet 与文档镜像检查在 Linux 上跑（与 npm publish 工作流同平台，避免平台差异悄悄卡住发布门禁）。
- 任务质量取决于 AI 是否按规则维护；插件只做机械校验，不做语义判断。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。提交前请跑 `node --test`，并遵守「先改契约、再改代码」。

## License

MIT License。见 [LICENSE](LICENSE)。

