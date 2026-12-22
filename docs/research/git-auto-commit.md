# Leaf 自动版本历史与 Git 自动提交可行性调研

调研日期：2026-12-03。性质：只读源码调研与产品/技术方案建议，非实现、非发布承诺。本文未安装依赖、未运行应用或测试、未改动依赖、未 stage/commit/push。

> 本文是补充后的第二版。第一版只覆盖“Git 自动提交”；本版补入**平台式服务端修订**（语雀、飞书、Google Docs、Outline 等）与**本地编辑器快照历史**（JetBrains、VS Code）两类架构，并据此修正建议。

## 1. 结论

先把问题拆成三个，不要混在一起：

| 问题 | 本质 | 对应架构 |
| --- | --- | --- |
| “保存后自动进入 Git 版本库，能 `git log` / push” | 分布式版本控制 | **Git 自动提交**（A） |
| “像语雀一样自动保留版本，能回看、对比、恢复” | 服务端文档修订 | **平台式服务端修订**（B） |
| “编辑器的操作历史 / 误删恢复 / 上一版回滚” | 本地快照历史 | **本地编辑器快照**（C） |

结论：

1. **A（Git 自动提交）技术上可行**，接入点干净；但它要求用户有 Git 仓库、Git 身份和 Git 心智，适合开发者/已有仓库的用户，不适合作为所有 Leaf 用户的默认能力。
2. **B（平台式架构）不能直接搬进 Leaf**。语雀这类产品的“自动版本”依赖**服务端文档模型**（自有富文本格式）、账号身份、权限、修订表和实时协同；Leaf 是本地文件编辑器，文件是唯一真相源，没有账号和后端。把 B 当成“自动 commit”是概念错位；要做 B，等于把 Leaf 变成另一个产品。
3. **Leaf 真正缺、也最适合先做的是 C（本地修订/快照历史）**。它不需要 Git、不需要仓库、不需要账号、不需要网络，能覆盖“误删、误改、回到上一版”的主要用户价值；数据模型可以借用平台式修订（版本记录、时间、原因、diff、恢复成新版本），但存储放在本地。
4. **推荐组合：C 作为默认的“自动版本历史”，A 作为可选的 Git 集成，B 只有在产品明确转向云端知识库时才考虑。** 两者可以共用“保存成功”这一个触发点，但 UI 上必须区分“历史版本”（本地快照）与“Git 提交”（版本库），不要混成一个概念。

一句话：如果用户要的是“别丢内容、能回到上一版”，本地历史比 Git 自动提交更合适；如果用户要的是“我的改动进入 Git 仓库、能被其他工具/远端使用”，才做 Git 自动提交。

## 2. 三类“自动版本”架构

### 2.1 Git 自动提交（A）

| 产品 | 触发模型 | 仓库/初始化 | 提交范围与消息 | 同步 | 可借鉴/需警惕 |
| --- | --- | --- | --- | --- | --- |
| **Logseq（内置）** | 固定时间间隔，可配置 **1–600 秒**；另有“退出时提交” | 启用后若 graph 目录不是仓库，会**自动初始化为 Git 仓库** | 提交 graph 变化；官方文档未承诺自动 push | **不自动 push** | 间隔模型依赖其自身落盘；自动 init 对“任意文件编辑器”有副作用 |
| **Obsidian Git（社区插件）** | “auto commit-and-sync interval”；也可在停止编辑后提交 | 用户自行准备仓库；桌面端依赖**系统 Git** | 提交 vault；消息模板；有历史查看/恢复 | 可选自动 push/pull | 桌面/移动用 **provider 抽象**：桌面调用原生 Git，移动端用 `isomorphic-git` |
| **VS Code GitDoc** | **保存时提交**（手动保存或 VS Code 自动保存）；`autoCommitDelay` 默认 **30000 ms** 防抖 | 依赖 VS Code 的 Git 扩展/仓库状态 | `filePattern`、`excludeBranches`、`noVerify`；消息格式默认 `"lll"` | 另有 auto push/pull | “保存即快照”的心智模型最接近 Leaf；防抖、分支排除、关闭时提交值得借鉴 |
| **Emacs git-auto-commit-mode** | **每次保存后**通过 `after-save-hook` 提交 | 用户已有仓库 | 提交消息是文件相对仓库根的路径 | 不涉及 | 最小实现参考；缺少防抖，频繁保存会产生大量提交 |

