---
name: obsidian
description: Access Obsidian notes through the CthuAgent MCP connections. Use for requests to read, search, or modify the Obsidian vault.
---

# Obsidian

Use the `obsidian_` tools on `cthu`. The server chooses the source. Keep it
for the whole task. Never request backend keys. If authorization is needed,
ask the user to connect CthuAgent. Use vault-relative paths with forward slashes.
Follow the vault's own instructions and keep state under `state/<skill>/`.

## Find and read

- For ordinary navigation call `obsidian_vault_list` without a path for the root.
  Directory names end in a slash. A missing path or empty listing is a result,
  never a reason to change connections.
- Use `obsidian_search_simple` with a distinctive query. Inspect any omissions.
  Read full notes with `obsidian_vault_read`. Preserve their exact version.
- For indexed queries or tags, start with `obsidian_search_query` or
  `obsidian_tag_list`. For section access start with `obsidian_vault_get_document_map`.
  These capabilities may require the gateway. Never combine versions or content
  from different vaults. If an existing connection cannot do this, use ordinary
  file tools for that task or report the limitation.

## Edit and verify

Read the note before editing. Prefer `obsidian_vault_write` with `path`,
`content` and the latest `ifMatch` version for replacements. For a new file
pass `ifNoneMatch: "*"`. Use `obsidian_vault_append` with `ifMatch` for a
previously read record. Preserve frontmatter and line endings. For a targeted
`obsidian_vault_patch`, use the document map's version and exact heading path,
block ID or frontmatter field. Verify every write by reading the note again.
On a conflict, reread and reconcile. If the result is uncertain inspect the
same source before proceeding. Never replay a write on another connection.
