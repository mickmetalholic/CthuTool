# 制定和执行入库计划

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

脚本需要 Windows PowerShell 7.2 或更新版本（命令为 pwsh），只支持文件级 Copy。文件夹先只读展开成逐文件清单；不使用目录通配符或执行时重新扩展来源。它不做自动分类，不直接导入 Calibre，不删除原文件。

JSON 计划结构如下；Bytes 和 LastWriteTimeUtc 由生成计划时的实时 Get-Item 得到，不手填猜测。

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

可选 SourceSha256 可绑定已计算的源文件哈希。计划路径必须在本地，Destination 必须位于实际存在的 \\KAELTHAS 共享下；路径检查还会拒绝其他 UNC 主机和重解析点。

先预检（无 NAS 写入）：

~~~powershell
pwsh -NoProfile -File <skill-dir>\scripts\import-nas.ps1 -PlanPath <local-plan.json>
~~~

把预检的逐项映射、NewDirectories、冲突和总量展示给用户。所有项目就绪后，记录该版 PlanSha256，等待用户确认。

用户明确确认后：

~~~powershell
pwsh -NoProfile -File <skill-dir>\scripts\import-nas.ps1 -PlanPath <local-plan.json> -Execute -ConfirmedPlanSha256 <approved-plan-sha256>
~~~

PlanSha256 绑定计划内容，源大小和修改时间绑定源快照，SourceSha256 可进一步绑定内容。参数仅表明调用者遵守了确认流程，不具有人类授权验证能力。

脚本先完成整批预检，有冲突或来源变化则整批不写。执行中每项再检查，写到目标旁的 .nas-copy-<随机值>.partial 临时文件；校验大小和 SHA-256 后无覆盖改名为最终文件。目录只在执行阶段创建。遇到故障立即停，报告已完成项目、失败路径及可能残留，不删除或自动覆盖；续做前重新盘点剩余项目并按变化更新计划。

同名冲突先另行只读比对 SHA-256，不能用文件名/大小证明重复。若相同，建议跳过并在计划列明；若不同，保留两份并提出清晰版本名，等待确认。不要通过自动加 (1) 掩盖未决冲突。

## 复制助手之外

移动、原位重命名、编辑内容、Calibre 导入或其他托管应用更新，应先生成对应的具体步骤并等待确认，再使用适合的工具。批量移动前检查冲突和回退方案；不把复制成功自动解释为授权清除来源。
