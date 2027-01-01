# Subtitle and audio review

~~~sh
node scripts/audit-nas.mjs --root "//KAELTHAS/<share>/Show (2020)" --checks subtitles,health
~~~

The filename pass pairs by the longest same-directory stem. Inspect unpaired IDX/SUB, orphan tracks and full stems shared across containers. A .sub may contain text. The optional subtitle check reads SRT, ASS, SSA and WebVTT up to 4 MiB each, reports empty files, suspicious text, language suffixes, invalid cues and last cue time. UTF-8 and BOM-marked UTF-16 are supported. Other encodings require separate review. No decoding or automatic renaming of bitmap tracks.

With health enabled, compare last cues against each matching file. Differences of five minutes or more are candidates. Credits, partial dialogue and alternate cuts can explain them. Compare actual matching dialogue at the beginning, middle, end and transitions. Keep insufficient samples distinct from measured drift. Never transfer timings between cuts based only on a common episode number.

Compare stream indexes, channels, titles, tags and actual server menus. Check language by representative audio or subtitle text before changing tags. Avoid guessing from country, default player label or filename. A single stereo stream may have two languages. Keep default, forced and hearing-impaired tracks distinct. Use the subtitles skill for an explicitly requested language or timing workflow. Preserve originals and require a separate approved plan before rewriting.
