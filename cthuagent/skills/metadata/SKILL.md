---
name: metadata
description: Shared read-only public metadata lookup for nas-library and explicitly invoked notion-manage workflows. Verify catalog identities, editions, credits, artwork, public aircraft types and airports.
---

# Public metadata

Use only within the requesting workflow. Do not start a library operation,
access private collections or change records. A literal filename search or a
personal document requires no public lookup. Never send private filenames,
paths, notes, ideas, travel logs, holdings, private page URLs or credentials
to catalog services. For public entities and technical records, verify the
exact entity or variant and return only applicable fields.

1. Identify the public work using [identity checks](references/identity.md).
   Preserve separate candidates for ambiguous names, years and releases.
2. Use the [lookup workflow](references/workflow.md) and the relevant
   [source order](references/sources.md). On access or rendering failure use
   [the same source in a browser](references/browser.md) before moving on.
   Consult [artwork rules](references/artwork.md) only when needed.
3. Return the original title and script, verified Chinese and English aliases,
   year, creator, medium, scope, stable catalog IDs and source links as available.
   Include edition, volume, season, numbering system and confirmed episode
   count when relevant. Distinguish released episodes from planned totals.
   Include only evidenced aliases. Keep translations or guessed file variants
   separate from verified titles. Report missing evidence instead of filling gaps.
4. Hand the result back to the caller. Public metadata cannot establish that a
   file exists, that it contains the expected material or that a page exists.
