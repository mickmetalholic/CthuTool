---
title: CthuAgent
description: Toolkit distribution, Anki, English feedback, and Notion workflows.
---

Run `chc agent distribute` to distribute the selected Toolkit workflows.

Run `chc agent status` to see each skill's dependencies and which components
would be skipped. All six targets use the cthu gateway. Desktop targets also prefer local tools. The two card skills share the same Anki workflow.

## Anki connections

Toolkit prefers the active local Anki collection when AnkiConnect exposes its v1 API at `http://127.0.0.1:8765/api/v1`. Close Anki to use the configured remote MCP. Use the same AnkiWeb collection on both paths. AnkiConnect v1 reports when synchronization finishes or requires a decision in Anki. The Toolkit waits for completion before collection work and synchronizes immediately after each write.

ChatGPT Web uses one private CthuAgent app for skills and OAuth access to `https://mcp.shadowsnexus.com/mcp`. `chc agent distribute` manages five local agents. `$publish-chatgpt-plugin` stages and publishes Web skills independently. `chc agent status` and `chc doctor` cover all six targets. Notion uses the account's separate official connection. Desktop targets reach the same gateway if their initial local check is unavailable.

## Japanese Sentence Cards

Use CthuAgent's `$anki-create-japanese-card` for Japanese grammar sentence cards. It defaults to deck `0.Japanese::Japanese Sentences` and model `Japanese Sentence` for a grammar target.

It accepts either a marked grammar point:

```text
うちの課は女性がよく飲みに行くの**に対して**、男性は皆まっすぐ家に帰る。
```

Or a separate grammar point line:

```text
うちの課は女性がよく飲みに行くのに対して、男性は皆まっすぐ家に帰る。
に対して
```

When `tags:` is provided, or when a standalone line looks like a tag hierarchy, spaced hyphen hierarchy shorthand such as `新完全マスター - N３・文法 - 第１部・１１課` is normalized to `新完全マスター::N３・文法::第１部・１１課`.

## Japanese Vocabulary Cards

Use the same CthuAgent `$anki-create-japanese-card` skill for vocabulary targets. It defaults to deck `0.Japanese::Japanese Vocabulary` and model `Japanese Vocabulary`.

It accepts a vocabulary target marked with double brackets:

```text
子供が生まれて（うまれて）うれしかった**一方で**、[[重い]]責任（せきにん）も感じた。
```

Or a single bold target when no double-bracket target exists:

```text
子供が生まれて（うまれて）うれしかった一方で、**重い**責任（せきにん）も感じた。
```

The skill removes markup, preserves kana annotations, stores dictionary-form vocabulary in `単語`, and generates `穴埋め例文` by replacing the sentence surface form with a short English cue. After creation it shows the stored fields, note ID, and sync status in chat.

## English Expression Cards

Use CthuAgent's `$anki-create-english-card` for English expression cards. The skill defaults to deck `0.English` and model `English Expression`.

It accepts a marked expression:

```text
Nutrition labels can offer some helpful clues if you can **get past the maze of** information and jargon.
```

Or a separate expression line:

```text
Nutrition labels can offer some helpful clues if you can get past the maze of information and jargon.
get past the maze of
```

The `Sentence` field uses Anki cloze syntax with a short synonym or paraphrase hint. The `Explanation` field uses the existing English style with `Definition`, `Synonyms`, and `Other Examples` sections.

The Toolkit skills show the card fields, affected note IDs, and synchronization result in the conversation.

## English Speaking Skills

English speaking skills use the `english-` name prefix and the `English ·`
display prefix alongside the `anki-` and `notion-` skill families. Use
`$english-story-retelling` to draft a retelling exercise from a
personal story or source, or ask it to add the exercise to the Notion story bank.

## Unified Notion management

Describe the library and operation or invoke `$notion-manage` directly. One entry
point covers 28 libraries. Load only the relevant guides in `references/libraries/`.
The shared guides in `references/common/` cover duplicate checks, membership,
deletion impact, option changes and templates. Incomplete coverage blocks
creation and full-list replacement. Confirm dependent removals after reviewing
the impact. Explicitly selected missing entities use their own library workflows.
Each new page requires a verified live template from its own library, including
each selected relation. The skill reports the template and verification outcome
or a documented exception for Apps, Belongings or relation-driven Knowledge entries.
Use the offline preflight script where JavaScript is available and the same
checks manually elsewhere. Music enrichment can use the separate album resolver.
`references/metadata/covers.md` owns cover handling. The shared `metadata` skill owns public catalog order, identity checks, browser fallback and artwork selection. Library references retain field-specific rules, schema hints and relation permissions. Source: `cthuagent/skills/notion-manage/SKILL.md`.

