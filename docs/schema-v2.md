# dsh-taskbearing 数据与接口契约（schema-v2）

[**中文**](schema-v2.md) | [English](schema-v2.en.md)

> **本文件为中文权威版**；英文镜像见 [schema-v2.en.md](schema-v2.en.md)。契约变更先改中文版，再同步英文镜像。

> 适用版本：`0.1.1`。文中「v1.2x」是内部迭代标记，仅用于指明某项约定的引入时间，不是对外版本号。

> 面向二次开发：数据结构、字段格式、工具 API、状态枚举与迁移/交换格式。
> 产品行为、设计哲学与使用方式见 [philosophy.md](philosophy.md)。
> 当前数据格式：`meta.json` / `tree.json` schema `1`，`baseline.md` schema `2`（多行原话转义）。文档版本：基于契约 v1.32。

本文件中的路径占位符：`<DSH_HOME>` = DSH 用户数据根目录；`<WORKSPACE_PATH>` = 当前工作区根目录。

## 3 总体架构

### 3.1 分层

```text
┌──────────────────────────────────────────────────────────┐
│                        UI 层（client facet）             │
│  侧边栏：需求 → 任务 → 步骤（三视图 / 折叠下钻 / 详情）   │
│  只做渲染与用户输入，不做任何语义判断                     │
└───────────────────────┬──────────────────────────────────┘
                        │ 数据通道（宿主提供：HTTP 路由 / IPC）
┌───────────────────────▼──────────────────────────────────┐
│                     工具层（host facet）                 │
│  init / require / plan / update / read / change / merge  │
│  move / import / status / migrate（11 个工具）           │
│  格式与完整性校验、patch 语义、串行写队列                 │
└───────────────────────┬──────────────────────────────────┘
                        │ 读写文件（内部串行化 + 原子写）
┌───────────────────────▼──────────────────────────────────┐
│                        存储层                            │
│  $DSH_HOME/storages/compass/<工作区名>-<hash>/           │
│    meta.json / baseline.md / tasks/tree.json / details/  │
└───────────────────────┬──────────────────────────────────┘
                        │ 规则标记区块
┌───────────────────────▼──────────────────────────────────┐
│                        规则层                            │
│  安装 / 升级 / 清理 $DSH_HOME/AGENTS.md 中的标记区块      │
└──────────────────────────────────────────────────────────┘
```

### 3.2 组件职责与边界

| 层 | 职责 | 明确不做 | 实现载体 |
|---|---|---|---|
| UI 层 | 清单渲染、视图切换、折叠、详情面板、备注编辑、复制 | 不判断、不生成摘要、不改 AI 栏 | client facet（Web 面板） |
| 工具层 | 七个工具的入参校验、patch 合并、结构校验、原话取回、串行写、错误码 | 不判断语义、不替 AI 决定状态 | host facet（cordis 插件） |
| 存储层 | 文件读写、原子写、schema 校验与迁移、目录定位 | 不缓存后推断、不静默修复 | host 侧 store 模块 |
| 规则层 | 规则区块安装/升级/卸载清理、幂等 | 不改标记区块以外的任何内容 | host facet |

### 3.3 数据通道

- UI（client facet）**不假设**具备文件系统权限；所有数据访问经宿主提供的能力（HTTP 路由、IPC 或宿主 fs 服务），具体形态由宿主能力决定（见 [philosophy.md](philosophy.md)）。
- **只读**：`tree.json`、`details/*`、`baseline.md`、`meta.json`。
- **只写**：`details/<id>.note.md`、UI 状态文件（视图偏好 / 展开路径）。
- `tree.json`、`baseline.md`、`details/<id>.md` 三处**只能由工具层写**，UI 不得写。

### 3.4 运行时与并发

- host 侧所有写操作经**进程内 FIFO 串行队列**执行；每次操作按「读全量 → 内存修改 → 原子写回」完成，AI 不感知并发、也不需要「先读最新」。
- **跨进程写锁**：同一工作区的读-改-写操作在 `Store.run` 内持有数据目录下的锁文件（`locks/write.lock`，mtime 心跳判活、过期可抢占）；拿不到锁时退避重试，超时返回 `E_LOCK_BUSY`。锁是**互斥优化**，正确性由下一条兜底。
- **乐观版本校验（正确性兜底）**：写回前比对目标文件在本次读入时的 `mtime+size`，若已被其它写者改动，本次操作返回 `E_CONFLICT` 并由工具层整段重做（≤3 次）；重试耗尽仍冲突则如实报错，**不静默覆盖**。
- UI 写备注与 AI 写详情是**不同文件**，不共享锁，互不阻塞；UI 备注写入不参与树写锁。
- 同一工作区开多个 DSH 窗口/多个宿主：并发写不丢更新（锁 + 版本校验 + 重试）；UI 仍按单窗口主视图设计，多窗口同时编辑同一备注以最后写入者为准（备注是用户草稿，不是任务数据）。

### 3.5 数据流

1. AI 在对话中调用 `compass_plan` 建任务、`compass_update` 以 patch 语义改状态并写详情。
2. 插件内部读-改-写串行化，AI 不感知并发。
3. UI 每 2 秒静默轮询文件 mtime（仅面板可见时），变更则重渲染；详情编辑在独立面板，与清单渲染解耦。
4. 用户点某条任务的「复制详情」，手工粘到新会话。
5. 新会话 AI 按需调 `compass_read` 读任务树、上游详情、基线，自行补上下文。

---


### 3.6 追溯与会话核验只读接口

宿主 host facet 提供三个只读 HTTP 路由，供 UI 做事实核验（不写任何数据）：

| 接口 | 方法 | 说明 |
|---|---|---|
| `/api/compass/session-links?cwd=&ids=a,b,c` | GET | 按会话日志核验存在性；返回 `{sessions:[{session, exists, origin, openable, target_session}]}`；单次 ≤ 50 个。`origin="subagent"` 表示子代理会话（不可直接打开，`target_session` 给父会话） |
| `/api/compass/session-turn?cwd=&session=&turn=&at=` | GET | 跳转前核验/还原真实轮次；返回 `{exists, log_available, turn_count, requested_turn, turn, source, origin, target_session}`；`source ∈ exact / by-at / exact-no-at / parent-at` |
| `/api/compass/history-summary?cwd=` | GET | 面板「暂无数据」空态用：返回本工作区历史会话摘要 `{available, sessions, latest_at, truncated}`。只扫会话目录 + stat，不解压会话日志、不写盘；`sessions>0` 表示是「插件安装前就有会话的旧工作区」 |

规则：

1. 只读；会话 id 接受 `session-<…>`（主会话）与裸 UUID（子代理会话）。
2. `at` 权威：`at` 能定位到轮次就以它为准（旧数据写错的 `turn` 会被还原并标 `by-at`）；`at` 缺失或定位不到时，只有 `turn` 真实存在于日志才接受。
3. 日志不可读 ⇒ `log_available=false`；UI 必须显式降级，不得猜测轮次。
4. 子代理会话：返回父会话 `target_session` 与父会话对应轮次；父会话日志缺失时 `turn=null`。
5. `history-summary` 不依赖任务板是否已初始化；宿主未提供会话日志根目录时返回 `available=false`，客户端按「无法读取历史会话摘要」降级，不阻塞空态。

### 3.7 回收站（v1.33：面板侧清理动作）

一次性咨询/临时问题也会落成任务，需要能「扔掉、又能捡回来」。回收站是**面板侧的用户清理动作**，与裁决态「已废弃」是两件事：

| | 裁决态「已废弃」 | 回收站标记 `trashedAt` |
|---|---|---|
| 谁能写 | AI 工具（`compass_update`） | 只有面板（用户点击） |
| 要理由吗 | 要（`dead_reason` + `pointer_note`） | 不要 |
| 会不会改状态 | 改 `verdict_state` | 不改任何状态 |
| 进追溯链吗 | 进（pointers） | 不进 |
| 可逆吗 | 复活需先回 `待裁决` | 随时一键还原，原状态不变 |

**三条只写路由**（写操作持 `Store.run` 写锁，与 AI 写共用同一条事务与版本校验路径）：

| 接口 | 方法 | body | 说明 |
|---|---|---|---|
| `/api/compass/discard` | POST | `{cwd, ids:[...]}` | 打删除标记。节点已在回收站（或祖先在）⇒ 计入 `skipped`，幂等不报错。返回 `{discarded, skipped, at, trash_count}` |
| `/api/compass/restore` | POST | `{cwd, ids:[...]}` | 清标记。父节点仍在回收站 ⇒ `E_TRASH_NOT_FOUND`（`details.trashed_ancestor` 给出祖先 id），要求先还原祖先。返回 `{restored, skipped, trash_count}` |
| `/api/compass/purge` | POST | `{cwd, id, confirm:"DELETE"}` | **彻底删除**。只允许任务/步骤；需求层 ⇒ `E_PURGE_FORBIDDEN`；被其它节点 `merged_into` 引用 ⇒ `E_PURGE_FORBIDDEN`；未丢弃 ⇒ `E_TRASH_NOT_FOUND`；缺 `confirm` ⇒ `E_INVALID_ARG`。先整包备份到 `data/trash/<时间>-<id>.json`（保留 30 天）再删树与详情/备注文件，备份失败即中止。返回 `{purged, descendants, backup, trash_count}` |

规则：

1. **标记只落在被丢弃的节点上**，子树由祖先推导为隐藏：还原时不需要批量清子节点，也不会误伤此前单独丢弃过的子节点。
2. 回收站节点从**一切可见面**消失：三视图、钉顶、搜索、机械计数、需求层聚合、板面健康自检；`compass_read(tree/tree-lite)` 也不返回（AI 不可见）。
3. AI 对回收站节点写入（`update/plan/move/merge/change`）⇒ `E_TRASH_NOT_FOUND`，提示用户先在面板还原。
4. 导出/导入**完整保留** `trashedAt`（换机迁移不丢回收站）。
5. 备份文件不在 schema 内（`data/trash/` 目录），30 天后自动清理；删空后不可从 UI 恢复，只能手工用备份文件。

## 4 存储设计

### 4.1 数据根与工作区定位

- **数据根**：`$DSH_HOME/storages/compass/`（DSH 用户数据根，文档统一以 `$DSH_HOME` 表示）。
- **工作区目录名**：`<工作区名>-<hash>`。
  - 工作区名：工作区目录 `basename`；`compass_init` 允许 `workspace_name` 覆盖；非法字符（`\ / : * ? " < > |`）替换为 `_`，长度 ≤ 40。
  - hash：工作区**规范化绝对路径**的 SHA-256，取前 8 位小写十六进制。
- **定位只用 hash**：数据固定在 `$DSH_HOME`，与工作区物理位置解耦；`meta.json` 的原始路径**仅用于展示和冲突校验**，不作定位依据。
- **路径规范化**：解析软链接/junction（realpath）→ 统一为正斜杠 → Windows 盘符统一大写 → 去除末尾分隔符 → 大小写不敏感平台（Windows/macOS）统一转小写后再 hash，避免同一目录因大小写不同产生两份数据。
- **hash 冲突处理**：目录已存在时读 `meta.json`，若 `original_path` 与当前规范化路径不一致，判定为 hash 冲突，返回 `E_WORKSPACE_MISMATCH`，提示人工处理（不自动合并、不覆盖）。

### 4.2 目录结构

```text
$DSH_HOME/storages/compass/<工作区名>-<hash>/
├── meta.json              # 工作区名、hash、原始路径、schema 版本、创建时间
├── baseline.md            # 需求基线：AI 精简版明面 + 原话折叠
├── ui-state.json          # UI 状态：按工作区的展开路径（UI 独占写）
├── locks/write.lock       # 跨进程写锁（临时文件，正常释放后不存在）
└── tasks/
    ├── tree.json          # 任务树：层级、状态、追溯链、合并关系、废弃理由
    └── details/
        ├── <task-id>.md       # AI 写栏：术语/文件名，给 AI 读
        └── <task-id>.note.md  # 用户备注栏：UI 直接写，物理分离
```

- **两写者分离**：AI 写 `<id>.md`、UI 写 `<id>.note.md`，互不覆盖；读取时拼接，复制时合并（顺序：AI 写 → 用户备注）。
- **高频读低容量**：`tree.json` 保持小，打开板子一次全加载；`details/` 按需读，不撑爆 AI 上下文。
- **视图偏好不在此**：全局偏好存插件配置，跨工作区一份；展开路径按工作区记（见 §4.9）。

