# 会话与成果记录

## state 与续接

首次实际提交提纲或答案时建 Session ID：`YYYYMMDD-HHmm-<lesson>`，日期按用户时区；同一所选范围未结束则沿用。发题可先保存待回答条件，不制造作答记录。

| 文件 | 主要内容 |
|---|---|
| `profile.md` | 稳定目标与偏好 |
| `progress.md` | Session ID、课程／角色／环节、允许提纲与目标表达、已回答追问数、待回答原题、下一步，以及 ID→Retelling 文件／日期标题映射 |
| `sessions.md` | 实际目标、用户证据、提示、修复／迁移、两组结果提供情况与成果定位 |
| `repertoire.md` | 实际使用／采用的表达、反复问题、复习与沉淀候选 |
| `checkpoints.md` | 跨会话的独立、迁移、保持与持续问题 |

上述文件均位于 Obsidian 库根目录 `state/coach-english-englishpod/`，通过选定的 Obsidian MCP 访问。及时保存实际提交和新待回答题，续接沿原环节，不重问已完成任务。重练已完成角色另建会话，保留首次完成日期；三角色均有实际循环结束记录才记整课完成，最近复习日期只在新作答后更新。

## Retelling 定位与布局

定位当前课唯一 `*Retelling.md`，完整读后局部更新，保留 frontmatter、旧正文／Model Summary、链接和 footer。缺失时成果暂存在当前 session 并注明，不擅自创建课程文件或伪造链接。

会话只用 `## YYYY-MM-DD`，角色用下一级标题。日期按开始日，跨日续接仍更新原段；同课同日另一会话用 `YYYY-MM-DD（2）` 等。Session ID 及其映射只放 state，不向课程笔记添加包装标题、时间、课程号、Source 或 Selected roles 等重复元数据。

每个实际执行角色按下表顺序累积已有成果，不预铺空模板：

| 小节 | 保存内容 |
|---|---|
| `Keyword Outline` | 用户关键词及必要事实提示 |
| `Initial Version` | 完整用户首稿，保留原文 |
| `Discussion` | 问答短摘要、数量与提示 |
| `Repair Log` | 用户片段、问题／原因、短练习及各轮结果，不复制完整中间稿 |
| `Final Learner Version` | 用户最后一次完整重述 |
| `Final Version Assessment` | 对应文字区间、优势、差距和提示条件 |
| `Independent Model Answer` | 原角色任务完整教练示例 |
| `Improvement Analysis` | 最终版本对应的提升对比 |
| `Transfer` | 新题、用户完整迁移首答、提示及结果 |
| `Transfer Assessment` | 首答独立评分、优势与差距 |
| `Transfer Model Answer` | 迁移完整教练示例 |
| `Transfer Improvement Analysis` | 迁移首答对应的提升对比 |
| `Result` | 简短结果、剩余重点与下次行动 |

两组都保持“用户答案 → 评价 → 示例 → 提升点”相邻。示例标作者，评分／对比标准见 [评估协议](assessment-rubric.md)。同义旧小节原处更新，不新建重复节；只据真实原文补写评价，不改历史用户答案。

## 更新与验证

用户完成哪一环就记哪一环；目标表达只记待尝试，不能记掌握。继续修复时最终重述及其评分可更新，初稿保留；迁移重做另记，不覆盖首答或用重做分数替换首次表现。两份示例和对比在实际提供后才标完成，中途停止保留缺项。

写入后核对日期段唯一、ID 映射正确、目标内容存在、旧答案与正文保留。失败如实说明并留续接信息；“本次不记录”不写 state、Retelling 或永久笔记。
