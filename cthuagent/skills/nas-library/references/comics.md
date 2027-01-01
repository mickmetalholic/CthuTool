# Comic, Manga and Manhua libraries

Apply these conventions only inside the three Library roots below. Use the exact live spelling `01.Comics/Comic Library` for Comics. For Inbox, Archive and every other directory use the [general workflow](../SKILL.md). Do not reorganize staging areas or expand an audit to them unless requested.

Identify the work, creators, publishing tradition, run and edition before naming anything. A translation stays with the original work. A Chinese edition of a Japanese manga belongs with its manga editions. Check the title page, imprint, existing catalog information and nearby names. Use the metadata skill for uncertain public identities. Preserve verified local aliases.

## Comic Library

- Follow `<publisher>/<family or Crossovers>/<series>/<edition>/` for established publisher trees. Match existing series names. Distinguish relaunches with the verified run year or the existing `Vol.5` style. Keep the run separate from the volume number of a collected book.
- Use an existing franchise root for a franchise collection. A standalone graphic novel can use `<title>/<title> - <creator>.cbz`. Do not add publisher or character layers to every standalone work.
- Separate original issues, translations, annuals, specials and collected editions. Keep translators or groups in the edition name when they distinguish releases. Preserve issue zero, decimals, suffixes and legacy numbering. Use three digits for regular issues and two for volumes unless the run already has a different consistent width.
- Keep `Reading Lists/` and its supporting materials out of issue counts. Check reading lists, path maps and other references before changing a referenced path. Include affected references and proposed repairs in the plan. Leave the move pending if it would break links outside the approved scope.

~~~text
DC/Batman/Arkham Reborn/English Issues/Issue 001.cbr
DC/Crossovers/Superman-Batman/Chinese Scanlation Collected Issues/Issue 001–006 (Collected).cbz
Marvel/Avengers/Avengers/Chinese Scanlation (Group)/Vol.5/Issue 035.cbz
Warcraft/Warcraft Legends/Chinese Collected Edition/Volume 01–05 (Collected).cbz
~~~

## Manga Library

Use `[Creator] Original Title (Chinese alias)/Edition/`. Keep original script and punctuation, omit a redundant or unverified alias, and preserve creator order, e.g. `[Writer・Artist]`. Distinguish the original, remake, spin-offs and adaptations. Reuse the existing work folder across languages.

Describe each edition using known region, language/script, publisher or translation group and release type. Keep serial chapters, tankōbon, complete editions, color editions, extras and data books distinct. Preserve source chapter numbering when editions diverge.

~~~text
[井上雄彦] SLAM DUNK (灌篮高手)/日文版 集英社 单行本/第01卷.cbz
[岸本斉史] NARUTO -ナルト- (火影忍者)/台湾繁体中文版 东立版 单行本/第01卷.cbz
[CLAMP] xxxHOLiC (四月一日灵异事件簿)/简体中文版 bilibili 数字版 拆话版/第001话.cbz
~~~

## Manhua Library

Use `[Creator] Chinese title/Edition/`. Preserve credited pen names and original script. Add an alternate title in parentheses only when useful. Distinguish regional editions, publishers, web serialization, print scans, digital releases and bound collections. Add a subseries or arc only if supported by the edition. Named stories may keep their titles without invented numbers.

~~~text
[壁水羽] 端脑/简体中文版 网络连载合集/第001-010话.zip
[许辰] 镇魂街/简体中文版 合订本/第01–05册（第一季合订）.zip
[王澤] 老夫子/中文版 长篇扫描版/古老村/古老村.zip
~~~

## Numbering and checks

1. Follow the unit printed in the edition. For new sequences use `第01卷`, `第01册` or `第001话`, widening for longer runs. Preserve fractions, parallel numbering, part labels and named extras. Keep existing consistent range punctuation within a set. Only mark a contiguous range after verifying coverage.
2. Inspect archive listings and, when needed, title pages, contents, first and last pages and page order. Preserve the actual format and extension, internal filenames, nested folders, `ComicInfo.xml`, covers, jackets and credits. Do not silently convert ZIP/RAR to CBZ/CBR, repack, rotate, split or merge. Report encrypted or unreadable archives as unverified.
3. Audit each edition and numbering system independently. Report gaps, overlaps, duplicates, unknown mappings and extras separately. A volume and its serialized chapters can cover the same material while both remain valuable. Never infer completeness from the largest number or archive count alone.
4. Before any write show old and new paths, edition evidence, companion files and conflicts. Check case, Unicode and punctuation collisions. Apply the [import and verification rules](import.md) and preserve alternate releases.

For a scoped read-only check use [collection checks](collection-checks.md) in issue, volume or chapter mode.