要点：

- 都是**本地仓库/远端仓库**模型，不是平台账号模型。
- 触发分**间隔型**和**保存型**；后者更接近 Leaf。
- 价值在“可互操作的 Git 历史”，代价是仓库边界、身份、hooks、`core.autocrlf`、index 锁等 Git 语义。

### 2.2 平台式服务端修订（B）

| 产品 | 版本模型 | 触发 | 恢复方式 | 关键依赖 |
| --- | --- | --- | --- | --- |
| **语雀** | 文档每次发布/改动保存一个历史版本；官方文档说明可在历史版本界面恢复 | 编辑/发布时自动 | “恢复此版本”；公开教程还描述对比、复制版本链接 | 账号、服务端文档模型、权限 |
| **飞书文档** | 内容被修改时自动保留历史版本，记录修改人、时间、修改细节 | 编辑时自动 | 一键恢复到任意历史版本 | 账号、权限（需编辑权限才能查看/还原） |
| **Google Docs** | 版本历史 / 命名版本；可查看、比较、恢复、复制旧版本 | 编辑时自动 | “Restore this version”；需编辑权限 | Google 账号、服务端 |
| **Outline（开源）** | 服务端 `Revision` 实体，保存文档某一时刻的 ProseMirror JSON 快照，带版本号、编辑者、来源元数据 | 文档更新时自动创建，或显式快照 | 通过 revisions API 读取/导出；客户端用前一修订计算 diff | 服务端、PostgreSQL、账号/权限 |
| **MediaWiki** | 每个编辑动作产生一个 revision；可引用、比较、回退 | 编辑保存时 | 查看历史、diff、revert | 服务端、账号/权限 |
| **Notion / Confluence** | 页面版本历史与恢复；保留策略随套餐/部署而变 | 编辑时自动 | 页面历史中恢复 | 账号、服务端；本文不引用未核实的保留天数 |

共同特征：

- **服务端是真相源**，文档不是本地文件，而是平台自己的文档模型（富文本 JSON、ProseMirror/Slate、语雀自有格式等）。
- 每次有意义的编辑/发布自动形成修订；用户不需要“保存”或“提交”。
- 修订记录带**作者、时间、权限**；恢复通常生成一个新版本，而不是改写历史。
- 版本保留受套餐、存储策略、权限控制；不是无限保留。
- 实时协同（OT/CRDT）与版本历史共用同一套文档模型，版本历史是协作系统的一部分，不是外挂的 Git。

语雀的公开架构资料（阿里云开发者社区，作者为语雀产品技术负责人）能说明它为什么是 B 而不是 A：

- 原型阶段：Node.js + Egg、React + antd + CodeMirror，底层用类 MongoDB 的 Object 服务、OSS 文件服务、容器托管。
- 内部服务阶段：底层换成 MySQL/OSS/缓存/搜索，服务端是大型单体 + ORM；编辑器从 CodeMirror 迁到 Slate，并自定义内容存储格式。
- 商业化阶段：实时协同拆成微服务，文件预览/图表渲染等拆成任务服务或函数计算；编辑器改为自研 contenteditable，表格用 Canvas，思维导图用 SVG。

这说明语雀的“历史版本”是**服务端文档模型的一部分**；公开文章没有披露历史版本的表结构或快照算法，因此本文不声称它是“快照 + 差异”或某种具体实现。

### 2.3 本地编辑器快照历史（C）

| 产品 | 模型 | 触发 | 恢复 | 保留/存储 |
| --- | --- | --- | --- | --- |
| **JetBrains Local History** | 独立于 VCS 的本地修订日志；记录 IDE 内和外部产生的有意义变化 | 编辑、运行测试、部署等事件自动记录 | 恢复整个文件、单个代码片段、被删除文件；可打标签 | 默认保留最近 **5 个工作日**，可配置；有最大体积；二进制文件存于 IDE system 目录；不支持共享 |
| **VS Code Timeline / Local History** | Timeline 将 Git 提交与本地文件保存/本地历史并列展示；扩展也可注册 Timeline provider | 保存/编辑事件 | 在 Timeline 中查看、比较、恢复 | 本地；具体保留策略由实现/扩展决定；本文不引用未核实数字 |