Creation and requested name changes use verified original-language titles in their
original script. Books instead use the selected edition's published title: Chinese
translations use their Chinese edition title, and English editions their English title.
Translated titles remain useful for search and
matching. Channels, apps, people, and organizations use verified official/self-used
names; personal notes and inventory items retain the user's own labels.
Unrelated updates do not rename entries.

For each missing field try the current primary source first. When access fails or
the record is only partially rendered, try that same record in the host browser
before switching sources. Skip the browser when unavailable or when a complete
page lacks the field. Check all relevant primary sources before consulting
supplements. Match the work, edition and season and report material conflicts.
Verify dedicated catalog links independently on creation.

| Library | Primary sources | Supplemental examples |
| --- | --- | --- |
| Books | Douban for Chinese editions, Goodreads for English editions | Publisher, Open Library, Google Books |
| Comics | Goodreads for English editions or no mainland publication, otherwise Douban | Publisher, Bangumi, AniList, National Diet Library |
| Movies | TMDB Movie → IMDb → Douban | Wikidata, distributor |
| Dramas | TMDB TV → IMDb → Douban | TVmaze, broadcaster, Wikidata |
| Documentaries | TMDB → IMDb → Douban | BBC, PBS, producer |
| Animation | TMDB → IMDb → Douban | Bangumi, AniList, official site |
| Games | IGDB | Steam, GOG, console stores, developer |
| Music | MusicBrainz and Discogs by field | Apple Music, label, Bandcamp for supporting evidence |
| Knowledge | Original resource, GitHub for GitHub resources | None |
| Channels | Platform homepage | Official API, RSS |
| Apps | Official site, GitHub Releases, WinGet, Homebrew, official app stores | None |
| Belongings | User and inventory | Manufacturer for requested objective specifications |

Belongings Inventory records are personal possessions, not catalog entries:
recorded prices, dates, ownership, groupings, and locations must come from the
user rather than public product metadata.

## Notion Belongings Inventory

Invoke `$notion-manage` explicitly to find, add, update, move, or reversibly
remove physical belongings in the [Belongings Inventory](https://app.notion.com/p/7f6dfec720e54f2095ff10bc971a4e35)
database. The skill uses `references/libraries/belongings.md`, checks the live schema and
current records, and preserves separate items that happen to share a name or model.
It does not infer ownership, purchase price, acquisition date, or location from
shopping pages.

`Stored place` and `Contents` are self-relations for nested containers. The
skill resolves exact item/container identities, prevents containment loops,
verifies reciprocal links after moves, and does not silently change `Group` or
`Storage Category`. The schema's exact field name is `Prority` (not
`Priority`). Creation checks available Notion templates; if no suitable live
template exists, this inventory explicitly allows a no-template record, without
pretending an icon/template was applied. Existing icons, notes, and other
relations remain intact. Removing a container requires resolving what happens
to its existing contents before archiving/trashing it.

```text
$notion-manage 查找我的充电器，告诉我存放在哪个容器里
$notion-manage 将指定物品移入已有的收纳盒，保留其他属性
$notion-manage 添加一件新物品，按我提供的品牌、型号和价格登记
```

## Notion Book Library

Invoke `$notion-manage` explicitly to create, find, update, or reversibly
delete entries in the personal Book Library. The skill accepts natural-language
requests without a fixed format or a mandatory second confirmation. Ambiguous
books or editions are clarified before changing the affected record.

The skill checks the live schema, prevents duplicates, and reuses authors,
series, and access channels. Public metadata never supplies personal scores,
completion dates, or ownership. The page body remains for personal notes; the
skill does not automatically insert catalog blurbs or duplicate book details.

New entries use the default book template. Updates preserve existing content,
and failed template application falls back to repairing the shared book icon.
New books follow the shared cover workflow below. Query limits,
unresolved writes, and unsupported deletion are reported explicitly.

This replaces the former `$notion-maintain-books` entrypoint. Use
`$notion-manage` after distributing the Toolkit; it does not activate implicitly.

## Notion Channel Library

Invoke `$notion-manage` explicitly to add, find, update, or reversibly
remove YouTube, Bilibili, and Xiaohongshu entries in the personal Channel Library.
This replaces `$notion-add-channel`; the old entrypoint is removed. Requests use
natural language, without a required format or a second confirmation for clear
operations. Examples:

