---
name: nas-library
description: 查询、读取和规划存入个人 KAELTHAS NAS 文件库，核查影视缺集、版本、外挂字幕，按需与 Notion 收藏对照。用于“NAS 里有没有某文件/书/电影/课程”“帮我找 NAS 资源”“这个文件存到哪里”“把文件存入 NAS”等请求。影视按 Emby 命名，其他资料参照同类目录；所有存入均先展示具体计划、等待用户确认，再执行。
---

# NAS 文件库

Windows 和 macOS 统一通过绿联官方 `unc` CLI 查询 KAELTHAS（UGOS Pro）的搜索服务。通过 SMB 读取和传输文件，使用现有系统凭据；访问令牌由 `unc` 本机管理。发现相关请求时可自动使用，也可通过 $nas-library 显式使用。

## 范围与路径

- 查询、读取、存入的所有流程都排除 \\KAELTHAS\00.Sports\P 及其后代，包括索引、统计、哈希和源文件检查。不要先递归扫描后过滤。不要使用 IP、其他共享名、映射盘或链接绕开排除规则。
- 搜索使用共享名开头的相对路径（例如 `05.Language/English`），从 `unc file ls-root` 实时解析 NAS 路径。`00.Sports` 只允许 `Basketball` 和 `Riding` 下的明确范围。读取、复制前检查目标及其祖先，拒绝链接、重解析点及其他主机的路径。技能和脚本是工作流约束，不代替 NAS 的访问控制。
- 读取 [目录地图](references/library-map.md) 选择范围。地图是路由线索；每次查询或写入前核实现场，不把历史数量、已存在目录或旧位置当作当前事实。
- 默认在 NAS 搜索设置中排除回收站、快照和应用内部目录；已知的其他排除路径必须通过搜索脚本的 `--exclude` 传给服务端（可重复，使用共享名开头的相对路径）。有已知的嵌套系统目录时也传入完整排除路径；发现服务端仍返回排除项时，不读取该项，报告索引配置问题。不要用整个卷作为搜索范围。

## 首次使用

检查 `unc version` 和 `unc auth status`。脚本要求令牌有效且授权地址为 `https://nas.shadowsnexus.com`（允许默认端口 443），其余请求固定使用该地址。地址不符时停止，先核实设备，不自动改绑。如果 `unc` 未安装，向用户提供对应平台的安装命令并等待其安装。Toolkit 统一管理技能，安装 CLI 时跳过绿联自带技能。

Windows PowerShell：

~~~powershell
$env:UNC_NO_SKILLS = '1'
$installer = Join-Path $env:TEMP 'unc-install.ps1'
Invoke-WebRequest 'https://cli.ugnas.com/install.ps1' -OutFile $installer
& $installer
~~~

macOS：

~~~sh
curl -fsSL https://cli.ugnas.com/install.sh | UNC_NO_SKILLS=1 sh
~~~

重新打开终端运行 `unc auth login`。在绿联云「个人中心 → 本地账号 → 访问与授权 → 访问令牌」创建具备全局搜索、共享目录列表及文件元数据读取权限的令牌，输入设备地址（已验证 `https://nas.shadowsnexus.com`）和令牌。使用 `unc auth status` 确认授权；遇到认证、证书、权限或网络问题先报告并处理。不要索取聊天中的令牌，也不要将令牌放入脚本、命令参数或仓库。

## 查询与读取

1. 根据类型和关键词选择最可能的共享，实时检查主库、Inbox、Archive 等相关位置。按文件名直接查时无需联网查作品。作品检索先用已有名称，缺少别名、遇到同名或需要确认版本、季集时，调用 Toolkit 的 `metadata` 基础技能。仅用公开作品信息核实中文名、原名、英文名和作品 ID，不能把私有文件名、目录或收藏情况发给外部网站。
2. 用 `scripts/search-nas.mjs` 按文件名/目录名定向搜索。脚本通过 `unc search title` 查询服务器，使用 `unc file stat` 核实命中，Windows 和 macOS 使用同一入口。先小范围，必要时扩大；避免无目的全盘递归。默认只读名称、大小、路径等元数据；仅在回答问题确有需要时打开候选文件内容。
3. 返回完整路径、格式、大小和所在区域。目录命中不等于确认内部文件齐全；需要时再检查具体文件、分季和配套资源。
4. 未命中时说明搜索了哪些位置，以及超时、数量上限或权限错误。`IndexCoverageUnverified` 表示索引覆盖和时效未证实完整。需要完整核实范围时检查 NAS 搜索索引状态、缩小查询范围或提高结果上限；存在截断或未覆盖区域时，不断言“整个 NAS 没有”。