共同特征：

- **完全本地**，不需要仓库、账号、网络。
- 自动记录，不需要用户“提交”。
- 适合“误删/误改/回到上一版/崩溃恢复”的个人场景。
- 不提供多人协作、远端同步、分支合并；保留期和体积必须设上限。

### 2.4 三者对比

| 维度 | Git 自动提交（A） | 平台式修订（B） | 本地快照（C） |
| --- | --- | --- | --- |
| 真相源 | 工作区文件 + `.git` | 服务端文档模型 | 本地文件 + 本地快照库 |
| 触发 | 保存后 / 间隔 | 每次编辑/发布 | 保存/编辑事件 |
| 身份 | `git user.name/email` | 平台账号 | 本机，无账号 |
| 存储 | Git objects | 数据库/对象存储 | 应用数据目录 |
| 恢复 | checkout/revert | 服务端 restore | 本地 restore |
| 协作 | push/pull/merge | 实时协同 + 权限 | 无 |
| 外部依赖 | Git 或 Git 库 | 后端、账号、网络 | 无 |
| 对 Leaf 的适配 | 可选能力 | 需要转型为平台产品 | **默认能力最合适** |

## 3. 为什么平台式架构不能直接当成“自动 commit”

平台式版本历史解决的是“平台文档的修订与协作”，Git 自动提交解决的是“文件进入版本库”。两者的假设相反：

- 平台假设**服务端文档是真相源**，本地只是编辑器视图；Leaf 假设**本地文件是真相源**，没有服务端。
- 平台版本是**文档模型级**的（块、表格、富文本、权限），Leaf 是**文件级**的纯文本/字节；要做块级历史，先要换掉 CodeMirror 纯文本模型，成本远大于“加一个功能”。
- 平台身份、权限、保留策略、实时协同是一整套系统；Leaf 的 README 明确把“不引入数据库、账号、后台服务”作为设计原则。
- 平台的“恢复”通常是服务端生成新修订；Git 的“恢复”是 checkout/revert；本地快照的“恢复”应通过现有保存管线写回文件。三者 UI 语义相似，但实现和安全边界完全不同。

可以借的只有**数据模型和交互**：

- 修订记录：时间、原因、大小、编码、换行、内容 hash、可选标签。
- 列表 + diff + 恢复；恢复生成新版本，不销毁旧版本。
- 保留策略与“清理历史”入口。
- 权限意识：本地版没有账号，但要有“清除历史/不记录敏感文件”的控制。

不能借的是：服务端存储、账号体系、实时协同、跨设备权限模型。这些会把 Leaf 推向另一个产品方向。

## 4. Leaf 当前相关能力与接入点

### 4.1 已经具备的基础

| 能力 | 证据 | 对自动版本/提交的意义 |
| --- | --- | --- |
| 唯一保存汇聚点 | `src/core/workspace.ts:65-94`，成功分支 `:78-89` | 在这里之后拿最终 `path`、`version.hash` 最可靠 |
| 保存结果含路径与版本 | `src/core/types.ts:4-8,28-31`；`SaveResult::Written` | 可用于“记录快照”或“提交前确认内容没有被替换” |
| 原子写入 + 同目录临时文件 | `src-tauri/file-core/src/lib.rs:246-277`，Windows `ReplaceFileW` `:282-304` | 快照/提交时文件已是完整内容，不会读到半截文件 |
| 本应用写串行化 | `src-tauri/src/lib.rs:22-27` 的 `writes: Mutex<()>`，`:58` 加锁 | 快照索引和 Git 操作都应串行 |
| 外部修改检测 | `src/core/workspace.ts:96-112`；watcher `src-tauri/src/lib.rs:128-174`；前端刷新 `App.vue:309-324` | 恢复/提交必须与“外部改动/冲突提示”共存 |
| 桌面/浏览器适配层 | `src/platform/files.ts:5,16-19,64-65` | 浏览器模式没有本地历史与 Git，功能应只出现在桌面版 |
| 轻量设置持久化样板 | `src/core/recentFiles.ts:9,33-69`；主题 `App.vue:329` | 可用同样的 `localStorage` 类保存开关、保留策略 |
| 命令注册方式 | `src-tauri/src/lib.rs:254-263` | 新命令需加到这里；自定义命令无需改 capabilities |
| UI 挂载点 | 工具栏 `App.vue:466-490`、快捷键 `:386-398`、帮助 `:65-72`、底栏 `:628-645` | 没有命令面板，需要手动接入口 |