### 4.3 meta.json

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `schema` | int | 是 | meta 结构版本，当前 `1` |
| `plugin` | string | 是 | 固定 `"dsh-compass"` |
| `workspace_name` | string | 是 | 工作区名（展示用） |
| `original_path` | string | 是 | 规范化后的工作区绝对路径（展示与冲突校验） |
| `path_hash` | string | 是 | 路径 hash（8 位小写 hex） |
| `created_at` | string | 是 | ISO-8601 带时区，如 `2026-11-11T11:25:56+08:00` |
| `plugin_version` | string | 是 | 首次写入该文件的插件版本，用于诊断 |

示例：

```json
{
  "schema": 1,
  "plugin": "dsh-compass",
  "workspace_name": "demo",
  "original_path": "<WORKSPACE_PATH>",
  "path_hash": "3f9a1c2e",
  "created_at": "2026-11-11T11:25:56+08:00",
  "plugin_version": "0.1.0"
}
```

### 4.4 tree.json

树是三层：**项目（隐式根）→ 需求 → 任务（可继续嵌套步骤）**。需求是第一层可见单元。

```json
{
  "schema": 1,
  "root": {
    "id": "ROOT",
    "kind": "project",
    "children": [
      {
        "id": "R-001",
        "kind": "requirement",
        "title": "PPT 矢量转可拖动顶点的几何形状",
        "human_line": "把 PPT 里的图变成能拖顶点的形状",
        "exec_state": "进行中",
        "verdict_state": null,
        "dead_reason": null,
        "merged_into": null,
        "pointers": [
          {"session": "s-8f3a", "at": "2026-11-11T14:31:07+08:00", "turn": 1, "note": "提出需求并锁定原话"}
        ],
        "children": [
          {
            "id": "R-001-T-1",
            "kind": "task",
            "title": "曲线能拖控制点",
            "human_line": "让曲线也能拖控制点",
            "exec_state": "进行中",
            "verdict_state": "待裁决",
            "dead_reason": null,
            "merged_into": null,
            "pointers": [
              {"session": "s-2c91", "at": "2026-11-11T18:20:05+08:00", "turn": 12, "note": "开始"},
              {"session": "s-2c91", "at": "2026-11-11T19:03:44+08:00", "turn": 31, "note": "与老需求撞车，提请裁决"}
            ],
            "children": [
              {
                "id": "R-001-T-1-T-1",
                "kind": "task",
                "title": "贝塞尔控制点持久化",
                "human_line": "松手之后控制点能存住",
                "exec_state": "已执行",
                "verdict_state": null,
                "dead_reason": null,
                "merged_into": null,
                "pointers": [
                  {"session": "s-2c91", "at": "2026-11-11T18:45:12+08:00", "turn": 18, "note": "写完并过测试"}
                ],
                "children": []
              }
            ]
          },
          {
            "id": "R-001-T-2",
            "kind": "task",
            "title": "矩形能拖顶点",
            "human_line": "矩形也能拖顶点",
            "exec_state": "未开始",
            "verdict_state": null,
            "dead_reason": null,
            "merged_into": null,
            "pointers": [],
            "children": []
          }
        ]
      }
    ]
  }
}
```

**节点类型与层级**

| kind | 位置 | 字段 | 说明 |
|---|---|---|---|
| `project` | 仅根节点（`id` 固定 `ROOT`） | `id`、`kind`、`children` | 隐式容器，UI 不渲染为清单行；面板标题显示工作区名 |
| `requirement` | **只能是根的直接子节点** | 全字段 | 需求层，第一层可见单元；`exec_state` 由 AI 汇总子任务判断后写 |
| `task` | 需求之下，或任务之下（可多级） | 全字段 | 任务/步骤；最细一层是一两句「要干啥、盖到哪」 |

**字段说明**

| 字段 | 类型 | 说明 |
|---|---|---|
| `schema` | int | 树结构版本，当前 `1`（发布前结构直接定稿，见设计文档） |
| `root` | object | 唯一根节点，`kind=project`；未初始化时 `children: []` |
| `id` | string | 见下「ID 规则」 |
| `kind` | enum | `project` / `requirement` / `task` |
| `title` | string | 规范名，给 AI 与追溯链用；非空 |
| `human_line` | string | 一句话人话，给用户看；非空、单行 |
| `exec_state` | enum | `未开始` / `进行中` / `已执行` |
| `verdict_state` | enum \| null | `null` / `待裁决` / `冲突` / `已废弃` / `已替代` / `已确认继续`（落板即回 `null`；`冲突` 为非终端状态） |
| `dead_reason` | string \| null | 仅废弃/替代条目有：一句人话（AI 精简、引用用户裁决原话要点）；复活时清空 |
| `merged_into` | string \| null | 合并目标 id，由 `compass_merge` 写；允许跨需求指向 |
| `pointers` | array | 追溯链；每项 `{session, at, turn, note}`；只追加；`session`/`at` 必填，`turn` 可选 |
| `trashedAt` | string \| null | 回收站标记（v1.33）：ISO-8601 时间戳，只在「被用户丢弃的那个节点」上；**与执行态/裁决态完全解耦**，不写追溯链、不要求理由；缺失/null = 未丢弃。祖先被标记时整棵子树按「隐藏」处理（不级联写子节点） |
| `children` | array | 子节点数组，按创建顺序 |

**不变量**（写入前必须校验，违反即拒绝写入）

1. `root` 唯一且 `kind=project`；项目节点只有 `id`/`kind`/`children`，不含状态与追溯链。
2. `requirement` 节点只能是 `root` 的直接子节点；`task` 节点的父必须是 `requirement` 或 `task`。
3. 树中 `id` 全局唯一；`kind` 合法。
4. `exec_state`、`verdict_state` 只能取上述枚举值（`verdict_state` 含 `冲突`，非终端）。
5. `verdict_state` 为 `已废弃` 或 `已替代` ⇒ `dead_reason` 必须为非空字符串；`null` / `待裁决` / `冲突` ⇒ `dead_reason` 必须为 `null`。
6. `merged_into` 非空时，必须指向树中已存在的 id，且不等于自身。
7. `pointers` 只追加不修改；每项 `note` 非空，`session` 非空，`at` 为 ISO-8601 时间戳（含时区）；`turn` 可选，存在时须为非负整数。
8. `children` 顺序即建树顺序，不由 UI 或时间排序改写。
9. `trashedAt` 若存在必须为 ISO-8601 时间戳；项目根不得带该字段；**回收站节点不参与任何可见性、机械计数与需求层聚合**（§3.7）。

**ID 规则**

- 根节点固定 `ROOT`（不占需求/任务序号）。
- 需求节点：`R-<3 位序号>`，从 `R-001` 起按现有最大序号 +1（超过 999 自然进位，不截断）。
- 任务节点：`<parentId>-T-<序号>`，序号在父节点内从 1 递增。
- 序号不回收（插件不提供删除）。
- `id` 只允许 `[A-Za-z0-9-]`，长度 ≤ 64。

**需求与任务的挂载关系**

- 一条任务**只属于一个需求**：就是它的祖先需求节点（方案 a）。不设「属于多个需求」的字段——多隶属会让需求层的汇总状态说不清。
- 若两处确实在做同一件事：各自建节点，用 `compass_merge` 把次要节点指向主节点（`merged_into`），UI 归并显示；不复制节点、不多挂。
- 需求层 `exec_state` 是**插件按子任务机械聚合**的派生值（v1.28）：规则见 §6.7；AI 不可手写（`compass_update` 传需求 `exec_state` ⇒ `E_INVALID_ARG`）。UI 机械计数（`n 条任务：进行中 x / 已执行 y`）与聚合状态一致。

**显示顺序与 ID 序号**

- `children` 数组顺序**就是**唯一显示顺序；插入位置由 `compass_plan` 的 `after` / `before` 决定（见 §5.4）。
- `id` 里的序号（`R-001-T-2` 的 `2`）只代表**创建顺序**，不声明显示位置；中间插入后新节点序号可能大于其显示位置（如 `-T-4` 显示在第 2 位），属正常，等同数据库自增主键。
- **禁止**为保持序号连续而重排 id：会同时破坏 `pointers` 追溯链与外部引用，硬禁止。
- UI 清单**不显示 id 序号**（只显示 `human_line` / `title`）；id 仅用于工具引用、复制交接与追溯链。

### 4.5 详情文件

**`<task-id>.md`（AI 写栏）**

```markdown
# R-001-T-1 曲线能拖控制点

- 当前改动：editor/shape-path.ts 的 bezier 控制点持久化
- 已过测试：path.test.ts 1-4
- 未过：path.test.ts 第 5 条（松手弹回）
- 关键决策：走 SVG→DrawingML 路线；否决 LLM 直吐坐标（会话 s-8f3a 第 8 轮）
- 接手提示：坐标系转换是坑，查第 31 轮讨论
```

**`<task-id>.note.md`（用户备注栏）**

```markdown
# 备注

顺手把上次那个弹回问题也带上。
```

规则：

- 编码 UTF-8 无 BOM，换行 LF；缺失文件按空内容处理，不报错。
- AI 栏由 `compass_plan(detail)` / `compass_update(detail)` **整段覆盖**写入；UI 只读。
- 备注栏由 UI **整文件覆盖**写入；工具层只读，不写。
- 详情长度不设上限，由 AI 自行控制，插件不拦。
- 读取详情前必须校验 id 形如 `^[A-Za-z0-9-]{1,64}$`，防止路径穿越；非法 id 返回 `E_PATH_INVALID`。
- 读取与复制时拼接顺序：AI 栏 → 用户备注；中间以空行分隔（复制模板见 [philosophy.md](philosophy.md)）。

**父详情跟随**

父任务/需求节点上的 AI 详情是给 AI 读的**滚动汇总**：当前进展、卡点、子任务状态概览。子任务的状态或详情发生变化后，AI 应同步检查并更新父节点的详情（尤其是「验收/优化项挂在验收任务下」这类分组节点）；插件**不自动汇总**（与 §1.4 非目标一致），由 AI 判断哪些父节点需要更新。

### 4.6 baseline.md

基线只回答「需求是什么 + 原话是什么 + 变过几版」，**不存状态**：进度只在任务树（需求节点 `exec_state` + 子任务状态）。

```markdown
# 需求基线
<!-- dsh-compass:baseline-schema 1 -->

## R-001 PPT 矢量转可拖顶点形状

**明面**：把 PPT 里的图变成能拖顶点的形状，原来的静态显示别弄坏
**版本**：
- v1（2026-11-11T14:31:07+08:00｜原话已锁）：
  - 精简：把 PPT 里的图变成能拖顶点的形状
  - 原话（会话 s-8f3a · 2026-11-11T14:30:52+08:00）：「把 PPT 里的图变成能拖顶点的形状，原来的静态显示别弄坏」
- v2（2026-11-11T15:02:10+08:00｜原话已锁）：
  - 精简：同上，并明确「静态显示别弄坏」
  - 原因：用户第 12 轮补充约束
  - 原话（会话 s-9c11 · 2026-11-11T15:01:44+08:00）：「……原来静态显示也不能坏」
```

规则：

