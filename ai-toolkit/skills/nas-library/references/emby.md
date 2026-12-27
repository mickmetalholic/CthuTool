# Emby 入库规则

适用于各地区 TV Shows、Animation、Anime、Documentaries、Movies 共享。以下是针对本库选择的兼容命名约定，不表示 Emby 只支持这一种格式。入库计划必须展示实际名称，用户确认后才能写入。

## 系列、季度与集数

~~~text
<共享>\Series Title (Year)\Season 1\Series Title S01E01.ext
<共享>\Series Title (Year)\Season 2\Series Title S02E01.ext
<共享>\Series Title (Year)\Specials\Series Title S00E01.ext
~~~

- 系列年份使用首播年份；季度目录沿用同作品现有的 Season 1 / Season 01 等兼容形式。一般采用 Season N。
- 动画/动漫/连续纪录片按系列处理；独立动画电影、单部纪录片按下方单片结构处理，不能只按共享名称决定。
- 标题语言遵循用户本次要求和已存在的同作品标题；新作品参考同类目录的语言与命名习惯。不要擅自把整个库翻译或改名。
- 核实准确作品、首播年份、季度和集数；需要时查官方/元数据提供方资料。动漫的绝对集数、分割季度、播出顺序/光盘顺序不能靠数字大小猜。采用哪个顺序应在计划中说明。
- 特别篇用已核实的 S00E## 映射；花絮/访谈等放对应 Extras 等兼容目录。无法确认身份的 SP 或剧场版列待决项，不能编造特别篇集数。
- 多集同文件可用 Series Title S01E01-E02.ext；确认实际覆盖范围，不为重命名拆分、拼接或转码。
- 同一作品已存在带 [tmdbid=...] / [tvdbid=...] 等目录时沿用它；新 ID 必须核实，避免形成第二套同作品目录。

## 单片

~~~text
<共享>\Movie Title (Year)\Movie Title (Year).ext
<共享>\Movie Title (Year)\Movie Title (Year) - 1080p.ext
<共享>\Movie Title (Year)\Movie Title (Year) - Director's Cut.ext
~~~

一片一目录。多个画质/剪辑版本保留区别，版本后缀在计划中说明；不要覆盖或当成多余文件删除。影片年份使用作品上映年份，不照搬资源下载时间。

保留原容器及扩展名；不顺带转码、封装、删音轨、改字幕编码或压缩。确需这些操作时单独说明并等待确认。蓝光/DVD 原盘保持 BDMV/VIDEO_TS 结构，不能用普通逐集改名规则打散。

## 字幕及附件

- 外挂字幕与对应视频同名主干，可添加准确的语言、default、forced 等标签。示例：Series Title S01E01.zh-CN.srt 或 Movie Title (Year).en.srt。
- 保留本库已有、已识别的语言/文字标签；不要未经检查把简繁或语言互换。SUB/IDX 配对保留；.sup 可能是 PGS 字幕，不能视为重复视频。
- 字幕、封面、NFO、花絮和原始备份必须分别列进计划，明确随视频复制、保留原位或待决。不能只列视频却隐式处理附件。
- 处理非法 Windows 文件名字符时参考现有库的全角替代等做法，展示改名前后；避免不同名称规范化后撞名。
- 不覆盖已有海报、NFO 或字幕。对现有文件进行修改也要单独获得具体计划的确认。

## 只读检查

在 SMB 上指定单一作品的目录，不对整个共享运行。先用 `metadata` 核实编号顺序和已发行的连续集数。只知道文件名时省略 `--season` 和 `--episodes`，此时只列出已识别集号，不推算缺集。

~~~sh
node "<skill-dir>/scripts/audit-nas.mjs" --root "//KAELTHAS/<共享>/Series (2020)" --season 1 --episodes 12
node "<skill-dir>/scripts/audit-nas.mjs" --root "//KAELTHAS/<共享>/Film (2020)" --movie --verify-duplicates
~~~

- 每次只核对指定季从 1 到总集数的连续编号。识别 S01E01、S01E01-E03 和 S01E01E03，S00 单列。绝对编号、拆季、非连续编号、未分类文件、花絮和原盘等另行核实。`MissingCandidates` 只是待查集号，不能据此直接补档。
- `VersionCandidates` 列出同一集或同一电影目录里的多个文件。`--verify-duplicates` 对候选中同大小文件计算 SHA-256，只有摘要相同才确认内容相同。不同剪辑、分盘、画质均原样保留。
- 核对孤立字幕、可能缺少 IDX/SUB 配对、没有同主干外挂字幕的视频，以及附件和跳过目录清单。单独的 SUB 可能是文本字幕。文件名检查无法识别内嵌字幕、解码问题或海报内容，不能据此断言缺少字幕或内容完整。

## 官方依据

核实于 2026-10-31。遇到此处未覆盖的形式，再查对应官方页面。

- [TV Naming](https://emby.media/support/articles/TV-Naming.html)
- [Movie Naming](https://emby.media/support/articles/Movie-Naming.html)
- [Subtitles Naming](https://emby.media/support/articles/Subtitles.html)
