# 制定和执行入库计划

## 自动生成只读预检计划

先根据现场样例和作品身份定好映射，使用本地绝对路径保存新清单。文件源对应完整目标文件名，目录源对应目标目录，保留内部相对结构。多组映射按参数出现顺序一一配对，改名时逐文件列出。不要把整包目录和其中的单独文件重复列入。macOS 路径可用 `/Users/...`，NAS 地址在两端都可用 `//KAELTHAS/共享/路径`。

~~~sh
node "<skill-dir>/scripts/plan-nas.mjs" --source "C:/Downloads/Book.pdf" --destination "//KAELTHAS/01.Books/Inbox/Book.pdf" --plan-path "C:/Work/import.json" --note "保留原文件" --hash
~~~

脚本只在已有本地目录中排他创建计划，记录快照并立即调用预检。`--hash` 额外计算源 SHA-256。检查 `Skipped`、`BlockedCount` 和每项结果，跳过的系统目录不会复制。空目录不复制，冲突项不得执行。只批准部分时为子集重新生成计划并核对映射。该命令不执行复制。

## 用户先确认实际计划

在本地工作区生成计划，不把计划、日志或测试文件写入 NAS。所有 NAS 写操作均在展示具体计划并收到用户确认后执行，复制助手不替代这个对话步骤。

计划应包括：

- 本次来源、文件数量/总字节数、目标分类及参照的同类目录；
- 逐文件的完整源路径→完整目标路径，包含影视的季集改名、字幕和附件；
- 默认复制保留来源；如另有移动、改名、内容修改、应用导入，分别写明；
- 冲突、同名是否同内容、保留/跳过/待决项目；
- 将创建的目录、复制校验方式，以及失败可能留下的临时文件。

用户只确认一组时，从清单生成该组单独的计划再执行，不重新询问已经明确确认的子集；不增加未获确认的文件。

## 无覆盖复制助手

Windows 和 macOS 均使用 Node.js 运行复制助手，只支持文件级 Copy。文件夹先只读展开成逐文件清单；不使用目录通配符或执行时重新扩展来源。它不做自动分类，不直接导入 Calibre，不删除原文件。Windows 使用现有 SMB 连接。macOS 先通过 Finder 挂载 `smb://KAELTHAS/<共享名>`；助手从系统挂载表解析真实挂载目录（不假定 `/Volumes` 下的名称）。

JSON 计划结构如下；Bytes 和 LastWriteTimeUtc 由生成计划时读取的文件实时属性得到，不手填猜测。Windows 可用 `Get-Item`，macOS 可用 Node.js 的 `stat`（`mtime.toISOString()`）。

~~~json
{
  "SchemaVersion": 1,
  "Note": "同类目录依据、附件处理和本次分类理由",
  "Items": [
    {
      "Source": "C:\\Users\\yuans\\Downloads\\example.pdf",
      "Destination": "\\\\KAELTHAS\\05.Language\\Japanese\\Courses\\example.pdf",
      "Bytes": 12345,
      "LastWriteTimeUtc": "2026-10-31T01:02:03.0000000Z"
    }
  ]
}
~~~

可选 SourceSha256 可绑定已计算的源文件哈希。计划路径必须在本地，Destination 在两个平台均使用规范的 `\\KAELTHAS\共享名\文件路径`，不把猜测的挂载路径写进计划。Source 是起始设备的实际本地绝对路径（macOS 如 `/Users/yuans/Downloads/example.pdf`），NAS 来源使用同样的规范 UNC 路径。路径检查会拒绝其他服务器、链接、重解析点和排除目录。

先预检（无 NAS 写入）：

~~~sh
node "<skill-dir>/scripts/import-nas.mjs" --plan-path "<local-plan.json>"
~~~

把预检的逐项映射、NewDirectories、冲突和总量展示给用户。所有项目就绪后，记录该版 PlanSha256，等待用户确认。

用户明确确认后：

~~~sh
node "<skill-dir>/scripts/import-nas.mjs" --plan-path "<local-plan.json>" --execute --confirmed-plan-sha256 "<approved-plan-sha256>"
~~~

PlanSha256 绑定计划内容，源大小和修改时间绑定源快照，SourceSha256 可进一步绑定内容。参数仅表明调用者遵守了确认流程，不具有人类授权验证能力。

脚本先完成整批预检，有冲突或来源变化则整批不写。执行中每项再检查，写到目标旁的 `.nas-copy-<随机值>.partial` 临时文件；校验大小和 SHA-256 后通过无覆盖硬链接发布，SMB 不支持硬链接时使用排他创建的复制方式，最终再次核验。目录只在执行阶段创建。遇到故障立即停，报告已完成项目、失败路径及可能残留，不删除未核验文件或自动覆盖；续做前重新盘点剩余项目并按变化更新计划。

同名冲突先另行只读比对 SHA-256，不能用文件名/大小证明重复。若相同，建议跳过并在计划列明；若不同，保留两份并提出清晰版本名，等待确认。不要通过自动加 (1) 掩盖未决冲突。

## 复制助手之外

移动、原位重命名、编辑内容、Calibre 导入或其他托管应用更新，应先生成对应的具体步骤并等待确认，再使用适合的工具。批量移动前检查冲突和回退方案；不把复制成功自动解释为授权清除来源。