示例：

~~~sh
node "<skill-dir>/scripts/search-nas.mjs" --root "05.Language/English" --keyword "Grammar" --suffix pdf --limit 200
~~~

`--root`、`--keyword`、`--alias` 和 `--exclude` 可重复，多个关键词默认任一命中。默认递归，`--direct-only` 只搜索所选目录的直接子项。脚本输出 JSON，包括 `SearchBackend`（`unc`）、实际搜索范围、结果上限及错误。`Path` 是 Windows UNC 路径，`SmbUrl` 是 macOS 可使用的 SMB 地址，`NasPath` 是 UGOS 服务端路径。macOS 需要读取文件时先通过 Finder 或系统 SMB 挂载核实实际本地挂载路径。

给每个已核实的别名单独传入 `--alias`。每个词独立分页，合并同路径的 `MatchedKeywords`，核实文件状态后按名称匹配程度、目录和视频优先级排序，附件靠后。`ResultLimit` 或 `SearchIncomplete` 时缩小范围或提高上限。排名不证明身份，逐项核对年份、作者、季集和版本。

~~~sh
node "<skill-dir>/scripts/search-nas.mjs" --root "01.Books" --keyword "沙丘" --alias "Dune"
~~~

用户要求核查影视完整性时，在确认具体作品目录后按 [影视检查](references/emby.md#只读检查) 操作。仅在用户要求对照 Notion 与 NAS 时按 [跨库查询](references/notion-lookup.md) 操作，普通 NAS 请求不读取 Notion。

## 存入：先计划，确认后执行

这是用户明确要求的流程，包括复制、NAS 内移动、改名、替换、内容修改和应用导入。

1. 只读盘点来源、现有同类文件与目标。为文件选择目标时，实际查看同类目录和命名样例，并在计划中解释参照了什么。不要仅凭扩展名分类、发明新的主题层级或照搬下载包里的杂乱结构。
2. 对 TV Shows、Animation、Anime、Documentaries、Movies 共享，先读 [Emby 入库规则](references/emby.md)。必须提出符合 Emby 的具体目录及文件名；纪录片、动画按系列/单片分别处理。其他共享沿用现场同类结构。
3. 用 [入库操作说明](references/import.md) 生成本地逐文件计划和预检结果。计划至少列明源→目标、操作、改名、附件/字幕、数量/字节数、同名冲突、保留/跳过项目，以及未确定的作品身份或集数。大批次可附完整计划文件并在聊天概述，不用模糊通配符代替清单。
4. 向用户展示计划，明确等待确认。原始“帮我存入”指令或沉默不代替对具体计划的确认。即使来源、目标看似明确，也先给出计划。用户在计划后回复“可以/按这个做/处理其中这一组”，只授权该计划或所指子集；已经确认的范围不反复询问。
5. 确认后重新检查源文件快照、目标冲突和排除项，只执行已确认清单。实质变化（新增文件、来源变动、目标改动、冲突、作品/季集映射变化）需更新受影响计划并再次确认；不自动扩大批次。
6. 默认复制且保留来源。Windows 和 macOS 使用同一个 `scripts/import-nas.mjs` 复制助手，默认只预检；执行须显式传入 `--execute` 及用户确认那一版计划的 `--confirmed-plan-sha256`。macOS 先在 Finder 挂载相应 `smb://KAELTHAS/<共享名>` 共享；助手从系统挂载信息核实实际路径。助手只负责无覆盖复制及校验，不自行决定分类、命名或证明用户确认。
7. 复制逐文件验证字节数及 SHA-256，返回成功、跳过、失败的确切路径。失败即停止本批，保留已完成结果和可能的临时文件并报告；不自动删除、不反复重试。

不要自动覆盖、删除或把“待删除”目录视为已获删除授权。同名同大小不证明重复，必要时比较 SHA-256。移动、重命名、内容修改或通过应用入库应单独列明步骤，确认后使用合适工具；复制助手不隐式执行这些操作。

## 托管书库和特殊资源

- Calibre 书库通过受支持的 Calibre 导入流程维护；不直接复制到作者目录、手改 metadata.db 或绕过其数据库。用户只要求一般存放时，可计划放入对应 Inbox。
- 课程/教材保留配套音频、答案、版本和章节结构；游戏按现场平台、ROM/BIOS/存档/工具结构规划。
- 保留不同版本、原始字幕、备份和身份不明资源。无法确定分类或季集映射时先列待决项，不能用猜测完成入库。