```text
$notion-manage 找出我收藏的 YouTube 科技频道
$notion-manage 给这个频道加上 AI 标签，保留原来的标签
$notion-manage 把这个主页加入频道库，自动选择合适的现有标签
$notion-manage 把 Chrome 当前标签页的频道加入频道库
```

Creation needs a supported channel homepage or an explicitly selected homepage
tab. Existing entries can be found by name, platform, tags, or Notion link.
Duplicate checks use platform identity; names and renamed handles alone do not
prove that two accounts are the same. Videos, notes, search pages, and unresolved
short links require a channel homepage instead.

Channel `Videos` links only video records in Knowledge Vault.

Tag additions and removals preserve other tags; explicit replacement uses the
requested set. Shared batch tags and per-item overrides are supported. Valid
supplied tags need no further confirmation or content-based reconsideration.
Explicitly delegated automatic classification uses existing options when clear;
otherwise missing, invalid, or ambiguous tags are clarified for the affected item.

Creation uses the matching platform template. Updates preserve existing notes,
and failed or unsupported template application falls back to a verified platform
icon where possible. Batches report each item's outcome and allow independent
ready items to complete. Uncertain writes are checked before retries.

For an explicitly attached tab, read only the requested channel without
navigation. A blocked, unsupported or changing tab requires a ready homepage
or URL. For public lookup failures the agent may open the matching homepage
in a separate task tab. Notion-only queries need no browser.
Deletion affects only Notion records through available reversible trash/archive;
it never follows, unfollows, or changes platform accounts. Unsupported operations
and incomplete query coverage are reported explicitly.

The platform icon and existing covers are preserved. Videos currently targets Knowledge
Vault, not a separate video database. Explicit relation edits resolve existing
records and change only requested memberships; no video import or related-page
creation is performed.

## Notion Comic Book Library

Invoke `$notion-manage` explicitly to create, find, update, or reversibly
remove comic entries. Natural-language requests need no fixed format or redundant
confirmation when the target and operation are clear.

The skill uses the live schema and preserves multiple authors, access relations,
notes, and personal scores. Whole works, parts, volumes, and editions are distinct:
a volume reference alone does not authorize splitting or renaming a work-level
entry. Publication completion and finishing one volume do not imply that you have
read the entire work. No absent classification, series, finish-date, or progress
fields are added automatically.

Creation uses the comic template and verifies its shared icon, repairing it when
application fails. Each new entry follows the shared cover workflow below. Representative volume art
is labeled for work-level entries. Deletion uses supported reversible Notion
trash/archive only; incomplete queries and unverified writes are reported.

Skill source: `cthuagent/skills/notion-manage/references/libraries/comics.md`.

## Notion Music Release Library

Use `$notion-manage` for lightweight query, creation, updates, and
reversible removal in Music Release, including albums, singles, and EPs. It replaces
`notion-maintain-album` and runs only when manually invoked. Natural-language
requests are sufficient; clear instructions do not require a second confirmation.

MusicBrainz Release Group identifies the work and supplies core metadata; Discogs
Master provides cross-validation and Genre/Style. Concrete editions and reissue
dates never replace the original release identity/date, and partial dates are not
padded. Classical releases do not set Artist or Genres; empty values are intentional.
Their credits use Conductors, Performers, and Works. For non-classical releases,
Artist relations use verified existing People Vault pages. Ambiguous
identities are clarified, and existing options are reused without schema changes.

Creation uses the live template, repairs its consistent icon when necessary, and
sets its cover through the shared cover workflow below. Updates preserve
unrequested fields, notes, and covers. Explicit requests can change Status,
Listened Date, and Score; Rating remains a read-only formula. Removal uses
reversible trash/archive when supported, otherwise the skill provides manual links.
Query coverage and incomplete write verification are disclosed.

The existing skill-local MusicBrainz/Discogs resolver remains an optional enrichment
helper. It is not required for routine queries or listening-field edits. Discogs
search through that helper requires `DISCOGS_TOKEN`; unavailable sources are
reported rather than invented.

## Notion Movie Library

Use `$notion-manage` explicitly to query, add, update, or reversibly remove
movies. Natural-language requests are sufficient; clear instructions authorize
scoped changes without a mandatory second confirmation.

The skill discovers live data sources, fields, options, and templates. Metadata
uses `Name`, `Genres`, `Release Date`, and canonical `IMDb`/`TMDB` URLs. Movie
identity is checked against remakes, sequels, and TV entries before writing;
existing identities are deduplicated and incomplete query coverage is disclosed.
Public metadata comes from agent-native web tools, with no backend or direct API
requirement. Ordinary library queries stay within Notion unless enrichment is requested.