- **明面**永远是最新 AI 精简版，不直接抄用户原话。
- **原话逐字保存**：原话必须与用户消息逐字一致，每条原话附会话与消息时间；严禁 AI 转述、改写或「顺手优化」。
- **当前会话原话写入**：当前会话中用户刚说过的原话，允许 AI 通过 `original_text` 传入；插件从**当前会话**用户消息中逐字比对，一致才记 `原话已锁`，不一致返回 `E_ORIGINAL_MISMATCH` 且不写数据。这样既满足「当前上下文已有的信息不再跨会话取证」，又保留保真兜底（AI 无法把转述/改写锁进基线）。转义与注入块剥离由插件完成。
- **跨会话原话**：仍由插件按 `original_refs` 取回（`compass_import` 回填或显式 refs）；该通道只用于「新会话交接不足需溯源」与「跨会话数据修复/审计」，禁止用于重复拉取当前上下文已有的信息。
- **剥离机器注入块**：DSH 会把 `<system-reminder>…</system-reminder>`、运行时上下文快照（`Time sampled while preparing turn …`、`Browser time zone for this request:`、`Elapsed since the preceding …`）、技能清单等以 user 角色注入；两个通道取原话都必须剥掉/排除这些内容，只保留用户真正打出的文字。
- **原话权威来源**：优先取 `session/event` 中 `user/message` 且 `data.source.kind="user"` 的消息正文——`deriveMessages()` 会丢 `source`，无法区分真实用户与机器注入；退化路径才用 deriveMessages 启发式（剥注入 + 排除 runtime-context / 指令基线特征 + 排除超长指令文件）；两条都取不到记「原话待锁」。
- **历史回填原话**：回填需求的 v1 原话由 `compass_import` 从历史会话日志逐字读出（`refs` 指向 preview 结果），AI 不传原话正文；历史 `pointer.session` 指向历史会话、`at` 取消息时间、`turn` 不可靠时留空。
- **原话锁定**：取回成功即记 `原话已锁`；取不回（插件读不到、消息找不到）则记 `原话待锁`，由用户在 UI 粘贴后才锁定（由用户在 UI 粘贴后锁定）。
- **变更用 `compass_change` 追加版本**，不覆盖旧版；每次追加都要重新锁定该版原话。
- 解析约束：一级标题固定 `# 需求基线`；文件头带 `<!-- dsh-compass:baseline-schema N -->`；每个需求以 `## R-<3 位数字> <标题>` 开头；正文含 `**明面**：` 与 `**版本**：`；版本条目形如 `- v<N>（<at>｜原话已锁|原话待锁）：`，其下含 `- 精简：`、可选 `- 原因：`（`compass_change` 的改写原因）与 `- 原话（会话 <id> · <at>）：「<逐字原文>」`（未锁时该行为 `- 原话（待锁）：「」`）。解析失败时 `compass_read(scope=baseline)` 返回 `E_STORE_CORRUPT` 并指出行号。
- **多行原话转义（schema 2，B-44）**：原话可能来自多行文档段（迁移）。基线是行式格式，原话中换行写作字面 `\n`、反斜杠写作 `\\`，解析时按文件头 schema 号还原：`schema >= 2` 反转义、`schema = 1`（旧文件）原样读取；写回时统一升级为 schema 2。迁移的「逐字」以**还原后的文本**为准（与源文件对应行段逐字节一致）。
- `requirement_id` 由 `compass_require` 生成（`R-<3 位>`，从 `R-001` 递增），`compass_change` 只引用已有 id。
- 基线不含状态字段；UI 若需展示需求状态，取任务树中该需求节点的 `exec_state`，不另存一份。

### 4.7 写入协议

1. **单写者**：每个文件同一时刻只有一个写者（工具层写 `tree.json`/`baseline.md`/`<id>.md`；UI 写 `<id>.note.md`/`ui-state.json`）。跨写者的文件不得混写。
2. **读-改-写**：工具每次调用从磁盘读全量 `tree.json` → 内存修改 → 校验 → 写回；不依赖内存缓存跨调用存活。整段「读-改-写」必须在 `Store.run` 内完成，不得拆成多次 `run`。
3. **原子写**：先写同目录临时文件 `<file>.tmp-<pid>-<rand>`，`fsync` 后 `rename` 覆盖目标；失败保留原文件并返回 `E_WRITE_FAILED`。不得直接截断目标文件。
4. **串行队列（进程内）**：host 侧维护 FIFO 队列，同一时刻至多一个写操作；队列长度上限（如 32）超出时拒绝并提示（`E_BUSY`）。
5. **跨进程写锁**：数据目录下 `locks/write.lock`。
   - 获取：`open(..., "wx")` 原子创建，内容 `{pid, hostname, token, acquired_at}`；已存在则按锁文件 mtime 判活（默认 10s 无心跳视为过期），过期锁整份 `rename` 到 `write.lock.stale-<ts>-<rand>` 后重试创建（rename 成功者获得抢占权，避免双抢占）。
   - 心跳：持锁期间每 2s `utimes` 刷新锁文件 mtime；释放时校验 `token` 一致后删除，避免误删被抢占后的新锁。
   - 退避重试至多 5s，超时返回 `E_LOCK_BUSY`（可重试语义，message 说明稍后重试）。
   - 锁只为降低冲突概率；正确性由第 6 条兜底。
6. **乐观版本校验**：`readTree`/`readBaseline` 记录文件 `mtime+size` 版本；`writeTree`/`writeBaseline` 在 rename 前校验版本未变，变化则返回 `E_CONFLICT`。工具层捕获 `E_CONFLICT` 后整段重做（最多 3 次），耗尽则报错；**不得**用「后写覆盖」吞掉他人的更新。
7. **损坏处理**：读取时 JSON 解析失败返回 `E_STORE_CORRUPT`，并提示可用最近的 `.bak` 恢复；**不静默重建**、不丢用户数据。
8. **变更事件日志已废止**：原 `events.jsonl` 备注事件与 `GET /api/compass/changelog` 随全局时间线一并移除（v1.24 废止）。备注保存不再追加事件；已存在的 `events.jsonl` 文件保留在磁盘、不再读写。

### 4.8 schema 版本与迁移

- `meta.json.schema` 与 `tree.json.schema` 均带版本号。
- 读取时：`schema < 当前` ⇒ 先备份（`*.schema-<旧版本>.bak`）再迁移；`schema > 当前` ⇒ 返回 `E_SCHEMA_VERSION`，提示升级插件。
- 迁移在首次读取/`compass_init` 时执行；迁移失败回滚到备份并报错。
- 迁移函数必须可在旧数据上重复执行（幂等）。

### 4.9 UI 状态

| 状态 | 作用域 | 存放 | 写者 | 说明 |
|---|---|---|---|---|
| 当前视图（只看当前/只看在动/完整轨迹） | 全局一份，跨工作区固定 | 插件配置（首选）；退化方案见 | UI | 默认「只看当前」 |
| 展开路径集合 | 按工作区 | `<ws>/ui-state.json` | UI | 只记展开的节点 id 与路径；不记滚动位置 |
| 详情面板打开状态 | 按会话/临时 | 内存 | UI | 不持久化 |

- 「记住展开路径」是**可选项**，默认关闭；开启后按工作区持久化，关闭时清空该工作区记录。
- 视图偏好与展开状态均**不影响**任务数据，删除这些状态不损失任何任务信息。

### 4.10 容量与性能假设

- 任务节点量级：**几百条**（设计目标 ≤ 500）。`tree.json` 在该量级下预计 < 200KB，可整树一次加载。
- 详情文件按需读取；单文件可达数十 KB，不做限制。
- 打开面板首帧 ≤ 200ms（本地文件读取 + 一次渲染）；轮询开销只在面板可见时产生。
- 不为此设计分片、索引或数据库；见 [philosophy.md](philosophy.md) 的「防膨胀」说明。

---


## 5 工具 API

### 5.1 通用约定

**参数与返回**

- 参数一律使用 JSON 对象；字段名 `snake_case`；未列出的字段忽略（但不得静默纠正非法值）。
- 成功：直接返回结果对象（不含信封），便于 AI 直接读取。
- 失败：抛出结构化错误，含 `code`（错误码）、`message`（一句中文，说明怎么了、怎么改）、`details`（可选，含缺失 id 等结构化信息）。具体抛错形态以宿主工具机制为准（SP-1 验证）。

**错误码表**

| 错误码 | 含义 | 触发工具 |
|---|---|---|
| `E_INVALID_ARG` | 参数缺失/类型/取值非法 | 全部 |
| `E_NOT_INITIALIZED` | 工作区未初始化（无 `meta.json`）。**状态而非故障**：`/tree` 返回 HTTP 404 + 该 code 时，客户端必须识别为「暂无数据」空态，不得显示「旧版宿主」 | require/plan/update/read/change/merge、路由 |
| `E_NOT_FOUND` | 未知路由（宿主版本低于客户端预期时的唯一信号）。只有它才被客户端映射为「旧版宿主，缺少该接口」 | 路由层 |
| `E_PARENT_REQUIRED` | 建任务未给 `parent_id`（需求层请用 `compass_require`） | plan |
| `E_ORIGINAL_UNRESOLVED` | 原话取回失败（**warning 级**：写入成功但原话待锁） | require/change |
| `E_ORIGINAL_MISMATCH` | `original_text` 与当前会话用户消息不逐字一致（**错误级**：不写任何数据，提示改用 refs 由插件取回） | require/change |
| `E_DETAIL_PATH_NOT_FOUND` | detail 中识别出的文件路径在磁盘上不存在（**错误级**：整次写入拒绝，`details.missing_paths` 返回缺失清单） | plan/update |
| `E_DETAIL_REQUIRED` | 单节点标记「已执行」时缺少完成说明且无合格旧详情可继承（**错误级**：不写数据） | update |
| `E_BATCH_DETAIL_REQUIRED` | 批量标记「已执行」时存在任务缺少完成说明且无可继承的合格旧详情（**错误级**：整批不写，`details.missing` 返回缺失 id） | update |
| `E_DETAIL_CONTENT_INVALID` | 完成说明不满足内容标准：缺段落，或标签不在行首/段内容为空（修改/构建型缺「核心文件/契约/避坑指南」，查询/调研型缺「查询结论/数据来源/后续建议」）（**错误级**：整次写入拒绝） | update |
| `E_REQUIREMENT_DETAIL_REQUIRED` | 需求即将聚合为「已执行」但需求详情缺少「验收范围 / 完成结论 / 遗留风险」（**错误级**：写树前拒绝，整次不落盘） | update / 写树动作 |
| `E_ANCESTOR_DETAIL_REQUIRED` | 写节点详情（含完成说明）时，其祖先链（父任务 / 父级的父级 / 需求）缺汇总详情或汇总缺段（**错误级**：整次不落盘；`details.missing_ancestors` 给出缺失 id） | update |
| `E_WORKSPACE_MISMATCH` | `meta.original_path` 与当前工作区不一致（hash 冲突） | 全部 |
| `E_PARENT_NOT_FOUND` | `parent_id` 不存在 | plan |
| `E_SIBLING_NOT_FOUND` | `after`/`before` 指定的兄弟节点不存在，或不在同一父节点下 | plan/import |
| `E_POSITION_CONFLICT` | `after` 与 `before` 同时传（互斥） | plan/import |
| `E_TASK_NOT_FOUND` | `task_ids` / `source_id` / `target_id` 含不存在 id | update/merge/read(detail) |
| `E_POINTER_NOTE_REQUIRED` | 状态/裁决/合并变更未带非空 `pointer_note` | update/merge |
| `E_INVALID_TRANSITION` | 状态转移不在 §6.2 矩阵内 | update |
| `E_SUBTREE_INCOMPLETE` | 废弃/替代未覆盖整棵子树；`details.missing` 返回缺失 id | update |
| `E_DEAD_REASON_REQUIRED` | 落 `已废弃`/`已替代` 未给 `dead_reason` | update |
| `E_TRASH_NOT_FOUND` | 还原/彻底删除的目标不在回收站里（或父节点仍在回收站，`details.trashed_ancestor` 给出祖先）；AI 对回收站节点写入也用它 | 路由 discard/restore/purge、update/plan/move/merge/change |
| `E_PURGE_FORBIDDEN` | 禁止彻底删除：需求层（基线原话与追溯链是审计资产），或被其它节点 `merged_into` 引用（会断链） | 路由 purge |
| `E_SELF_MERGE` | `source_id === target_id` | merge |
| `E_REQUIREMENT_NOT_FOUND` | `requirement_id` 不存在（新建需求请用 `compass_require`） | change |
| `E_PATH_INVALID` | 非法 task id（路径穿越风险）/非法工作区名 | read(detail)/init |
| `E_SCHEMA_VERSION` | 数据 schema 高于当前插件支持 | 全部读取 |
| `E_STORE_CORRUPT` | 存储文件解析失败/结构非法 | 全部读取 |
| `E_WRITE_FAILED` | 原子写失败（磁盘/权限） | 全部写入 |
| `E_BUSY` | 写队列超限 | 全部写入 |
| `E_LOCK_BUSY` | 跨进程写锁 5s 内未取得（可重试：稍后再调） | 全部写入 |
| `E_CONFLICT` | 写回前发现目标文件已被其它写者改动（自动重试耗尽后的可见错误） | 全部写入 |
| `E_MIGRATE_SOURCE` | 迁移源文件不存在/不可读/超过 1MB | migrate |
| `E_MIGRATE_REF` | 迁移 `ref` 行号段非法/越界/与 preview 不一致 | migrate |
| `E_MIGRATE_ITEM_INVALID` | 迁移 `items` 字段非法（type/parent/terminal 约束等） | migrate |
| `E_MIGRATE_ARCHIVE` | 迁移成功后原文件归档改名失败（数据已导入，返回改名错误供人工处理） | migrate |

