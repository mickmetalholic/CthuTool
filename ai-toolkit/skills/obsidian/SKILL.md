---
name: obsidian
description: Access Obsidian notes through the Cthu AI Toolkit MCP connections. Use for requests to read, search, or modify the Obsidian vault.
---

# Obsidian

First try `vault_list` at the root of the local `obsidian` server.
If absent or unreachable before work begins, use `obsidian_vault_list` on
`cthu`. ChatGPT Web starts with the linked Cthu MCP app. If its tools are
missing, ask the user to connect it via OAuth and stop. Never toggle portal
servers to obtain tools. On that server prefix **every**
tool below with `obsidian_`, for example `obsidian_vault_read`. Hosts may add
their own prefixes. A successful root listing selects the connection for this
request. If neither works, check the selected Vault or authorize the gateway.
Never ask for a backend API key.

The local server works directly on Markdown files even when Obsidian is closed.
Use forward slashes and omit the path for the root. List and literal search return
`results` and `nextOffset`. Pass that as `offset` to continue. A nonzero `skipped`
means search coverage is incomplete. Use `search_query` only on a remote server
that provides it. Never switch servers to work around a missing tool or a conflict.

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

Locally pass `path` and `content` for creation, replacement or append. Supply
`ifNoneMatch: "*"` for creation. For all other writes use the latest `vault_read`
`version` as `ifMatch`. A local patch requires unique literal `oldText` and
`newText`. Preserve frontmatter and line endings. Remote schemas can differ.

Use the MCP tools for vault materials, learning state, and note edits. Read
existing notes before modifying them. For updates, use the version returned
by the read or document map as `ifMatch` when supported. If the file changed
since the read, inspect the latest contents before applying the edit.
After a write, read back the affected note to confirm the result. If a write
times out or its result is uncertain, inspect the same connection before
retrying. Never replay a write on the other connection.