### 4.2 明确不存在的东西

- **没有任何 VCS/Git 代码**：`src/`、`src-tauri/` 产品代码中检索 `git`、`git2`、`commit`、`vcs`、`repository` 无命中；`src-tauri/Cargo.toml` 的依赖段没有 Git 库，也没有 shell 插件。
- **没有自动保存**：保存只由 `Ctrl+S`、工具栏、关闭标签时的确认触发（`App.vue:271,386-398,479-480`）。
- **没有设置文件/设置界面**：只有 `leaf:theme` 与 `leaf:recent-files` 两个 `localStorage` key。
- **没有命令面板/原生菜单**：命令硬编码在 `keyboard()` 和工具栏模板里。
- **没有历史/恢复 UI**：这是本地历史与 Git 方案共同的第一缺口。

## 5. 设计决策

### 5.1 先定目标与默认值

- 如果目标是“进入 Git 版本库”：按 A 做，**默认关闭**，用户显式开启。
- 如果目标是“自动保留版本、能回看/恢复”：按 C 做，建议**默认开启但严格限额**（类似 JetBrains/VS Code 的本地历史），或首版默认关闭、在帮助里引导开启；这是产品取舍，不能只由技术决定。
- 不建议首版同时做 A 和 C 的完整版本。可以共用触发点，但先交付 C，再把 A 作为可选模块；否则 UI 上“历史版本”和“Git 提交”会互相混淆。

### 5.2 触发模型

- **保存成功后触发**，带 trailing debounce（默认 30 秒），与 Leaf 的显式保存语义一致。
- 可选“退出时冲刷未执行的快照/提交”；不要为了副作用阻塞关闭。
- **不建议纯固定间隔**：Leaf 没有自动保存，间隔触发会记录“其他进程/其他标签已经落盘的变化”，用户难以理解来源。
- **不建议每个字符触发**：会产生海量快照/提交。
- **实时缓冲快照是另一个功能**：JetBrains/Obsidian 式“编辑过程中自动记录未保存内容”可以作为崩溃恢复，但它不是“保存后的文件历史”。若做，必须：
  - 只写本地快照库，绝不写回原文件；
  - 明确标注“恢复快照”，不能冒充保存；
  - 不与现有 `dirty`/保存冲突流程混用；
  - 遵守 Leaf 现有“不做崩溃恢复”的公开表述，或明确修改该表述。

### 5.3 本地修订库（C）的数据与存储

建议的**内容寻址快照**模型：

```ts
interface RevisionRecord {
  id: string;              // 修订 id
  pathKey: string;         // 规范化文件路径（复用 workspace.pathKey）
  createdAt: number;       // 时间戳
  reason: "save" | "save-as" | "restore" | "close" | "manual";
  hash: string;            // SHA-256/现有 FileVersion.hash
  sizeBytes: number;
  encoding: Encoding;
  lineEnding: LineEnding;
  blob: string;            // 内容寻址 blob 的相对路径
  parent?: string;         // 可选：上一修订 id
}
```

- **Blob 去重**：相同字节只存一份，按 hash 命名；修订记录只引用 blob。Leaf 已经有 SHA-256 版本 hash（`file-core` 使用 `sha2`），可直接复用。
- **压缩**：文本快照可压缩；是否引入 `zstd`/`flate2` 需要单独评审依赖与体积。首版可以只去重不压缩，先测增长。
- **存储位置**：优先放在 Leaf 的应用数据目录（已有 `portable_data_root()` 概念，`src-tauri/src/lib.rs:189-196`），而不是文件旁边。这样不污染用户的目录，也不会被误同步；代价是文件移动/改名后历史与路径脱节。
- **便携包注意**：如果历史放在 `portable.flag` 的 `data/` 下，历史会随便携包一起被复制；需要明确告知用户，或把历史放到系统本地数据目录。无论哪种，都要提供“清除历史”。
- **索引原子性**：写 blob 用临时文件 + rename；索引更新也应临时文件 + rename，失败不破坏旧索引；崩溃后能清理孤儿 blob。
- **保留策略**：建议初始为“每文件最近 50 个修订 + 最近 30 天 + 全局最大字节数（例如 512 MB）”，按时间/数量/总量三重裁剪；被裁剪的 blob 若仍被其他修订引用则保留。
- **路径与移动**：按 `pathKey` 记录；`另存为` 时把当前快照复制/别名到新路径，不要静默移动旧历史；外部移动/改名后历史成为孤儿，提供清理入口。
- **并发**：快照在 `written` 后、复用/新增互斥锁内执行；快照失败不影响保存结果，只提示。
- **恢复**：从 blob 读回原始字节与编码/换行元数据，通过现有 `workspace.save` 管线写回（保留冲突检测与原子写入），恢复后生成一条新修订；不要绕过保存冲突提示直接覆盖磁盘。恢复前必须确认，且不能丢弃当前未保存编辑。

