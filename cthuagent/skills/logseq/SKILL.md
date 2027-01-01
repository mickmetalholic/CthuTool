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
only when requested. Use `cthu` with the exact graph prefix. For example,
`logseq-reading_read_note` and `logseq-tech-learning_read_note` address different
graphs. Each has five tools. Use the same prefix and source throughout.

- Use `list_notes` for paths, `read_note` for exact Markdown and version,
  and `read_graph_data` with `target_type: "page"` for a title or
  `"block_ast"` for `Title|UUID`.
- Use `search_graph` with `method: "bm25"` and keywords. For specialized
  searches such as semantic or regex queries, start with that tool. Such
  requests can require the gateway. Check omissions and never infer absence
  from truncated results. If authorization is required, ask to connect CthuAgent.
- Preview `write_note` with the read version and `dry_run: true`. Inspect the
  result and commit only authorized changes with `dry_run: false`. Verify by
  rereading. On conflict reread and reconcile. Never replay an uncertain write.
  File saves do not confirm cloud synchronization.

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