**报错文案标准（v0.1.5，硬要求：报错本身就是下一步）**

规则区块不可能写全所有格式细节，所以**会拦下写入的错误必须让 AI 只读报错就能改对**。每条这类错误必须给齐四要素：

1. **缺什么**：缺哪一段 / 缺哪个祖先 id / 哪条路径不存在 / 哪个子节点没覆盖。
2. **正确格式**：例如「每段单独占一行、标签在行首、标签后用『：』、段内容非空」。
3. **可照抄的示例**：带真实 id 的一段文本（不是「…」占位就完事，要能直接改）。
4. **下一步**：点名工具与参数（例：在同一次 `compass_update` 的 `details` 里补 `{"R-001":"…"}`），并说明是否必须同批。

另外必须区分两类失败：**「完全没写」**与**「写了但格式不对」**。后者只报「缺少」会让 AI 反复加内容、永远过不了，必须明确说「标签没有单独位于行首」。

兜底是否成立由闭环测试保证：`test/error-feedback-loop.test.js` 逐条模拟「AI 写错 → 只读报错 → 按报错改一次 → 成功」，覆盖完成说明格式/缺段/两套标准、祖先链、需求汇总（回填路径）、批量完成说明、pointer_note、dead_reason、子树覆盖、不存在路径共 15 个场景；改文案后该测试必须保持通过。

**简短与一次报全（v1.36）**

- **简短**：格式说明一行带过（`正确格式：A / B / C 每段单独占一行、标签在行首、内容非空；例如：…`），下一步一行点名工具与参数；不写等价的长解释。
- **一次报全**：一次 `compass_update` 若同时存在多项问题（路径 / 完成说明格式 / 缺少完成说明 / 祖先汇总 / 需求汇总），只抛**一条**错误——以第一个问题的错误码为准，消息里追加「另有 N 项问题」逐条列出，`details.violations` 给出全部条目。这样 AI 一轮改完，不再逐轮试错（典型 3 轮失败压到 1 轮）；只有单项问题时错误码与文案与旧版完全一致。
- 其余「只陈述事实」的错误也要带下一步：`E_TASK_NOT_FOUND` / `E_PARENT_NOT_FOUND` / `E_SIBLING_NOT_FOUND` 提示先 `compass_read(scope=tree)` 核对 id；`E_ORIGINAL_MISMATCH` 提示改用 `original_refs` 或逐字复制；`E_INVALID_TRANSITION` 列出「当前状态允许的目标」。

**上下文（session / at / turn / 工作区根）**

- 工具必须能定位「当前工作区根目录」，否则 `compass_init`/`compass_read` 无法工作。
- `session`：插件从宿主上下文**自动填充**，不得由 AI 传入或编造（验证见 SP-1）。
- `at`：插件在追加 pointer 时写入**标准时间戳**（ISO-8601，含时区），不依赖 AI 提供。
- `turn`：三级来源——① host facet 订阅 `session/event` 的 `turn/start`（权威）；② 插件在轮次中途加载时，由宿主读**当前会话日志**还原当前轮（`turn/start`/`turn/end` 同源编号）；③ 都取不到留空。**禁止**用「用户消息条数」估计轮次（DSH 会以 user 角色注入大量伪消息，计数会虚高）。该字段可选，不存在「由 AI 填」的口子（来源见 §6.4）。
- AI 若要在追溯里表达「第 31 轮」，写进 `pointer_note` 的自由文本（如「主会话第 31 轮拍板」）；该文本不承担权威性，权威时间以 `at` 为准。

**幂等性**

| 工具 | 幂等性 |
|---|---|
| `compass_init` | 幂等：重复调用不重建、不覆盖既有数据，返回值标明 `created: false` |
| `compass_require` | 非幂等：每次调用新建一条需求并写基线 v1 |
| `compass_plan` | 非幂等：每次调用都新建节点；`after`/`before` 只影响插入位置 |
| `compass_update` | 目标状态与当前一致时视为成功（不追加空 note），但未带 `pointer_note` 的状态变更仍拒绝 |
| `compass_change` | 非幂等：每次调用追加一个新版本 |
| `compass_merge` | 重复同一对 source→target 视为幂等成功（不重复挪数据；`pointers` 追加一条说明） |
| `compass_read` | 纯读 |
| `compass_status` | 纯读 |
| `compass_move` | 同父同位置重复移动视为成功（不追加空 note）；ID 不变 |
| `compass_import` | 幂等：重复 apply 按 `(parent_id, title)` 去重，已存在返回 existing id，不重复建节点 |

### 5.2 compass_init

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `workspace_name` | string | 否 | 覆盖目录展示名；缺省取工作区目录名 |
| `root_path` | string | 否 | 覆盖工作区根；缺省取当前会话工作区根 |

- **行为**：解析并规范化路径 → 计算 hash → 创建目录与 `meta.json`、空 `tree.json`（`{"schema":1,"root":{"id":"ROOT","kind":"project","children":[]}}`）、空 `baseline.md`（带 schema 注释）→ 安装/升级全局规则区块（§7.3）。
- **幂等**：目录与 `meta.json` 已存在时：路径一致 ⇒ 返回 `created:false`，仅做规则区块升级检查；路径不一致 ⇒ `E_WORKSPACE_MISMATCH`。
- **返回**：`{ "workspace_id": "<目录名>", "data_dir": "<绝对路径>", "created": true|false, "rule_block": "installed"|"updated"|"unchanged" }`。
- **错误**：`E_INVALID_ARG`（工作区名非法）、`E_PATH_INVALID`、`E_WRITE_FAILED`。
- 若规则区块写入失败（权限等），**不得**让初始化失败：`rule_block` 返回 `"failed"`，并附带可复制的规则文本。

### 5.3 compass_require

新建一条需求（需求层节点）并写入基线 v1；原话支持 AI 传入（当前会话逐字校验）或由插件按 refs 取回。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `title` | string | 是 | 规范名，非空、单行 |
| `human_line` | string | 是 | 一句话人话，非空、单行 |
| `surface` | string | 是 | 基线「明面」：AI 精简后的一句话 |
| `original_text` | string | 否 | **v1.24 新增**：当前会话中用户刚说过的原话（逐字）。插件与当前会话用户消息逐字比对，一致才锁定；不一致 ⇒ `E_ORIGINAL_MISMATCH`（不写数据）。与 `original_refs` 互斥，同时传 ⇒ `E_INVALID_ARG` |
| `original_refs` | array \| string | 否 | 跨会话原话来源：`[{"session":"s-xxx","turn":3}]` 或 `"current"`；缺省等价 `"current"`。仅用于新会话溯源/跨会话修复（§5.9 边界） |
| `pointer_note` | string | 否 | 建需求时的一句话；缺省「建需求」 |

- **行为**：生成 `R-<n>` 挂到 `root.children` 末尾 → 写基线条目（明面 + v1 版本）→ 原话：传 `original_text` 则做当前会话逐字校验（通过记 `原话已锁`，附匹配消息的会话与时间）；否则按 `original_refs` 从会话记录**逐字**取回（优先 `session/event` 的 `source.kind="user"` 消息；退化才剥注入，见 §4.6）：成功记 `原话已锁`，失败记 `原话待锁`（原话留空）。
- **返回**：`{ "requirement_id": "R-002", "version": "v1", "original_locked": true|false, "warnings": [...] }`；v1.29 起与板上活跃节点机械查重，命中返回 `POSSIBLE_DUPLICATE` 候选（只提示、不阻断）。
- **约束**：AI 只能在用户确认需求后调用（插件不做语义校验）；`original_text` 必须逐字，**不得转述或改写**——插件逐字校验会拒绝不一致内容；跨会话原话不得由 AI 传入。
- **错误**：`E_INVALID_ARG`、`E_NOT_INITIALIZED`、`E_WRITE_FAILED`、`E_ORIGINAL_MISMATCH`（错误级）、`E_ORIGINAL_UNRESOLVED`（warning，写入仍成功）。

### 5.4 compass_plan

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `parent_id` | string | 是 | 父节点 id：`R-<n>`（需求）或任务 id；**不再接受 `null`**，建需求请用 `compass_require` |
| `title` | string | 是 | 规范名，非空、单行 |
| `human_line` | string | 是 | 一句话人话，非空、单行 |
| `detail` | string | 否 | AI 栏初始内容（整段写入 `<id>.md`） |
| `after` | string | 否 | 插到同一父节点下该兄弟节点**之后**；与 `before` 互斥 |
| `before` | string | 否 | 插到同一父节点下该兄弟节点**之前**；与 `after` 互斥 |
| `pointer_note` | string | 否 | 建节点时的一句话；缺省写「建任务」 |

- **行为**：按 ID 规则生成 id → 定位插入位置（`after` → 该兄弟之后；`before` → 该兄弟之前；都不传 → 末尾）→ `parent.children.splice(index, 0, newNode)` → 写 `tree.json` → 有 `detail` 时写 `<id>.md`。
- **detail 路径校验**：写 `<id>.md` 前机械识别其中的文件路径并用 `fs.existsSync()` 校验（相对路径按工作区根解析）；任一不存在 ⇒ `E_DETAIL_PATH_NOT_FOUND`，本次调用**不写任何数据**（节点也不建）。
- **约束**：`parent_id` 缺失/为空 ⇒ `E_PARENT_REQUIRED`（提示改用 `compass_require` 建需求）；父节点不存在 ⇒ `E_PARENT_NOT_FOUND`，**不静默创建**；`after` 与 `before` 同时传 ⇒ `E_POSITION_CONFLICT`；兄弟不存在或不在 `parent` 下 ⇒ `E_SIBLING_NOT_FOUND`（**不静默退化为末尾**）。调用时机由 AI 判断（仅在用户确认开工后调用，插件不做语义校验）。
- **返回**：`{ "task_id": "<新 id>", "warnings": [...] }`；v1.29 起建任务时与板上活跃节点机械查重，命中返回 `POSSIBLE_DUPLICATE` 候选（只提示、不阻断）。
- **说明**：插入位置只影响 `children` 顺序；`id` 序号只代表创建顺序、不声明位置（§4.4 /）。

### 5.5 compass_update

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `task_ids` | string[] | 是 | 待更新节点（任务或需求）；批量共享同一 payload；长度 ≥ 1 |
| `exec_state` | enum | 否 | `未开始` / `进行中` / `已执行` |
| `verdict_state` | enum | 否 | `待裁决` / `冲突` / `已废弃` / `已替代` / `已确认继续` |
| `dead_reason` | string | 否 | 落废弃/替代时必填 |
| `detail` | string | 否 | 整段覆盖 `<id>.md`；**仅作用于单个节点**；标记已执行时作为完成说明校验内容标准 |
| `details` | object | 否 | 双用途：①本次标记完成的任务 → 完成说明 `{ "<task-id>": "说明" \| {kind:"build"\|"research", text} }`（整段替换详情）；②本次更新节点的**祖先链** → 汇总 `{ "<祖先id>": "验收范围…/完成结论…/遗留风险…" }`。key 只能是「本次 task_ids」或「本次更新节点的祖先」；可与 `detail` 同传 |
| `pointer_note` | string | 否 | 追溯链的一句话；状态/裁决变更时**必填** |

- **patch 语义**：只改传入字段，未传字段保持原值；插件内部读-改-写，AI 不感知并发，也不需要「先读最新」。
- **批量共享 payload**：`task_ids` + 一组共享字段值；用于「废弃父节点批量标子树状态」。只做共享 payload，不做 per-id payload，不做批量 detail。整批**原子生效**：任一校验失败则整批不写。
- **pointer 追加**：每个受影响节点各追加一条 `{session, at, turn?, note}`；`session`/`at` 由插件填，`turn` 可得才填，`note` 取同一 `pointer_note`。
- **需求节点**：`task_ids` 可包含需求节点（写详情、改裁决）；需求层 `exec_state` **由插件按子任务机械聚合**，AI 传入 ⇒ `E_INVALID_ARG`（§6.7）；废弃/替代需求时 `task_ids` 必须覆盖该需求整棵子树。
- **批量「随父废弃」例外**：同一批 `task_ids` 中，作为被废弃/替代节点后代的节点，允许从 `null` 直接落 `已废弃`/`已替代`（视为随父处置，豁免单节点转移矩阵）；`dead_reason` 与整棵子树覆盖仍必须满足。
- **校验（按序）**：
  1. 存在性：所有 id 必须存在，否则 `E_TASK_NOT_FOUND`（返回缺失 id）。
  2. 至少一个可写字段（`exec_state`/`verdict_state`/`dead_reason`/`detail`）。
  3. 状态或裁决变更 ⇒ `pointer_note` 非空，否则 `E_POINTER_NOTE_REQUIRED`。
  4. 转移合法性：按 §6.2 校验，非法 ⇒ `E_INVALID_TRANSITION`。
  5. 落 `已废弃`/`已替代`：`dead_reason` 非空（否则 `E_DEAD_REASON_REQUIRED`）；`task_ids` 必须覆盖**该节点整棵子树**（含自身与全部后代，含已废弃/已替代节点），否则 `E_SUBTREE_INCOMPLETE` 并返回 `details.missing`。
  6. `verdict_state = 已确认继续`：接受为输入，**落板写回 `null`**，`pointer_note` 必填（§6.6）。
  7. `dead_reason` 只能在落废弃/替代时给出，或随复活清空。
  8. **detail 路径存在性**：传 `detail` 时，机械识别其中的文件路径并 `fs.existsSync()` 校验（相对路径按工作区根解析）；任一不存在 ⇒ `E_DETAIL_PATH_NOT_FOUND`（`details.missing_paths` 给出清单），**整次写入拒绝**（状态/裁决/详情均不落盘）。