### 5.4 Git 自动提交（A）的可选设计

如果只做 A，关键边界如下（详细证据见上一版的源码引用）：

- **仓库发现**：从保存文件父目录向上找 `.git`（目录或 worktree 的 `.git` 文件），不要跨盘符/UNC/主目录做意外发现；UI 显示解析到的仓库。
- **不自动 init**：Leaf 打开任意文件，自动 `git init` 可能污染用户目录；提供显式初始化。
- **只提交本次保存的文件**：`git add -- <path>`，不要 `add -A`；被 `.gitignore` 忽略时提示并跳过。
- **身份**：读 `user.name/user.email`；缺失时不伪造、不静默失败。
- **并发**：Git 操作独立互斥；`index.lock` 被占用时跳过，不删别人的锁。
- **提交前校验 hash**：保存返回后文件可能被外部修改；hash 不一致则跳过，避免把别人的内容记成 Leaf 的提交。
- **HEAD 状态**：detached HEAD、merge/rebase 中间态跳过并提示。
- **hooks/签名**：libgit2/gix 不执行 hooks；调用系统 Git 会执行 hooks/可能签名，需 `--no-verify`、显式关闭签名，并说明残余风险。
- **不做 push/pull/merge/rebase/历史改写**；不存远端凭据。
- **编码/换行**：`core.autocrlf`/`.gitattributes` 可能导致提交后立刻又“有变化”；UTF-16/GBK 在 Git 中可能按二进制处理；需真实仓库测试。
- **Git 库选择**：`git2`（libgit2，成熟，GPLv2 + Linking Exception，需补许可清单）；`gix`（纯 Rust，MIT/Apache，commit/status 可用，push/merge 未完成，0.x API 需原型）；系统 Git 仅适合验证/fallback；不建议前端 `isomorphic-git`（Leaf 前端没有 fs 权限）。

### 5.5 历史查看与恢复 UI（C 和 A 共用交互）

无论底层是本地快照还是 Git，用户需要的是：

- 当前文件的历史列表：时间、原因、大小、可选标签；
- 与当前内容的 diff（文本）；二进制显示“不可预览”；
- “恢复此版本”与“另存为副本”；
- “清除此文件历史 / 清空所有历史”；
- 恢复前确认，恢复不覆盖未保存编辑；
- 失败可读提示，不阻塞编辑。

没有命令面板，入口应放在底栏/侧栏或帮助弹层，而不是再加一个常驻大按钮。

### 5.6 安全、隐私与性能

- 历史快照是**明文全文**，和 Git objects 一样可能包含敏感内容；要放在用户本地数据目录、限制权限、明确“不会上传”，并提供清除。
- 不要在浏览器模式启用；不要为历史功能新增网络请求。
- 保留策略必须防止无限增长；去重、压缩、按时/按量裁剪。
- 需要测量：保存路径增加一次快照写入后的 p95 延迟；10 KB / 1 MB / 16 MiB 文件；快照失败不影响保存；冷启动不扫描全部历史；索引过大时的加载时间。
- 不要在启动时全量加载历史；按需读取当前文件的历史列表。

## 6. 路线比较