Director and Cast can link verified existing People Vault records; missing or
ambiguous people require clarification. Personal Status, Watched Date, Score, and
Is in Library change only as requested; Rating and In Library remain formulas.
Public ratings never become personal scores, and release dates are distinct from
viewing dates. Unrequested values, notes, and uploaded covers are preserved.

Creation uses the live template, repairs the consistent icon when necessary, and
sets its cover through the shared cover workflow below. Removal
uses reversible trash/archive if supported, otherwise the skill returns manual
page links. Writes are verified and uncertain results are reconciled before retry.

## Notion Drama Library

Use `$notion-manage` explicitly for lightweight query, creation, updates,
and reversible removal. Clear natural-language requests authorize scoped changes
without a mandatory second confirmation. The skill discovers the live schema,
options, and template and discloses incomplete query coverage.

Multi-season dramas use one entry per season, named with the original series title
plus Season N and a numeric `Season Number`, with separate episode counts, premiere dates, statuses, and scores.
Each season uses its matching TMDB TV season poster. Missing season posters are
reported without substituting a general series poster or another source automatically.
Existing whole-series records are not migrated incidentally; specials require a request.

Series, seasons, parts, and specials remain distinct. Shared series-level IMDb or
TMDB TV URLs do not alone prove duplicates; title, year, and season scope are
reconciled. The live `Douban` URL field stores verified Douban references; the old
`Reference` field is absent. Episodes and
Release Date match the selected unit; aired counts are not silently treated as
final totals, and partial dates are not padded.

Category and Genres reuse current options. Director, Cast, and Writer are maintained
manually by the user and excluded from routine enrichment; explicit edits link verified
existing People Vault records without incidental people creation. Status, Watched
Date, Score, and Is in Library stay under user control; Rating and In Library are
read-only formulas. Research & Archive is a status, not a removal operation.

Creation uses the live template and checks its consistent icon, following the shared cover workflow below. Updates preserve unrequested
values, notes, and covers. Removal uses reversible trash/archive if supported,
otherwise returns manual page links. Mutations are verified before reporting success.

## Notion Video Game Library

Use `$notion-manage` explicitly for query, create, update, and reversible
removal. Clear natural-language instructions authorize scoped changes without a
mandatory second confirmation. The skill discovers the live schema and template,
checks duplicates, and discloses incomplete query coverage.

Game identity distinguishes base games, DLC, remakes, remasters, ports, and editions.
IGDB links and release dates must match the selected scope. Developer and Series
link verified existing records. Owned On reflects only user-specified ownership;
adding another owned platform does not automatically create a duplicate game.
Game relation schema hints live in `references/libraries/game-relations.md`. `Playable On`
derives owned access channels’ devices, not all supported platforms.

Score, Playtime (h), Purchase Price, Last Played At, Finished At, and Status stay
under user control. Public scores, store prices, and completion estimates are not
personal values. Hours and currency must be clear. Rating, Playable On, and
Emulators are read-only, and related databases are not modified incidentally.

Creation uses the live template and checks its consistent icon, following the shared cover workflow below. Updates preserve unrequested values,
notes, and covers. Removal uses supported reversible trash/archive or returns manual
links; removing ownership is distinct from deleting the game. Writes are verified
and uncertain outcomes are reconciled before retrying.

## Notion Knowledge Vault

Use `$notion-manage` explicitly for lightweight query, create, scoped
property/body updates, and reversible removal. Clear natural-language requests
authorize scoped changes without mandatory repeated confirmation.

The skill discovers live fields and templates. The source URL property is distinct
from the Notion page URL; Type(Manual) is writable and Type is a formula. Category,
Source, and status use existing options. Resource identity preserves lesson,
version, release, and edition distinctions; personal notes can have no source URL.

For ordinary entries select templates by their type defaults and verify icons.
Magazine articles use Publication and the news icon. Podcast episodes use
Podcast Show and the radio icon. Leave the manual type empty for both.
Skip ordinary templates for these two cases and verify the computed Type.

Ordinary metadata collection preserves body content. Explicit note edits or summaries
stay within the requested scope and cite sources without inventing personal insights.
App, Magazine, and Podcast link existing records without incidental related-page
changes. Status Archived is distinct from deletion; ambiguous archive requests are
clarified. Queries disclose incomplete coverage and writes are verified before success
is reported.

### Review due notes

