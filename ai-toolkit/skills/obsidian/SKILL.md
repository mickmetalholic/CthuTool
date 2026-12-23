---
name: obsidian
description: Access Obsidian notes through the Cthu AI Toolkit MCP connections. Use for requests to read, search, or modify the Obsidian vault.
---

# Obsidian

The Toolkit may provide `obsidian` (local), `obsidian-remote`, or both. If the
local connection is available, call its `vault_list` at the vault root first.
When the local tool is absent or the connection fails before work starts,
call `vault_list` on `obsidian-remote` when configured. A successful root listing selects the
connection for the entire request. Host tool names may include a server prefix.
If neither connects, ask the user to open Obsidian or configure the remote
connection with `chc config`.

Use vault-root-relative paths with that connection. A missing note or directory
does not mean the connection is unavailable. Remote and local servers may serve
different vaults, so confirm the needed paths before working. Follow the vault's
own instructions when available.

| Task | MCP tool |
| --- | --- |
| List directories | `vault_list` |
| Find notes | `search_simple` or `search_query` |
| Read a note | `vault_read` |
| Create a note | `vault_write` with `ifNoneMatch: "*"` |
| Append to a record | `vault_append` |
| Edit a note | `vault_patch` or `vault_write` |

Use the MCP tools for vault materials, learning state, and note edits. Read
existing notes before modifying them. For updates, use the version returned
by the read or document map as `ifMatch` when supported. If the file changed
since the read, inspect the latest contents before applying the edit.
After a write, read back the affected note to confirm the result. If a write
times out or its result is uncertain, inspect the same connection before
retrying. Never replay a write on the other connection.
