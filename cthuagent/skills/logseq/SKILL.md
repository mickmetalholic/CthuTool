---
name: logseq
description: Search and maintain Logseq pages, blocks and journals in Reading and Tech Learning. Use for Logseq notes and queries about technical study items by status or subject, including 在学 and 待学.
---

# Logseq

Choose the graph from the user's explicit choice, page reference, or task.

| Connection | Scope |
| --- | --- |
| `logseq-reading` | Books, articles, highlights and reading notes |
| `logseq-tech-learning` | Technical study notes, programming concepts, courses and labs |

For an ambiguous destination confirm the graph before writing. Search both
only when requested. First check the matching local server with a read-only
`list_notes` request. If absent or unreachable before work, use the matching
tools on `cthu`. ChatGPT Web starts with the linked Cthu MCP app. If its tools
are missing, ask the user to connect it via OAuth and stop. Never toggle portal
servers to obtain tools. Prefix every gateway tool
with the graph ID and underscore, e.g. `logseq-reading_read_note` or
`logseq-tech-learning_read_note`. Inspect the exposed name and schema.
Never switch graphs, replay an uncertain write, or change connections after
the first successful read, a missing note, a conflict or a permission error.
If unavailable, ask the user to authorize the gateway and keep edits pending.

Local servers edit the selected graph's Markdown files. Use literal search,
filename titles and stored block IDs. Read the exact path with `read_note`,
preview edits with its version, then use `dry_run: false` for authorized commits.
After a conflict, read again and reconcile. Keep the deletion backup ID.
A local save does not confirm cloud sync. Never switch to HTTPS on a local error.

For local `search_graph`, read `hits`. For deduplication, backlink checks or
other exhaustive searches, pass `next_cursor` as `cursor` with the same query
until `truncated` is false. Restart on a stale cursor. Collect `unreadable`
across pages and report gaps. If coverage is incomplete, resolve the exact
target before creating a page or claiming it is absent. On duplicate UUIDs,
read the file and confirm the intended block before editing.

Inspect the selected server's available tools and input schemas first. Host
prefixes can vary. Use its read-only search and page or block lookup capabilities
to resolve the actual title and block UUID. Read the parent and relevant siblings
before editing. Distinguish a missing page from an unavailable graph or incomplete
search. Cite the graph, page title and block link or UUID when available.

For lists, counts and filters of Tech Learning study items, follow the shared
[study queries](references/study-queries.md) guide. Group topics dynamically
and answer read-only without starting the learning coach.

For writes, follow the user's requested scope. Check for an existing matching
block, preserve nesting, properties and references, and prefer targeted changes.
Confirm the exact targets before bulk changes, deletion or moving notes across
graphs. After a change, read it back on the same connection. If a write times
out, inspect that graph before retrying to avoid duplicates. Report the graph
and verified changes. When a needed capability is absent, give a draft or
describe the pending operation.