9. **完成说明（标记已执行时）**：单节点传 `detail`、批量传 `details`；每个任务要么有新完成说明，要么可继承**已满足内容标准的旧详情**，否则 `E_BATCH_DETAIL_REQUIRED` / `E_DETAIL_REQUIRED`。
10. **完成说明内容标准（结构化段落）**：三段必须**各起一行、标签在行首、段内容非空**（只把标签写进句子里不算）。修改/构建型：核心文件 / 契约（或 契约/文档）/ 避坑指南，且路径必须真实存在；查询/调研型：查询结论 / 数据来源 / 后续建议，允许无路径并跳过存在性校验；未声明 kind 时按两套标准自动识别。缺段 ⇒ `E_DETAIL_CONTENT_INVALID`。
11. **整条祖先链（v1.31）**：本次写详情的节点（`detail` 或完成说明；**标记已执行即使继承旧详情也算**）必须在同一批 `details` 里给**全部祖先**写汇总（summary 标准，见 §5.15）；缺任一祖先 ⇒ `E_ANCESTOR_DETAIL_REQUIRED`，整次不写。
12. **需求完成汇总（v1.31）**：需求将因本批完成而聚合为「已执行」时，需求详情必须已满足 summary 标准，否则 `E_REQUIREMENT_DETAIL_REQUIRED`（update 在写盘前用内存副本预检，保证整批原子）。
13. `details` 键必须是「本次 task_ids」或「本次更新节点的祖先」，否则 `E_INVALID_ARG`；`details` 若含某个 task_id 但不处于「已执行」批次，则该键必须是该节点的祖先（即只能作为汇总），否则 `E_INVALID_ARG`。
14. **幂等重标**：已处于「已执行」的节点重复标注不视为状态变更，不强制重写完成说明（只校验本次真正转为已执行的节点）。
- **返回**：`{ "updated": [...], "rollups": [...], "verdict_normalized": [...], "unchanged": [...], "warnings": [...] }`（`updated` 含一并更新的祖先；`rollups` 列出本次写入的祖先链汇总 id；`verdict_normalized` 列出被落板归零的「已确认继续」节点；标记完成/废弃时机械查重，命中返回 `POSSIBLE_DUPLICATE` 候选，只提示不阻断）。
- **detail 报错文案**：

```text
[Error] 详情写入被拒绝。
原因：检测到详情内容中包含不存在的文件路径 "src/api/user.ts"。
建议操作：请使用终端命令或文件工具核实当前工作区的真实文件结构，并使用真实的绝对路径或相对路径重新提交。严禁捏造路径。
```
- **示例（批量废弃需求整棵子树）**：

```json
{
  "task_ids": ["R-002", "R-002-T-1", "R-002-T-1-T-1", "R-002-T-2"],
  "verdict_state": "已废弃",
  "dead_reason": "用户第 31 轮拍板：该需求整体改由 R-003 覆盖",
  "pointer_note": "主会话第 31 轮拍板废弃 R-002 整棵子树，原因见 dead_reason"
}
```

### 5.6 compass_read

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `scope` | string | 是 | `tree` / `tree-lite` / `detail:<id>` / `baseline` |

| scope | 返回 |
|---|---|
| `tree` | 完整 `tree.json` 内容（含隐式 `ROOT`） |
| `tree-lite` | 节点数组，每项只含 `id / kind / title / human_line / exec_state / verdict_state`；**不带** `pointers`、**不带**详情。层级关系以 id 前缀表达，不重复输出父链 |
| `detail:<id>` | `{ "id", "detail": "<AI 栏原文>", "note": "<备注原文>" }`；缺失文件对应字段为空串 |
| `baseline` | `{ "raw": "<baseline.md 原文>", "requirements": [{ "id", "title", "surface", "versions": [{ "version", "at", "original", "original_lock", "summary" }] }] }` |

- `tree-lite` 的定位是**省 AI 上下文**，不是防体积；`kind` 让 AI 分清需求层与任务层。
- 读取不做权限过滤：新会话 AI 可读任意节点（插件不限读取范围）。

### 5.7 compass_change

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `requirement_id` | string | 是 | 已有需求 id，如 `R-001` |
| `new_text` | string | 是 | 新的「明面」一句人话 |
| `reason` | string | 是 | 为什么改（一句话） |
| `original_text` | string | 否 | **v1.24 新增**：当前会话中用户刚说过的原话（逐字），校验规则同 `compass_require`；与 `original_refs` 互斥 |
| `original_refs` | array \| string | 否 | 跨会话本版原话来源，同 `compass_require`；缺省 `"current"` |

- **行为**：在 `baseline.md` 对应需求下**追加**一个版本（`vN`，N = 现有最大版本 +1），记录 `new_text`、`reason` 与逐字原话（传 `original_text` 时先做当前会话逐字校验；否则按 refs 取回；取回失败记原话待锁）。
- **返回**：`{ "appended": "v3", "original_locked": true|false }`。
- **不输出影响提示**：影响分析由 AI 自行读 `tree-lite` 判断。
- **约束**：只对已存在的 `requirement_id` 生效（否则 `E_REQUIREMENT_NOT_FOUND`）；`original_text` 必须逐字，不一致 ⇒ `E_ORIGINAL_MISMATCH`（不写数据）；跨会话原话不得由 AI 传入。

### 5.8 compass_merge

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `source_id` | string | 是 | 被合并节点 |
| `target_id` | string | 是 | 合并目标节点（允许跨需求） |
| `pointer_note` | string | 是 | 合并原因（一句话） |

- **行为**：只写 `source.merged_into = target_id` + 追加追溯链；**不挪子节点、不删数据**；UI 归并显示。
- **校验**：两 id 均存在（否则 `E_TASK_NOT_FOUND`）；`source_id !== target_id`（否则 `E_SELF_MERGE`）；`pointer_note` 非空（否则 `E_POINTER_NOTE_REQUIRED`）。
- **返回**：`{ "merged_into": "<target_id>" }`。

### 5.9 compass_import

**职责**：把插件安装前的历史会话内容回填成板面记录，保证原话逐字可追溯。语义判断仍归 AI（回填哪些需求/任务、挂在哪、状态如何，由 AI 决定）。

**模式一：`preview`（只读）**

- 参数：`session_ids?`（省略 = 当前工作区全部历史会话）、`limit?`（默认 200 条，上限 500）。
- 返回：`{ sessions: [{ session, cwd, messages: [{ index, at, turn?, text }] }] }`；`index` 为该会话内用户消息序号（1 起），`text` 为逐字原文。
- 约束：只读历史会话日志；不写任何数据。

**模式二：`apply`（写板）**

- 参数：`items: [{ type: "requirement"|"task", parent_id?, title, human_line, surface?, exec_state?, verdict_state?, dead_reason?, detail?, refs: [{session, index}], note?, after?, before? }]`，最多 50 项。`after`/`before` 仅 `type=task` 允许，语义与校验同 §5.4（回填按历史顺序落位）。
- `refs` 必须来自 `preview` 返回且真实存在；插件按 ref 重新从日志读原文，**不接受 AI 传入的原话正文**。
- `type=requirement`：建需求 + 基线 v1（原话 = `refs[0]` 的逐字文本，`原话已锁`），`pointer` = `{session: ref.session, at: ref.at, note: "历史回填：" + note}`。
- `type=task`：`parent_id` 必填；建任务，`pointer` 同上。**回填 `exec_state=已执行` 的节点必须自带合格完成说明**（`items[].detail`，内容标准同 §5.15，跨工作区可见跳过路径存在性校验），否则 `E_BATCH_DETAIL_REQUIRED`；回填导致需求聚合为「已执行」时，需求 item 的 `detail` 必须已含完成汇总（`E_REQUIREMENT_DETAIL_REQUIRED`）。
- 去重：`(parent_id, title)` 已存在 → 跳过并返回 `existing`（幂等）。
- 返回：`{ created: [{id, type, refs}], existed: [{id, title}], warnings: [] }`。

**错误码**：`E_HISTORY_NOT_FOUND`（会话不存在/日志不可读）、`E_HISTORY_REF_INVALID`（ref 不在 preview 结果或越界）、`E_IMPORT_LIMIT`（超过 50 项）、`E_IMPORT_ITEM_INVALID`（item 结构非法）。

**与其它工具的关系**：不改动已有七个工具行为；`compass_import` 仅用于"回填历史"，日常仍用 `require` / `plan` / `update`。

**使用边界**：`compass_import`（含 `preview`）是**跨会话历史扫描**，成本高，只允许两种场景：

1. **新会话 + 交接不足**：当前处于新会话，交接文档中的信息不足以支撑判断，需要向前溯源；
2. **跨会话数据修复/审计**：修复历史数据错误或审计原话保真（执行前须向用户说明用途与范围）。

- **禁止**：当前会话上下文中已完全存在用户诉求/原话等信息时，不得再用 `compass_import` 重新拉取；直接使用当前上下文（原话走 `original_text` 逐字校验写入）。
- 违反边界的调用视为过度取证，属于流程缺陷（与数据缺陷同等级记录）。

### 5.10 compass_status

**职责**：只读自查工具。把「板面是否新鲜」变成机械计数，供 AI 每轮结束前自查、供 UI 显示提醒；不做语义判断、不写任何文件。

**参数**：无（工作区/会话/轮次由宿主注入）。

**返回**：

| 字段 | 说明 |
|---|---|
| `board_updated_at` | `tree.json` 最后写入时间（ISO）；板面未初始化时为 `null` |
| `current_turn` | 当前轮次（平台给得出才填，否则 `null`） |
| `turns_since_board_update` | 本会话在板面最后写入**之后**又开始的轮次数（插件实例启动后才开始计数；启动前的历史轮次计 0，由 `note` 说明）。**含纯问答/纯阅读轮，仅作参考** |
| `turns_with_activity_since_board_update` | 同一窗口内**有板面活动**（≥1 次板面活动工具调用）的轮次数，按轮去重；纯问答/纯阅读轮不计（v1.38 / B-64） |
| `tool_calls_since_board_update` | 同一窗口内的**板面活动**工具调用次数（只读工具不计，v1.38 改口径）；**不含 `compass_status` 自身调用**，避免自计数 |
| `suggest` | `"self_check"`（活动轮 > 0）/ `"fresh"`（无活动轮） |
| `health` | 板面健康自检（机械事实，不判断语义）：`{duplicate_pairs:[{a,b,score}], open_task_count, threshold, missing_detail:{tasks,tasks_total,requirements,requirements_total}, stale_chains:{count,items}}`；未初始化时 `null` |
| `note` | 口径说明（含「启动前轮次未计入」限制、两个轮次字段的口径差异）与 health 说明 |

**约束**：只读（`tree` 的 mtime 与 `session/event` 的轮次/工具调用计数）；不改变轮询、不写文件。

**板面活动工具**（机械分类，只用于「是否有活动」信号，不评价语义）：`read`、`grep`、`glob`、`web_search`、`web_fetch`、`compass_status`、`compass_read`、`ask_user_question`、`todo_write`、`list_agents`、`job_output`、`job_list` 不计；**未列出的工具一律按活动计**（保守，宁可多提醒）。该清单变更视为契约变更。

