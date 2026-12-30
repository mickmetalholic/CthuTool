# Tech Learning queries

Use only the Tech Learning graph and the connection selected by `logseq`.
Keep queries read-only. Never start a lesson, initialize tasks, or save
categories, tags or an index to the graph.

## Identify study items

Prefer `list_learning_topics` with `{}` when available. Check `scanned`,
`counts`, `conflicts` and `unreadable`. Otherwise enumerate all pages,
following pagination, and read their headers and relevant outlines. A text
search alone cannot establish the full inventory.

Include Markdown pages under `pages/` with exactly one header `status::`
whose value is `#NOW`, `#LATER` or `#DONE`. Ignore journals, block properties
and untracked pages.
Report repeated or conflicting statuses and unreadable pages separately.
When coverage is incomplete, qualify counts and zero results accordingly.

## Filter before grouping

- **Status.** 在学 means `#NOW`, 待学 means `#LATER`, and 已学完 means
  `#DONE`. Include all requested statuses, or all three if unspecified.
  For “待学” or “还没学的”, distinguish paused from untouched topics.
  For “还没开始”, keep only `#LATER` pages
  with no study markers. Positive `todo` or `done` counts indicate paused
  work. If counts are missing, check direct knowledge blocks under outline
  chapters. A `next` block alone says nothing about prior study.
- **Subject.** Match what the page teaches, using its name, aliases and
  chapter headings. Resolve abbreviations, translations and narrower areas.
  Read relevant outline blocks and legacy goals when the summary is unclear.
  An incidental link or example alone is insufficient. For explicit keyword
  searches check titles, aliases, outline nodes, inline links and legacy goals.
  Read the pages as needed because the inventory only summarizes the outline.
- **Combine.** Intersect status, subject and keyword conditions, then apply
  exclusions. Evaluate each page across subjects before choosing a display
  group. For example, Claude Code can appear under Developer Tools and still
  match “AI 编程有哪些”. A page that only mentions Claude Code as an editor
  would not qualify. Count overlapping matches once by path.

For a follow-up like “展开第二类”, reuse that group's scope and prior filters
with current page data. For a new subject query, search
across the inventory again. For a recommendation within a subject, pass
the matching candidates to the coach's existing selection rules only when
the coach is active. Keep a list request separate from recommendations.

## Present the results

1. Give the filtered total and status counts, including explicitly requested
   statuses with zero matches. Report zero directly if nothing matched.
2. For broad lists, choose concise subject names from the actual outlines.
   For example, split frontend into frameworks and build tools when useful.
   Keep related items together and reuse the user's labels. Assign each
   page to one primary subject by its main learning goal. Include unclear
   items under “Unclassified”. Show subject counts first and verify they
   sum to the filtered total.
3. Unless the user asks only for counts or a summary, list every match
   under its status (`#NOW`, `#LATER`, `#DONE`), then subject, then by name.
   Omit redundant headings for a single status or subject. Use compact
   page links or exact titles and flag paused items. Mark `#DONE` complete.
   For detailed lists include Status, Item, Scope and Location. Summarize
   scope from the outline or legacy goals, marking missing scope unrecorded.
