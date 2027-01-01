## Context

The local skill uses Node and an existing guarded SMB walker. Each platform indexes versions, combined episodes, bonus features and multiple movie parts differently. Only one work may be traversed per audit.

## Goals / Non-Goals

**Goals** include repeatable evidence, separated confidence levels and a stable JSON contract. Keep paths relative to an explicitly selected work for comparison.

**Non-Goals** include executing repairs, scraping, automatic service logins, changing server settings or scanning entire NAS shares.

## Decisions

1. Extend the current parser and report existing keys plus per-file coverage. Retain explicit counts only for a verified contiguous season. Keep E00, specials, parts, versions and extras distinct. Use a local profile for deployment preferences.
2. Use one inventory with optional check modules. Parse bounded NFO input with the Python standard library in isolated mode. Reject DTDs. Use FFmpeg tools only on request with timeouts and bounded diagnostics. Keep unavailable evidence visible. Preserve the default filename-only audit.
3. Use a normalized offline snapshot contract. Keep mount mapping and secrets outside the skill. Compare physical paths, episode coverage, relationships, optional metadata and state independently. Require explicit scopes and report incomplete input. Generate JSON or Markdown locally. Rerun after a targeted refresh using the first export as a baseline.

## Risks / Trade-offs

Filename agreement cannot prove synchronization, playback or correct language. Do not infer corruption from short running time or a single last cue. Marker presence alone cannot prove exclusion. Avoid batching large media reads by default. Version-specific details and artwork locks need human review. Revert by restoring the previous skill resources. Output reports do not modify any source.