### 5.11 compass_move

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `source_id` | string | 是 | 要移动的节点 id（任务/步骤；需求只能挂根下，不可移动） |
| `parent_id` | string | 是 | 新父节点 id（需求或任务；不能是项目根） |
| `after` / `before` | string | 否 | 新父节点下的位置（同父兄弟 id，语义与 §5.4 相同，互斥） |
| `pointer_note` | string | 否 | 缺省「移动节点」；追加到追溯链 |

- **行为**：从原父节点摘下 → 按新父节点定位插入（缺省末尾）→ 追加追溯链 → 写 `tree.json`。**ID 不变**（：id 是身份不是位置）。
- **约束**：source 不存在 ⇒ `E_TASK_NOT_FOUND`；parent 不存在/是项目根 ⇒ `E_PARENT_NOT_FOUND` / `E_INVALID_ARG`；source 是需求或项目 ⇒ `E_INVALID_ARG`；**不能移进自己的子树**（成环）⇒ `E_INVALID_ARG`（details 给 source/parent）；`after`/`before` 校验同 §5.4。
- **返回**：`{ "moved": "<id>", "from": "<旧父 id>", "to": "<新父 id>" }`。
- **幂等**：同父同位置重复移动视为成功，不追加空 note。
- **ID 全局唯一**：移动后 id 与其父不再有前缀关系（id 是身份不是位置）；新建节点生成 id 时必须基于全树已有 id 去重，跳过被移动节点占用的旧序号。

### 5.12 校验规则汇总

| # | 规则 | 强度 | 错误 |
|---|---|---|---|
| V1 | `task_ids` 全部存在 | 硬 | `E_TASK_NOT_FOUND` |
| V2 | `parent_id` 存在且非空（需求层用 `compass_require`） | 硬 | `E_PARENT_REQUIRED` / `E_PARENT_NOT_FOUND` |
| V3 | 状态/裁决/合并变更必带 `pointer_note` | 硬 | `E_POINTER_NOTE_REQUIRED` |
| V4 | 转移必须在 §6.2 矩阵内 | 硬 | `E_INVALID_TRANSITION` |
| V5 | 废弃/替代覆盖整棵子树 | 硬 | `E_SUBTREE_INCOMPLETE` |
| V6 | 废弃/替代必有 `dead_reason` | 硬 | `E_DEAD_REASON_REQUIRED` |
| V7 | `task_ids` 非空；`detail` 仅单节点 | 硬 | `E_INVALID_ARG` |
| V8 | 批量更新原子生效 | 硬 | 任一失败整批不写 |
| V9 | id / 工作区名格式合法 | 硬 | `E_PATH_INVALID` |
| V10 | human_line 单行、非空 | 软（提示） | 不拒绝，返回 warning |
| V11 | 父任务内容变更须在 note 写明子树是否受影响 | 规则层（AI 自查） | 程序不校验（§6.5） |
| V12 | 节点 `kind` 与层级合法（requirement 只挂 root；task 只挂 requirement/task） | 硬 | `E_INVALID_ARG` |
| V13 | `after`/`before` 互斥；兄弟节点存在且在同一父节点下 | 硬 | `E_POSITION_CONFLICT` / `E_SIBLING_NOT_FOUND` |
| V14 | 标记已执行必须有合格完成说明（新写或继承合格旧详情） | 硬 | `E_BATCH_DETAIL_REQUIRED` / `E_DETAIL_REQUIRED` |
| V15 | 完成说明/汇总按结构化段落校验（行首标签 + 段内容非空） | 硬 | `E_DETAIL_CONTENT_INVALID` |
| V16 | 写详情必须同批更新整条祖先链汇总 | 硬 | `E_ANCESTOR_DETAIL_REQUIRED` |
| V17 | 需求聚合为已执行前必须有需求完成汇总 | 硬 | `E_REQUIREMENT_DETAIL_REQUIRED` |
| V18 | 回填「已执行」节点必须自带合格完成说明 | 硬 | `E_BATCH_DETAIL_REQUIRED` |

> V10 的「软校验」是本方案「只做格式与完整性校验」的边界：插件可以提示，但不替 AI 决定内容。

### 5.13 工具与文件映射

| 工具 | `meta.json` | `tree.json` | `details/*.md` | `details/*.note.md` | `baseline.md` | 规则区块 |
|---|---|---|---|---|---|---|
| `compass_init` | 写 | 建空 | — | — | 建空 | 写 |
| `compass_require` | — | 写 | — | — | 写 | — |
| `compass_plan` | — | 写 | 写（可选） | — | — | — |
| `compass_update` | — | 写 | 写（可选） | — | — | — |
| `compass_read` | 读 | 读 | 读 | 读 | 读 | — |
| `compass_change` | — | — | — | — | 写 | — |
| `compass_merge` | — | 写 | — | — | — | — |
| `compass_import` | — | 写 | 写（可选） | — | 写（requirement） | — |
| `compass_status` | — | 读 | — | — | — | — |
| `compass_move` | — | 写 | — | — | — | — |
| `compass_migrate` | — | 写 | 写（可选） | — | 写（requirement） | — |
| UI 备注编辑 | — | — | — | 写 | — | — |
| UI 复制 / 轮询 | 读 | 读 | 读 | 读 | 读 | — |
| UI 导出 / 导入 | 读写（导入） | 读写（导入） | 读写（导入） | 读写（导入） | 读写（导入） | — |
| UI 本机数据列表（设置页） | 读 | 读 | 读 | 读 | 读 | — |
| UI 文件存在性检测 | 读 | 读 | 读 | 读 | 读 | — |


---

### 5.14 compass_migrate（V3 迁移）

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| mode | string | 是 | `preview` / `apply` |
| path | string | 均需 | 旧 `status.md` 绝对路径（预览与导入必须同一文件；apply 时校验与 preview 记录的 mtime 一致，变了要求重新 preview） |
| file_mtime | string | apply 建议 | preview 返回的 `file_mtime`；不一致 ⇒ `E_MIGRATE_REF`（要求重新 preview） |
| archive | boolean | 否 | 成功后归档源文件（默认 true） |
| items | array | apply | `[{type:"requirement"|"task", parent_id?, title, human_line, surface?, exec_state?, verdict_state?, dead_reason?, detail?, ref:"Lx-Ly", note?, after?, before?}]` |

- **preview**：只读扫描（上限 1MB），按 Markdown 结构产出候选，不修改任何数据：
  - 标题 → `headings` 候选（标题行本身可作基线「最初说法」的 ref）+ 层级 `heading_path`；列表项 / 复选框 → `items` 候选条目；每项返回 `{ref:"Lx-Ly", text(截断), kind_hint, heading_path}`；
  - `kind_hint` 为**机械关键词提示**（插件不判断语义）：`done` / `doing` / `next` / `dead` / `other`；
  - 返回 `{mode:"preview", source, file_mtime, items:[...], headings:[...], hint}`。
- **apply**：`ref` 必须来自 preview 的 `items` 或 `headings` 且行号段在文件内；插件**逐字**读取该段原文作为需求 v1 原话（§4.6），pointer 为 `{session:"file:<path>#Lx-Ly", at:文件 mtime, note:"迁移：<note|title>"}`；`human_line`/`surface` 由 AI 提供；节点按 items 顺序建（需求在根、任务挂 `parent_id`，支持 after/before 定位）。
- 整段在 `Store.run` 内（B-39）；失败不留半套数据。
- 成功且 `archive !== false` 时原文件改名为 `status-archive-<YYYY-MM-DD>.md`（同目录、不覆盖：重名追加 `-2`…），返回 `{archived_to}`；改名失败返回 `E_MIGRATE_ARCHIVE`（数据已导入，不改回）。
- 幂等：按 `(parent_id, title)` 去重，已存在返回 existing（与 `compass_import` 一致）。
- 迁移后唯一需要人工校验的是：`baseline.md` 的「最初说法」是否正确。


---


### 5.15 完成说明与祖先链校验

**内容标准（结构化段落）**

| kind | 适用 | 段落（各起一行、标签在行首、段内容非空） |
|---|---|---|
| build | 本次标记完成的修改 / 构建型任务 | 核心文件 / 契约（或 契约/文档）/ 避坑指南；路径必须真实存在 |
| research | 本次标记完成的查询 / 调研型任务 | 查询结论 / 数据来源 / 后续建议；允许无路径（跨工作区 import 跳过路径校验） |
| summary | 祖先链汇总：需求、父任务、父级的父级… | 验收范围 / 完成结论 / 遗留风险 |

**硬门**

1. 标记「已执行」：新写完成说明或继承已满足标准的旧详情；幂等重标（状态未变化）不强制重写。
2. 本次写详情的节点（含「标记已执行」即便继承旧详情）⇒ 其**整条祖先链**必须在同批 `details` 里给汇总；缺任一祖先 ⇒ `E_ANCESTOR_DETAIL_REQUIRED`（不写任何数据）。
3. 需求即将聚合为「已执行」⇒ 需求详情必须已满足 summary 标准；否则 `E_REQUIREMENT_DETAIL_REQUIRED`。
4. `update` 返回 `rollups`（本次写入的祖先链汇总 id），`updated` 包含祖先。
5. **「继承旧详情」不豁免祖先链（v0.1.1 起由代码强制）**：标记「已执行」但本次没有写详情（继承合格旧详情）同样视为一次完成动作，祖先链汇总必须同批提供，否则 `E_ANCESTOR_DETAIL_REQUIRED`；批量逐任务同样适用。避免「继承」成为绕过父链汇总的后门。

**存量自检（`compass_status.health`）**

| 字段 | 机械口径 | 用途 |
|---|---|---|
| `missing_detail.tasks` / `.requirements` | `exec_state="已执行"` 且详情文件为空 | 暴露「已执行但没有交接文档」 |
| `stale_chains.count` / `.items` | 某节点详情文件的 mtime 比其某个祖先新（或祖先为空） | 暴露「子任务更新了、父链没跟随」的陈旧链 |

**豁免**：`compass_migrate`（历史文档迁移）与整板 bundle 恢复（`POST /api/compass/import`）不做祖先链校验；`compass_import`（历史会话回填）按 §5.9 要求完成说明。豁免项仍会被 `health` 机械暴露。

## 6 状态模型

### 6.1 双线定义

| 线 | 字段 | 取值 | 语义 |
|---|---|---|---|
| 执行线 | `exec_state` | 未开始 / 进行中 / 已阻塞 / 已执行 | 活干到哪一步；AI 自行判断，用户可口头要求拨回。「已阻塞」= AI 卡在等第三方/等确认/被别的 bug 挡住，需要人工介入（非终端，可任意互转） |
| 裁决线 | `verdict_state` | null / 待裁决 / 冲突 / 已废弃 / 已替代 / 已确认继续 | 这件事是否被废弃/替代/待拍板/与其它需求冲突；由主会话裁决 |

两条线**物理分开、互不覆盖**：同一条任务可以同时是「已执行 + 待裁决」，也可以同时是「进行中 + 已废弃」。`冲突` 与 `待裁决` 的区别：冲突=与其它/新需求撞车、尚未定性；待裁决=需要用户拍板（不一定冲突）。

### 6.2 状态转移矩阵

| 从 → 到 | 合法 | 附加条件 / 说明 |
|---|---|---|
| `null` → `待裁决` | ✅ | 干活 AI 提请拍板；`pointer_note` 必填 |
| `null` → `冲突` | ✅ | 与其它/新需求撞车、尚未定性；`pointer_note` 必填 |
| `冲突` ↔ `待裁决` | ✅ | 冲突升级为待拍板 或 待裁决被判定为冲突；`pointer_note` 必填 |
| `冲突` → `已废弃` / `已替代` | ✅ | 拍板结论；必带 `dead_reason`；必须覆盖整棵子树 |
| `冲突` → `已确认继续` | ✅ | 落板即回 `null`，结论写进 `pointer_note` |
| `冲突` → `null` | ⚠️ | 仅「撤回冲突标记」；`pointer_note` 必须写原因 |
| `冲突` → `冲突` | ✅ | 幂等（带新 note 视为补充说明） |
| `null` → `已废弃` / `已替代` | ❌ | 必须先走 `待裁决` 再拍板；直接废弃见 |
| `null` → `已确认继续` | ❌ | 瞬时值，不作落板目标 |
| `待裁决` → `已废弃` / `已替代` | ✅ | 主 Agent 拍板；必带 `dead_reason`；必须覆盖整棵子树 |
| `待裁决` → `已确认继续` | ✅ | 落板即回 `null`，结论写进 `pointer_note` |
| `待裁决` → `null` | ⚠️ | 仅「撤回提请」；`pointer_note` 必须写原因 |
| `待裁决` → `待裁决` | ✅ | 幂等（不追加空 note；若带新 note 则视为补充说明） |
| `已废弃` / `已替代` → `待裁决` | ✅ | 复活重议；`pointer_note` 必须写明推翻理由；`dead_reason` 清空，理由进 `pointers` |
| `已废弃` ↔ `已替代` | ✅ | 结论修正；`pointer_note` 必填；`dead_reason` 按新结论更新 |
| `已废弃` / `已替代` → `null` | ❌ | 复活必须先到 `待裁决` |
| `已确认继续` → 任意 | ❌ | 瞬时值，不作起点 |