| 路线 | 能力 | 依赖/许可 | 风险 | 适合度 |
| --- | --- | --- | --- | --- |
| **本地修订库（C）** | 自动快照、diff、恢复、标签；文件级、任意编码 | 仅 Rust 标准库 + 现有 `sha2`；压缩库可选 | 需要自己设计索引、去重、保留、恢复；无协作/远端 | **Leaf 默认首选** |
| **Git 自动提交（A）— `git2`** | status/index/add/commit 成熟；尊重 `.gitignore`/filters；不执行 hooks | libgit2 GPLv2 + Linking Exception；需补许可；C 工具链与体积 | 仓库/身份/hooks/autocrlf 语义；提交噪音 | 可选 Git 集成首选 |
| **Git 自动提交（A）— `gix`** | 纯 Rust；commit/status 可用；push/merge 未完成（不需要） | MIT/Apache；0.x API；依赖树较大 | 索引写入/初始提交需原型 | 纯 Rust 备选 |
| **系统 Git（A）** | 与用户 Git 完全一致 | 零包体；需用户安装 Git | hooks/签名/PATH；便携包可能没有 | 验证/fallback |
| **前端 `isomorphic-git`** | 纯 JS | JS 体积 | 破坏 Leaf 前端无 fs 的边界 | 不建议 |
| **平台式服务端（B）** | 多端、协作、权限、无缝版本 | 后端、账号、数据库、网络、合规 | 与 Leaf 本地优先/无后端定位冲突 | 只有产品转型才做 |

**建议**：先做 C，再决定是否做 A；B 不作为 Leaf 的功能，而是另一个产品方向。

## 7. 分期方案

### 7.1 第一期：本地版本历史（C）

范围：

- 仅桌面版；默认策略待产品确认（建议开启但严格限额，或首版引导开启）。
- 保存成功后记录快照；30 秒防抖；可选关闭时冲刷。
- 内容寻址 + 去重；每文件/全局保留上限；提供清除。
- 历史列表 + diff + 恢复/另存为副本。
- 快照失败不影响保存。

Rust 侧：

- 新建 `src-tauri/history-core` workspace 成员（与 `file-core` 同级），保持“纯逻辑 + 集成测试”的模式；不要把历史逻辑塞进 `file-core`。
- 新命令：`history_record({ path, expectedHash, reason })`、`history_list(path)`、`history_read(id)`、`history_prune()`；在 `src-tauri/src/lib.rs` 注册，并用互斥锁串行化索引写入。
- 复用 `file-core` 的路径规范化/显示路径/版本 hash 思路，但不要改变保存语义。

前端：

- 在 `App.vue:248-251` 或 `workspace.ts:78-89` 的 `written` 分支入队；失败只提示。
- 底栏/侧栏入口；历史面板；恢复调用现有 `workspace.save` 管线。
- 设置用 `localStorage`（仿 `RecentFiles`），key 例如 `leaf:history`。

### 7.2 第二期：可选 Git 自动提交（A）

- 设置默认关闭；沿用同一触发点。
- 新 `git-core` 或 `git` 模块；`git_auto_commit` 命令；只提交当前文件；不 push、不 init。
- 与 C 并列展示，但 UI 明确区分“本地历史”和“Git 提交”。

### 7.3 第三期：平台式能力（B）

只有产品明确要做云端知识库/多端协作时才考虑：

- 账号、权限、服务端文档模型、修订表、对象存储、实时协同、保留策略、合规。
- 这不是“给编辑器加一个自动提交功能”，而是产品形态变化；应单独立项。

## 8. 验收点

### 8.1 本地历史（C）

- 保存成功才记录；保存失败/冲突/取消不记录。
- 相同内容不重复存（去重）；重复保存不产生无意义修订。
- 修订列表、diff、恢复、另存为副本可用；恢复不丢当前未保存编辑。
- 恢复保留原编码/换行；UTF-8/BOM、UTF-16、GBK、LF/CRLF/CR 都有测试。
- 保留策略生效；删除/裁剪不留下孤儿索引；清除历史可用。
- 快照失败不影响保存结果、dirty、version；无网络请求。
- 冷启动不扫描全部历史；大文件（16 MiB）不冻结编辑。
- 文件移动/改名/另存为的行为明确；历史孤儿可清理。
- 便携包下历史位置与隐私行为明确。

### 8.2 Git 自动提交（A）

- 默认关闭；开启后保存成功才提交；失败/冲突不提交。
- 只提交当前文件；其他改动不被顺手提交。
- 仓库外、被忽略、无身份、detached HEAD、merge 中、`index.lock` 占用都有明确结果。
- `core.autocrlf` / `.gitattributes` 下不产生“每次保存都无意义提交”。
- 不自动 init、不 push、不改写历史。
- 提交延迟对保存 p95 可量化；第三方许可清单包含所选库的许可。

