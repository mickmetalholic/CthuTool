# Basketball library

Scope every search and inventory to `00.Sports/Basketball` or a narrower path. Resolve the live share and check existing siblings before proposing names. Paths below are relative to Basketball. Apply the [NAS approval workflow](../SKILL.md#plan-and-approve-writes) to all changes.

## Choose the destination

| Content | Location |
| --- | --- |
| New or unresolved material | `Inbox/` until classified. Preserve the Inbox folder when clearing it. |
| Game recordings, alternate broadcasts and All-Star events | `NBA/Games/<season>/` |
| Season compilations and player mixtapes | `NBA/Highlights/<season>/` and `NBA/Highlights/Players/` respectively |
| Several cuts of one highlight or a video with subtitles | Keep the set together under `NBA/Highlights/<title>/`, e.g. `麦迪时刻 (2004-12-09)/`. |
| Ceremonies and speeches | `NBA/Events/`. Group a multi-file event under `YYYY-MM-DD - Event Name/`. |
| Documentaries and TV programs | `NBA/Documentaries/` and `NBA/Shows/` respectively |
| Instruction and drills | `Training/` |
| Files explicitly approved for removal review | `待删除/`. Exclude from ordinary inventory and cleanup. Inspect only when in scope. |

Classify by the recording itself. A full game belongs with its season even when downloaded with a player's short clips. Keep the original language of titles. Use ` - ` between fields outside game filenames, `YYYY-MM-DD` for known dates, and lowercase extensions. Examples include `2015-16 - Top 100 Dunks.mp4` and `Larry Bird - Ultimate Mixtape.mp4`. Preserve subtitle language tags and matching artwork stems when renaming a video.

## NBA games

Use the actual NBA season in `YYYY-YY` form, including across calendar years. For example, the February 2001 All-Star Game belongs to `2000-01`. Keep the season layer even for a single game.

- Use `Regular Season/`, `All-Star/` or `Playoffs/<round> (Team A vs Team B)/`. Put the All-Star Game and weekend competitions together under `All-Star/`. Reuse the existing series directory even when home court changes.
- Round labels are `R1`, `ECSF`, `WCSF`, `ECF`, `WCF` and `Finals`. Verify the conference before expanding a generic label such as `ConfSemis`.
- Start filenames with `NBA.YYYY.MM.DD`. Use the examples below for stage and game number. Match the existing game stem and team order across editions. Use English team names separated by `.vs.`. Keep verified play descriptions, broadcaster, cut, resolution and release details after the matchup. Omit unknown fields.

~~~text
2004-05/Regular Season/NBA.2004.12.09.Spurs.vs.Rockets.T-Mac.13pts.in.35s.avi
2008-09/Playoffs/WCSF (Lakers vs Rockets)/NBA.2009.05.04.Playoffs.WCSF.G1.Rockets.vs.Lakers.mp4
1990-91/Playoffs/Finals (Bulls vs Lakers)/NBA.1991.06.05.Finals.G2.Lakers.vs.Bulls.NBC.320x240.avi
2000-01/All-Star/NBA.2001.02.11.AllStar.Game.East.vs.West.Extended.352x272.avi
2014-15/All-Star/NBA.2015.02.14.AllStar.SkillsChallenge.ts
~~~

## Training videos

- Keep one folder per course or instructor. Store standalone drills in `Basketball Drills/` and unrelated one-offs in `其他/`. Keep `Better Basketball/` flat, including its shot chart. Avoid creating a folder for every individual technique.
- Group distinct series within a player's folder, such as `科比/Signature Moves/`, `科比/科比门徒/` and `韦德/Training Days/`. Leave unrelated lessons directly under that player. Preserve separate demonstrations, walkthroughs and language versions.
- Use `NN - Lesson title.ext` for numbered lessons. For multiple versions append a useful differentiator, e.g. `25 - 防持球人基本技术 - 352x264.flv`. Keep meaningful part labels. Strip download-site prefixes, promotional text, repeated separators and duplicate extensions. Never assign episode numbers by sort order.
- For generic or missing titles, use local `ffprobe` to check duration and streams, then sample frames with `ffmpeg` in a local temporary directory. Check the opening title card first. Skip recaps and next-episode previews. If the card is missing, use clearly legible section captions and mark the title as descriptive in the plan. Record timestamps or frame evidence. Leave uncertain names pending.
- Check compilations at chapter boundaries throughout the video. List verified nonconsecutive episodes explicitly, e.g. `基础技术篇选集 - 01、04、05、08、09、10.flv`. Preserve gaps, alternate cuts and standalone episodes. Flag unexpectedly short files for review.

## Compare editions before cleanup

1. Compare file size and SHA-256 for exact copies. For similar recordings, compare duration, resolution, audio tracks and representative frames near the start, middle and end. Check game clocks, broadcast graphics, commentary, pregame coverage, interviews and credits. If seeking produces artifacts, decode from an earlier point before diagnosing damage.
2. Retain distinct broadcasts, extended cuts, segments and higher-quality excerpts alongside the same game. Use verified suffixes such as `TNT`, `Extended` or `Part.B`. A shorter cut or lower resolution alone cannot establish redundancy.
3. For a suspected preview, compare corresponding frames and watermarks against the retained video. Report a matching preview as overlapping content. State the limits of sampling. A temporary filename alone is insufficient evidence.
4. For each cleanup candidate show both paths, the evidence, the retained version and the proposed action. Keep uncertain files in place. Moving approved candidates to `待删除/` does not authorize deletion. Check for collisions, preserve the originals until the approved action, then verify bytes and SHA-256. Keep directory changes separate from filename-only requests.

For a scoped read-only check use [collection checks](collection-checks.md) in lesson mode.