**批量废弃的「随父废弃」例外**：同一批 `task_ids` 中，作为被废弃/替代节点后代的节点，允许从 `null` 直接落 `已废弃`/`已替代`（视为随父处置，豁免单节点转移矩阵）；`dead_reason` 与整棵子树覆盖仍必须满足。

**执行线规则**：`exec_state` 四个取值之间可任意互转（含「已执行 → 进行中」回退、进行中 ↔ 已阻塞），必须带 `pointer_note`；插件不做跨线约束（「已废弃」的任务仍可改 `exec_state`，显示权由 §6.3 决定）。阻塞原因写在 detail 首行（规则层约束，插件不解析语义）。

**非法转移处理**：返回 `E_INVALID_TRANSITION`，`message` 明确写出允许的目标状态；不写入任何字段。

### 6.3 显示主导权

| 节点状态 | 清单行表现 | 可见视图 | 排序 |
|---|---|---|---|
| `verdict=null` | 执行态徽标 | 只看当前、只看在动、完整轨迹 | 树序 |
| `verdict=null` 且 `exec=已阻塞` | 黄色「已阻塞」标（暂停图标）；hover 显示 detail 首行阻塞原因 | 只看当前、只看在动、完整轨迹 | 树序（状态条单列「阻塞 N」） |
| `verdict=待裁决` | 执行态徽标 + 红色「待裁决」标 | **任何视图** | **钉顶区**（全局置顶） |
| `verdict=冲突` | 执行态徽标 + 橙色「冲突」标 | **任何视图** | **钉顶区**（全局置顶） |
| `verdict=已废弃` | 灰色 + 删除线；执行态降级为次要文字；行内显示 `dead_reason` | 仅完整轨迹 | 树序 |
| `verdict=已替代` | 灰色；执行态降级为次要文字；行内显示 `dead_reason` | 仅完整轨迹 | 树序 |
| `merged_into ≠ null` | 追加「已并入 `<target>`」灰标 | 同其 verdict 规则 | 树序 |

规则：

- **待裁决 / 冲突**只看 `verdict_state`、不看 `exec_state`：即使执行态是「已执行」也要钉顶显示。
- **已废弃 / 已替代夺走主导权**：行的视觉主角是裁决结果，执行态退为辅助信息。
- **已确认继续**不落板、不显示（落板即 `null`）。
- **阻塞不夺走裁决主导权**：待裁决/冲突节点即使执行态为「已阻塞」，仍按裁决规则钉顶；阻塞只作为执行标显示（黄色暂停），并在状态条计数。
- 钉顶区是**跨层级聚合**的独立区块，位于清单最上方，避免深层待裁决节点因父节点折叠而不可见。

### 6.4 追溯链

| 字段 | 类型 | 说明 |
|---|---|---|
| `session` | string | 会话标识；插件自动填，AI 不可写 |
| `at` | string | 落板时刻，ISO-8601 含时区；插件必填 |
| `turn` | int \| 缺失 | 会话内轮次；来源见下「turn 来源」，拿不到可缺省 |
| `note` | string | 自由文本：谁、做了什么、依据是什么；非空；可写「第 N 轮」等说法，不承担权威性 |

追加时机：

| 动作 | 是否追加 pointer | note 内容要求 |
|---|---|---|
| `compass_plan` | 是（可用 `pointer_note` 覆盖默认「建任务」） | 一句话 |
| `compass_update` 改 `exec_state` / `verdict_state` / `dead_reason` | 是（必填） | 说明变更与依据；废弃/替代须引用用户原话要点 |
| `compass_update` 仅改 `detail` | 否（可选带） | 建议带一句「更新详情」 |
| `compass_merge` | 是（必填） | 合并原因 |
| `compass_change` | 否（版本记录在 baseline） | — |

追溯链只追加、不修改、不删除；按时间自然成链。权威时间以 `at` 为准；`note` 里的轮次说法仅供人读，不参与校验。

**turn 来源**

| 优先级 | 来源 | 精度 | 说明 |
|---|---|---|---|
| 1 | `session/event` 的 `turn/start`（`event.data.turn`） | 权威 | host facet 订阅事件流维护 per-session tracker；`turn/end` 关闭 |
| 2 | 当前会话日志还原（`turn/start` / `turn/end` 区间） | 权威同源 | 仅当插件在轮次中途加载（tracker 无当前轮且未见过任何轮次）时使用；按会话缓存 60s，tracker 拿到权威轮次后不再退化 |
| 3 | 留空 | — | 会话日志不可读（如未持久化）时留空；`at` 是权威时间，`note` 可自由写「第 N 轮」 |

- **禁止**用「用户消息条数」估计轮次：DSH 会以 user 角色注入 runtime-context / 技能清单 / agent 消息 / 子代理结果 / 工具通知 / 时间快照，计数虚高（内部实测把第 3 轮记成第 38/48 轮），导致追溯跳转永远定位不到。
- 允许**只读**会话日志（`<DSH_HOME>/sessions/<workspace-key>/<session-id>/session.v4.jsonl.zstd`）做轮次还原与跳转核验——这是持久化数据格式，不是弃用的宿主 API（`eventAt` / `snapshotEvents` 仍禁止）。
- **跳转前核验**：UI 点击追溯记录时先调 §3.6 的 `/session-turn`，以 `at` 为准还原真实轮次；子代理会话跳父会话。失败文案必须区分「日志缺失 / 轮次不存在 / 未渲染」，不得把没定位到说成已定位。
- **跳转成功后关弹窗（v1.40 / B-67）**：`jumpToTurn` 返回 `ok=true` ⇒ 关闭详情弹窗并在面板顶部显示一条约 5 秒的短提示（文案取 `describeJumpStatus`）；失败/降级保持弹窗打开并显示原因。唯一判定入口是纯函数 `shouldCloseDetailAfterJump(result)`（`ok === true`），UI 不得另立口径——弹窗是视口级，留着会挡住聊天区、看不出跳没跳。
- **跳转稳定性（v1.41 / B-68）**：调 `jumpToTurn` 必须带 `currentSessionId`（同会话不得再走 `openSession`）；滚动后要复检「进视口 + scrollTop 稳定」，被宿主锚定/分页重排顶回去就重滚（≤3 次），不得把重排中的瞬时可见当成功；`locateTurn` 返回 `moved`，`moved=false` 时文案明说「该轮已在视野内」。
- **滚动容器活性探测（v1.42 / B-69）**：只能对 `findLiveChatScroller()` 探测出的容器滚动/判断可见性（探测：设 `scrollTop+1` 读回再还原）；没有任何容器响应 ⇒ `reason="no-scroller"`，文案为「找不到可滚动的聊天容器」，**不得**再报「锚定拦截了滚动」；`scroll-failed` 只保留给「容器能滚但目标进不去视口」。
- **未渲染目标先触发加载（v1.43 / B-70）**：目标节点在 DOM 但 `isRenderable()` 为假（零尺寸 / `getClientRects()` 空 / `hidden`/`aria-hidden` 祖先 / `visibility:hidden` / `display:none`）时，必须先走宿主加载（轮次导轨 → 加载更早 → 轻推滚动 300px）再重试，不得直接滚动；超时仍未见渲染 ⇒ `reason="turn-hidden"`，文案「宿主还没把它渲染出来…」，不得谎称已高亮或已定位。
- **滚动前打断 follow-tail（v1.44 / B-71）**：聊天处于「跟随底部」时宿主会把 `scrollTop` 拉回底部；任何程序化滚动前必须先 `breakFollowMode(scroller)`（在容器上派发一次合成 `wheel` 意图事件，deltaY=-1），每个滚动序列只派发一次，派发失败降级继续；否则滚动必然被拉回，并误报成「锚定拦截」。
- **跟随底部时走宿主导航并只验收（v1.45 / B-72）**：`isFollowingTail(doc)`（检查 `data-chat-following-tail`）为真且有轮次导航按钮时，先点宿主轮次导航、落位后只调 `verifyVisible` 验收，**不得**再自行滚动（导航本身会 `pauseFollowing` + 保留锚点）；导航后仍不可见才允许补一次滚动。合成 wheel 只作辅助，不足以稳定改写宿主状态机。
- **跳转失败自带诊断（v1.46 / B-73）**：失败结果必须带 `diag`（跟随 / 容器 / 导轨 / 目标尺寸 / `scrollTop` 前后），并区分 `turn-blocked`（已点宿主导航仍不可见）与 `scroll-failed`（容器能滚但目标进不去）；诊断只追加在失败文案里，不含会话正文。
- **隐形镜像一律排除（v1.47 / B-74）**：`isVisuallyHidden` 判定的节点（sr-only class / 1x1 rect / `visibility:hidden` / `display:none` / `opacity:0` / `clip-path: inset(50%)` / `getClientRects()` 空 / client 尺寸 <8）不得当滚动容器、也不得当 turn 目标；同一 turn 命中多个节点只取「非隐形且已渲染」者；一个都没有才走「未渲染 → 加载」路径；诊断里 `候选=匹配/可见`。
- **活性探测必须双向（v1.48 / B-75）**：判断容器可滚时，`scrollTop+1` 被钳回（停在底部 `top===max`）必须再试 `top-1`；任一方向读回变化即判活并还原原值，不得只用 `+1`，否则「正停在底部的好容器」会被误判为不可滚并报 `no-scroller`。
- **滚不动改走宿主导航（v1.49 / B-76）**：`scrollTop` 前后相等（stuck）时不得重复硬滚；先 `wakeTurnRail`（派发 `pointermove`）唤醒轮次导航，缺失时循环「加载更早」≤6 次重找；点击导航后只 `verifyVisible` 验收不重滚；仍不可用 ⇒ `reason="turn-nav-missing"`，文案「宿主的轮次导航没出现…请先向上滚一点」，不得归因为锚定拦截。
- **只在当前会话根内操作（v1.50 / B-77）**：宿主每个会话面板都有独立的 `[data-conversation-session="<id>"]` 与其内的 `[data-conversation-scroll]`；目标节点与滚动体都必须取自当前会话那棵作用域，`clientHeight === 0` 的面板视为不可用；多面板同时挂载时不得对其它会话面板滚动或高亮。
- **定位目标用 `[data-chat-turn]` 行（v1.51 / B-78）**：优先用会话作用域内「非隐形且已渲染」的 `[data-chat-turn="<N>"]` 行做定位目标（与宿主 `ChatViewport.scrollToTurn` 同口径）；没有行时才退回 `[data-turn-tail]` 尾巴节点——尾巴可能挂在视口外，按它算偏移会钳到 max，表现为「写了 scrollTop 但不动」。
- **钳写必须补偿（v1.52 / B-80）**：写入前后 `scrollTop` 相等（被钳到旧 max）时，必须先 `forceRemeasure(scroller)`（给滚动体加 1px `padding-bottom` 再还原，触发宿主 `ResizeObserver` 重新 measure），再做一次真实上滚触发重排，然后重试行对齐；≤8 次；不得把钳写直接当成「宿主不可滚」放弃。社区同源证据：TanStack Virtual #1330 / #1267、DSH Discussion #6213、dsh-lan-guard 的 0.2.0-rc.1 滚动裁剪报告。
- **越界先加载（v1.53 / B-81）**：失败诊断必须带 `目标Y / max / 超出`；`超出 > 0` 表示目标不在当前可滚范围内（宿主还没把这段历史纳入列表/测量），任何 `scrollTop` 写入都到不了，必须先点「加载更早」（无按钮再上滚触发自动加载）直到目标纳入范围；不得把越界归因成锚定拦截或导航缺失。
- **提示条不得挤动列表（v1.54 / B-82）**：跳转结果提示必须是固定浮层（`position:fixed` + `pointer-events:none`），不得插入面板文档流；不得用「改聊天滚动体 padding」触发宿主 re-measure（会让宿主按 1px 变化重排分栏，面板跟着抖）。
- **全失败路径带诊断 + 会话根回退（v1.55 / B-83）**：`turn-not-rendered` / `timeout-after-pages` 等所有失败分支都必须追加 `describeDiag`（含 `会话根` 与 `节点数`）；会话作用域内查不到目标时，必须回退全文档查找「非隐形且已渲染」的同 turn 节点并标记 `会话根=错`；不得造节点、不得改宿主 DOM。
- **失败文案一句人话（v1.56 / B-84）**：UI 文案不拼接诊断串（诊断只留在 `result.diag`）；`locateTurn` 默认超时 20s；超时提示「还在加载 / 还没加载完，稍后再点一次」。B-73/B-83 中文案带诊断的要求被本版取代。
- **读宿主加载状态 + 导轨优先（v1.57 / B-85）**：跳转前读 `readHostLoading`：`data-content-phase`（hero/settling/active）、「加载更早」按钮文案（加载更早 / 正在加载 / 正在处理 / 重新加载 / 已到会话开头）、轮次导航 mark（`跳转到第 N 轮` = 已知；`加载并跳转到第 N 轮` = 未加载）；目标不可见且有该轮 mark 时先点宿主导航并只验收；整轮失败且仍在 loading ⇒ `host-loading` 文案「会话还在加载，加载完再点一次」。
- `turn` 只落数字、不落来源；不参与校验。