Run `$notion-review-notes` with the Notion connector available. Choose a category
to see its due notes, then give the note number and one of `Remembered`,
`Partially Recalled`, or `Forgotten`. The skill records the date and applies the
same stage changes as the Notion buttons, then refreshes the due list. You can
reply in Chinese, for example `第 1 条复习完了，记得`.

## Notion Documentary Library

Use `$notion-manage` explicitly for lightweight query, creation,
scoped updates, and reversible removal in the Documentary Library.

The skill distinguishes films, series, seasons, and episodes, verifies IMDb and
contextual title matches, and does not treat a shared parent-series URL as a duplicate.
It discovers live Type, Series, and Topics options. Status, Watched Date, and Is in
Library are personal fields; In Library is a read-only formula.

Creation uses the live template, verifies the uniform gray document icon, and
sets its cover through the shared cover workflow below. Updates preserve unrelated
content and covers; unsupported icon repair or removal is reported with page links.

## Notion Animation Library

Use `$notion-manage` explicitly for lightweight query, creation, scoped
updates, and reversible removal in the Animation Library.

The skill distinguishes series, seasons, films, specials, and adaptations; IMDb
matches and episode counts must describe the requested unit. Director, Writer, and
Cast link verified existing People Vault records, preserving voice-language versions.
Status, Watched Date, Score, and Has Document remain personal fields; Rating is a
read-only formula. Research & Archive status is distinct from page removal.

Creation uses the live template and verifies its gray movie-clapboard-play icon,
repairing it where supported. Covers follow the shared workflow below. Updates preserve unrelated fields, notes, covers, and credits.

## Notion App Vault

Use `$notion-manage` explicitly for lightweight query, creation, scoped updates,
and reversible removal of App Vault records. It does not install or uninstall apps.

The app URL is currently exposed as userDefined:URL, distinct from the Notion page
URL. Platform and Tag reuse live options and preserve unrelated memberships;
Knowledges links verified existing Knowledge Vault records. Product and publisher
identity distinguish similarly named apps, editions, extensions, and shared domains.

No template was returned during discovery. The skill rechecks availability, uses a
live template when available, and reports absence otherwise. Existing branded icons
are preserved; new or missing icons use the corresponding official website's verified
favicon/apple-touch-icon. Unavailable icons are reported without a generic fallback.

## Shared People & Organizations

The unified skill reads `references/libraries/people-organizations.md` when a requested library
operation needs entity matching or creation. This is the former People Vault, shared
by books, comics, film/TV, animation, music, and Classical Work relations.

Individuals, including musicians, use the gray user template. Bands use
electric-guitar and organizations use the Organization template with the
friends icon. Verify the live IDs and icons. Template and icon results
are verified; missing/failed application is disclosed. Existing related-record
permission limits and unrelated cross-library memberships remain intact.

## Authoritative Sources

- Plugin README: `cthuagent/README.md`
- Book Library skill: `cthuagent/skills/notion-manage/references/libraries/books.md`
- Distribution tests: `apps/cli/tests/unit/cthuagent.test.ts`

## Notion cover workflow

For new media entries and requested cover changes, follow the source order in
`references/metadata/covers.md`. Check the original page in the host browser
when the image could not be retrieved. Verify the edition or season before
using supplemental artwork. Multi-season dramas require the exact TMDB season
poster. A documentary image from Douban always requires manual handoff.

Set verified image URLs through the connected Notion tool. When a URL is
rejected, use the connected upload flow where supported. Otherwise provide
the matching image or source and the Notion page link for manual setup.
The Toolkit workflow does not use `NOTION_TOKEN`.
Cover writes are refetched to verify success.
Existing covers are preserved unless replacement is requested. Knowledge, channels,
apps, and people/organizations need no covers; their icon rules remain separate.

## NAS library

The five local targets include `nas-library`. Search checks the authorized UGOS endpoint and verifies ranked multilingual matches. Use `audit-nas.mjs` on a single work for read-only media checks. Add `--checks metadata,ignore,subtitles,health` for sidecar, exclusion and stream evidence. XML parsing requires Python 3. Media probing requires ffprobe and optional decoding requires ffmpeg. Use `compare-libraries.mjs` with local Emby, Jellyfin and Plex exports for a JSON or Markdown report. See the skill's `references/media-validation.md` for the snapshot contract. Use `plan-nas.mjs` to preview an explicit copy plan. Only `import-nas.mjs` with the confirmed plan hash can execute a copy. Requested Notion comparisons use the host connection for read-only lookups. ChatGPT Web includes shared `metadata` without the NAS scripts.
