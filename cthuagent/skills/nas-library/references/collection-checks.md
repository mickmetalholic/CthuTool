# Read-only collection checks

Apply the [NAS scope rules](../SKILL.md) first. Use one verified work folder, edition or course module at a time. Run from the installed skill directory. These commands use the same SMB path and traversal checks as the other inventory tools. They never open a game binary or follow references outside the file list.

~~~sh
node scripts/audit-collection.mjs --kind game --root "//KAELTHAS/04.Sony 2/PlayStation/<one game>"
node scripts/audit-collection.mjs --kind volume --root "//KAELTHAS/01.Comics/Manga Library/<one edition>" --first 1 --last 12
node scripts/audit-collection.mjs --kind lesson --root "//KAELTHAS/00.Sports/Basketball/<one course module>"
~~~

- For game use the owning folder. Review CUE, GDI and M3U/M3U8 references reported as missing, external, ambiguous, self-referential or differently spelled. A zero reference count is not proof of completeness. Descriptors over 1 MiB, unsupported syntax and unreadable text need manual review. Check other companion formats separately.
- Select issue for #001, volume for 第01卷 or 第01册, chapter for 第001话, and lesson for leading lesson numbers. Check one numbering system per run. Give both --first and --last only for a verified consecutive range. Without them MissingCandidates is null. Inspect overlaps, outside-range items, unclassified entries, other files and skipped paths. Preserve specials, fractions, compilations and alternative editions. These are filename candidates, not page, archive or playback verification.
- Never use a number collision to authorize deletion. Follow the owning guide for identity checks and the [import workflow](import.md) for any proposed changes.
