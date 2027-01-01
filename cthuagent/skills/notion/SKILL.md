---
name: notion
description: Access Notion pages and databases through the host's authorized Notion connection. Verify tool capabilities, schema, templates, and the results of requested reads and writes.
---

# Notion

Use this skill for the connection and data-access rules of Toolkit Notion
workflows. Follow the invoking skill's business rules and the scope of the
user's request. Use `notion-manage` automatically for personal Notion library
requests. Start note review only when the user invokes `$notion-review-notes`.

## Before creating a database record

Require a verified live template for **each new page**, including related
records and every item in a batch. Read the [template workflow](references/templates.md)
and the destination library's rules before writing. For personal libraries,
run the `notion-manage` creation checks even when another skill initiates the save.
Reuse existing matches without reapplying a template.

With `create_pages`, put the verified `template_id` on each page and omit
`content`. Pause that page if discovery is incomplete, selection is ambiguous,
or the connection cannot apply the required template. Only a verified,
documented exception for the destination allows creation without a template.
Never rely on an implicit default or substitute an icon.

## Select the connection

Use the host's connected Notion tools. Identify tools by capability because
host prefixes and supported operations can vary. Hermes, Claude Desktop Work
and DeepSeek Harness receive the official Notion OAuth MCP. In DeepSeek
Harness, load the on-demand Notion tools first. If unavailable, ask the user
to connect the official Notion plugin in **Plugins → Notion**. Claude Code,
ChatGPT Desktop and Antigravity use an existing host connection.

In ChatGPT Web use the official Notion connection available in the conversation.
If it is missing, direct the user to **Settings → Plugins → Notion** to authorize
the workspace. Check the target workspace and access to the requested database
or page. Keep that connection and workspace for the entire operation.

Use credentials managed by the connected service. Do not read `NOTION_TOKEN`
or extract OAuth credentials for these workflows.

Check the tools needed for the requested operation before making changes. If
the connection or a required capability is unavailable, report the limitation.
When a verified page or database is accessible, return its link for any pending
manual action. Follow the host's approval prompts.

## Adapt to the connected tools

Treat tool names and example payloads in every workflow as examples for one
connector. Inspect the host's current schemas before constructing requests.
Match capabilities and parameter types, including wrappers, IDs, pagination,
date representation and relation values. Never send an unsupported parameter
or assume that changing the tool prefix is sufficient.

- Map a library to its verified database and data source. Use an available
  filtered query, view, or paginated listing. Apply any unsupported filters
  to fetched properties only when you can read the needed values. Preserve
  the original predicate, including nested alternatives and empty values.
  Search hits alone cannot establish complete coverage.
- For updates, map the intended fields to the host's property update operation.
  Use its native date, number and status types. Do not replace the page body
  to simulate a property edit. For a missing write capability, keep the draft
  or pending change and return the page link. Never try a second connection
  to repeat an uncertain write.

## Read current data

- Fetch the target page or database. For database records, discover the live
  data source, schema, relation targets, select options, and applicable templates.
  Use the actual data source ID and connector field keys.
- Use the host's `search`, `fetch`, and `query_data_sources` tools or equivalent
  supported capabilities. Scope queries to the relevant data source or view,
  and paginate when available. Parameterize SQL values and use the live SQL
  schema. For formulas and rollups listed in `notAvailableInQuerySql` or omitted
  from SQL, use supported page/property reads.
- Disclose incomplete coverage, truncated or inaccessible content, and
  unverified values. Return Notion links for the records involved.
- If SQL and rows share an exhausted allowance, switch to saved views.
  Inspect active filters, paginate and verify coverage before concluding
  absence. A single filtered view can hide existing matches. Fetch missing
  properties separately. Search may establish a positive match only.

## Write and verify

- Match the intended record or check for duplicates before creation. Resolve
  ambiguities using the invoking workflow's identity rules.
- Fetch the current record before updating. Change only requested properties,
  relation members, or body sections. Preserve unrelated content, files,
  metadata, covers, and personal values, including unrelated relation and
  multi-select members. Use targeted content updates where supported, and
  read the complete body before any wholesale replacement. Apply only the
  requested changes to writable fields.
- Before sending a whole relation or multi-select array, read all current
  members, check for truncation and recheck the original set just before
  writing. Stop on incomplete reads or concurrent changes. Verify the
  full resulting set and any maintained inverse links afterward.
- After creation, refetch and report the selected template and verification
  result or the specific no-template exception for each page. Wait for verified
  application before dependent edits. Never recreate a page to retry a template.
- For an authorized removal, use a supported reversible operation on the
  verified target. If reversible removal is unsupported, return a manual
  link and explain. Follow confirmation requirements of the connected tool.
- Recheck relevant state before a write and refetch afterward to verify the
  requested effect. If a write times out or its result is uncertain, inspect
  the same page or data source before retrying. Report successful items,
  incomplete actions, and page links separately in batch operations.