## 9. 不确定项与不夸大的说法

- 本文没有运行 Leaf、没有创建仓库或历史库、没有测耗时/体积，因此**不是性能验收，也不是安全审计**。
- 语雀官方文档确认“每次发布/改动保存历史版本、可恢复”；其公开架构文章描述了服务端文档模型与存储演进，但**没有公开历史版本的表结构/快照算法**，本文不据此断言其内部实现。
- 语雀历史版本的“对比/复制版本链接”来自公开教程，不是本文逐条核验的官方 API 文档；实现时应以目标版本的实际产品为准。
- Notion/Confluence 的保留天数未在本文核实，因此不写具体数字。
- VS Code 本地历史的具体保留策略/上限未在本文核实；只确认其 Timeline 将 Git 提交与本地文件保存/本地历史并列展示。
- 没有验证 libgit2/gix 在 Leaf 锁定的 Rust/Tauri 版本上的编译体积与 MSVC 构建结果。
- 没有验证 `.gitattributes`/`core.autocrlf`/filter 对 UTF-16、GBK、CRLF 文件的实际行为；实现时必须用真实仓库测试。
- 本地历史的具体保留参数（50 个/30 天/512 MB）是工程建议，不是用户已批准的策略，也不是实测结论。
- 没有设计/实现历史查看 UI；本文只给出交互与数据模型建议。

## Sources

### Git 自动提交

- [Logseq Docs: Git Auto-Commit](https://raw.githubusercontent.com/logseq/docs/master/pages/Git%20Auto-Commit.md)
- [Logseq Docs: Sync and Backup（DeepWiki 摘要）](https://deepwiki.com/logseq/docs/8.2-sync-and-backup)
- [Obsidian Git 插件仓库](https://github.com/Vinzent03/obsidian-git)
- [Obsidian Git 文档: Features](https://publish.obsidian.md/git-doc/Features)
- [Obsidian Git: Git Integration（DeepWiki）](https://deepwiki.com/Vinzent03/obsidian-git/3-git-integration)
- [VS Code GitDoc 扩展](https://marketplace.visualstudio.com/items?itemName=vsls-contrib.gitdoc)
- [GitDoc: Auto-Commit Settings（DeepWiki）](https://deepwiki.com/lostintangent/gitdoc/3.1-auto-commit-settings)
- [Emacs git-auto-commit-mode](https://github.com/ryuslash/git-auto-commit-mode)
- [libgit2 官方许可说明](https://github.com/libgit2/libgit2)
- [git2-rs（libgit2 Rust 绑定）](https://github.com/rust-lang/git2-rs)
- [gitoxide / gix](https://github.com/GitoxideLabs/gitoxide)
- [gitoxide 能力与限制评述](https://hysenlabs.com/en/projects/gitoxidelabs-gitoxide)

### 平台式服务端修订

- [语雀使用文档：如何恢复历史版本（书栈网镜像）](https://www.bookstack.cn/read/yuque/29.md)
- [语雀的技术架构演进之路（阿里云开发者社区）](https://developer.aliyun.com/article/769969)
- [飞书帮助：查看和还原文档历史记录](https://www.feishu.cn/hc/zh-CN/articles/753686977351-%E6%9F%A5%E7%9C%8B%E5%92%8C%E8%BF%98%E5%8E%9F%E6%96%87%E6%A1%A3%E5%8E%86%E5%8F%B2%E8%AE%B0%E5%BD%95)
- [Google Docs 帮助：查找文件中的更改/版本历史](https://support.google.com/docs/answer/190843)
- [Outline: Revisions and History（DeepWiki）](https://deepwiki.com/outline/outline/2.5-revisions-and-history)
- [MediaWiki Manual:Revision](https://www.mediawiki.org/wiki/Manual:Revision)

### 本地编辑器快照

- [JetBrains IntelliJ IDEA: Local History](https://www.jetbrains.com/help/idea/local-history.html)
- [VS Code: View source control history](https://code.visualstudio.com/docs/sourcecontrol/history)
- [VS Code: Timeline API](https://code.visualstudio.com/api/extension-guides/timeline)