### 6.5 证据要求

- AI 写废弃理由时**必须**能追溯到追溯链（哪个会话、什么时刻，轮次说法可写在 `note`）；没有证据不得写「已废弃」。
- 插件**不校验**证据强度（无法程序化判断），只在 UI 中把 `pointers` 完整展示，供用户核对。
- `dead_reason` 由 AI 精简生成，须引用用户裁决时的原话要点；用户可在详情备注中补充自己的判断。

### 6.6 「已确认继续」的瞬时语义

- 作为**输入值**合法：仅允许 `待裁决` → `已确认继续`。
- 落板时**不持久化**：写回 `null`，并在 `pointers` 追加一条包含结论的 note（必填）。
- 若 `pointer_note` 为空 ⇒ `E_POINTER_NOTE_REQUIRED`（否则结论丢失，追溯链断）。
- 读取时不会读到 `已确认继续`；历史结论只能从 `pointers` 中查。

---

### 6.7 需求层状态（插件机械聚合，v1.28）

- 需求节点与任务节点共用 `exec_state` / `verdict_state` 语义；需求层 `exec_state` 是**插件按子任务机械聚合**的派生值（v1.28），不是 AI 写的。
- 聚合规则（忽略 `已废弃`/`已替代` 子树，嵌套任务计入）：无活跃任务 ⇒ `未开始`；任一「已阻塞」⇒ `已阻塞`；任一「进行中」⇒ `进行中`；全部「已执行」⇒ `已执行`；全部「未开始」⇒ `未开始`；其余混合 ⇒ `进行中`。
- 插件在 `plan` / `update` / `move` / `import` / `migrate` 等所有写树动作落盘前自动同步全部需求状态；AI 传需求 `exec_state` ⇒ `E_INVALID_ARG`；旧数据在下次写操作或手动同步时纠正。
- UI 需求行同时显示机械计数（`n 条任务：进行中 x / 已执行 y / 待裁决 z`），与聚合状态一致。
- 需求层被废弃/替代时，`compass_update` 的 `task_ids` 必须覆盖该需求整棵子树（§5.5 结构校验）。
- **完成汇总门（v1.31）**：需求即将聚合为「已执行」时，插件在写树前校验需求详情是否满足 summary 标准（验收范围 / 完成结论 / 遗留风险，各起一行）；缺则 `E_REQUIREMENT_DETAIL_REQUIRED`，整次不落盘。即：标记最后一个子任务之前，必须先写需求完成汇总。

### 6.8 历史回填的追溯链

- 回填节点允许 `pointers[].session` 指向**非当前会话**；`at` 必填且取该历史消息时间；`turn` 取不到可靠值时为 `null`（不得编造）。
- 回填 `pointer.note` 必须以 `历史回填：` 开头，后接一句话说明（例：`历史回填：方案评审阶段`）。
- 回填需求的基线 v1 原话必须与历史消息逐字一致，`msg.session/at` 指向该历史消息；取不到则拒绝回填（`E_HISTORY_NOT_FOUND`），不降级为 AI 代写。
- 回填不改变状态语义：历史已完成任务写 `已执行`，被废弃的写 `已废弃` + `dead_reason`。
- 回填只追加：不回写、不删除、不修改历史会话与既有节点。


## 7 规则区块：安装 / 升级 / 卸载

| 场景 | 行为 |
|---|---|
| 首次安装 | 文件不存在则创建；存在则**追加**区块（前置空行分隔） |
| 重复 init | 区块已存在且内容一致 ⇒ `unchanged`，不重复追加 |
| 插件升级 | **替换**区块内内容为当前版本；不堆叠、不留旧版、不动区块外内容 |
| 卸载 | **一键卸载**：UI「卸载插件」按钮自动移除整段规则区块（含两行标记）+ 删除全部工作区数据；强二次确认（列出规则区块与全部工作区清单）；规则区块损坏 ⇒ 中止且不删数据 |
| 区块损坏（只有 begin 没有 end） | 检测到异常 ⇒ 拒绝自动修改，返回 `E_STORE_CORRUPT` 并提示人工处理（避免误删用户内容） |

- 写文件本身遵循 §4.7 原子写与串行队列。
- 规则区块写入失败不得导致 `compass_init` 失败（降级为「输出可复制文本」）。
- 当前版本规则共 **18 条**（含「需求完成汇总」「整条祖先链一起更新」两条硬规则）。


## 12 迁移与导出/导入

### 12.4 迁移

形态裁决：第 11 个工具 `compass_migrate`（AI 驱动 preview/apply），命令行后补。
目标：把旧的 `status.md` 拆成 **任务树 + 详情 + 需求基线** 三部分（旧稿 human/machine 双目录体系已废止，见设计文档）。

两阶段：

1. `preview(path)`：只读扫描（上限 1MB），按 Markdown 结构产出候选段：
   - 标题 → `headings` 候选（标题行可作基线「最初说法」的 ref）与层级 `heading_path`；无序/有序列表项、任务复选框（`- [x]` / `- [ ]`）→ `items` 候选条目；
   - `kind_hint` 为**机械关键词提示**（插件不做语义判断）：含「已完成/完成/已做/✅/\[x\]」→ `done`；含「进行中/正在/推进中」→ `doing`；含「下一步/待办/TODO/计划」→ `next`；含「废弃/取消/替代/不做」→ `dead`；其余 → `other`；
   - 每项返回 `{ref:"Lx-Ly", text(截断), kind_hint, heading_path}`；AI 据此翻译 `human_line`、决定归属与粒度。
2. `apply(items, archive=true)`：
   1. 最初需求与验收项 → `baseline.md` v1（原话=该段原文**逐字**，pointer 指向 `file:<path>#Lx-Ly` + 文件 mtime）；
   2. 当前执行、子步骤、下一步 → 需求节点 + 任务节点（`human_line` 由 AI 翻译）；
   3. 废弃/替代记录及原因 → `dead_reason` + pointers；
   4. 技术细节 → 对应节点详情（AI 栏）；
   5. 其余过程性内容 → 不迁移，原文件改名 `status-archive-<date>.md` 留档（不覆盖，重名追加序号）。
- 迁移后唯一需要人工校验的是：`baseline.md` 的「最初说法」是否正确。
- 幂等：按 `(parent_id, title)` 去重；重复 apply 返回 existing。
- 整个 apply 在写锁内（B-39）；失败不留半套数据、不改名原文件。

### 12.5 导出 / 导入

包格式（JSON，UTF-8，单文件）：

```json
{
  "format": "dsh-taskboard-bundle",
  "schema": 1,
  "exported_at": "<ISO-8601>",
  "plugin_version": "0.1.0",
  "workspace": { "workspace_id": "<storage 目录名>", "name": "plan", "original_path": "<WORKSPACE_PATH>" },
  "meta": { "…meta.json 快照…": true },
  "tree": { "…tree.json…": true },
  "baseline": { "raw": "<baseline.md 原文>" },
  "details": { "R-001": { "md": "<AI 详情原文>", "note": "<用户备注原文>" } }
}
```

- **导出**：`GET /api/compass/export?cwd=<绝对路径>` ⇒ `200` + `content-type: application/json` + `content-disposition: attachment`；只读、不改数据；`details` 只包含**存在**的详情/备注文件（缺省视为空）。
- **导入**：`POST /api/compass/import` body `{cwd, bundle, confirm:"IMPORT"}`：
  - 校验：`format` 匹配、`schema <= 1`、tree 通过八条不变量、baseline 可解析、需求集合与树一致、`details` 的 id 必须在树中；
  - 目标板必须为空（无 `meta.json`，或树无节点且基线无需求），否则 `E_INVALID_ARG`（**不做合并**，避免半覆盖）；
  - 写入顺序：meta → tree → baseline → details/notes；整段在 `Store.run`（写锁）内；任一失败删除本次新建的工作区数据目录，回到导入前状态；
  - 成功返回 `{imported:{nodes, details, baseline_requirements}}`；失败不留半套数据。
- 安全：bundle 里的 `workspace.original_path` 只作展示，**不用于定位**；导入目标由当前 `cwd` 决定（§4.1）。

---

## 13 项目中心：目标、裁决与任务链审查（v1.67）

### 13.1 数据与版本

- 每个工作区可选 `project.json`，缺省为 `{revision:0, goals:[], decisions:[], reviews:[]}`；只读不创建文件。所有写操作经 `Store.run`、revision 乐观校验、文件快照校验与原子写。
- `goals[]` 为 `{version,title,criteria,constraints,reason,decisionId,at}`；每次明确确认追加版本，不覆盖历史。
- `decisions[]` 使用 `D-001` 递增编号，保存 key、title、scope、options、result、history、refs 及可选 goal/supersedes/supersededBy。结果包括待裁决、已同意、附条件同意、已拒绝、暂缓、要求验证。
- `reviews[]` 保存目标版本、任务、当前贡献、后续必要性、整条任务链、依据与调整计划。方向判断由执行 AI 作出；插件不伪造「方向正常」。

### 13.2 `compass_project` 工具与权限

- `read`：读取目标、裁决、引用与审查。
- `propose`：AI 提出目标、目标新版本或普通方案；同 key 同范围或父子范围检查待处理与有效裁决，避免重复创建。
- `revise`：AI 修改尚未结案的目标或普通提案，保留编号、来源、历史和 `proposalHistory`；不能修改已同意、已拒绝或已替代记录。
- `record`：宿主只采用提案后新收到的真实用户消息，保存原话、依据、会话与轮次。普通议题区分明确选择、上下文同意、行为推断；行为推断不授权实施。目标聊天确认必须为明确选择。
- `reuse`：同范围有效已决记录可引用到适用的父子任务；不得用于范围外任务或失效记录。
- `review`：必须对照最新已确认目标，审查当前任务、后续任务及整条链；涉及目标变更须关联待确认目标提案。
- UI 路由只能提交目标提案或用户明确裁决，不能调用 AI 的 record/reuse/review。目标可由用户在会话中明确答复或在面板备用确认，AI 不得自行批准。

### 13.3 桌面侧栏与追溯

- 只有一个 Compass 右侧栏入口。根部固定渲染「任务看板 / 项目目标 / 用户裁决」，切换不卸载导航。
- 目标内容 Tab 为「项目目标 / 待确认目标 / 方向审查」；裁决内容 Tab 为「待处理 / 裁决历史」。
- 目标和裁决行复用任务树的 `tree-row / row-dot / row-main / row-text / badge / row-detail-btn`，只显示标题、状态与详情按钮。完整字段、原话、引用和备用表单在现有详情弹窗中，备用表单默认折叠。
- 任务详情和交接内容引用同一裁决编号及当前目标审查；追溯可定位真实会话轮次。面板操作与会话记录共享同一数据源。

### 13.4 导出、恢复与兼容

- 工作区导出包增加可选 `project` 字段；旧包缺省为空。恢复时校验完整结构，目标板为空且本地无项目记录才允许导入，项目数据在事务末端原子写入。
- 含项目数据的包应使用本版或更高版本恢复；旧版导入器可能忽略新增字段，不作为完整迁移路径。
- 旧工作区无需迁移即可继续使用；新宿主工具需要完整重启 DSH 后加载。仅重新启用插件不等于刷新宿主模块。

