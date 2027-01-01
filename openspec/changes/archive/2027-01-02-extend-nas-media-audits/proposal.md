## Why

An inventory replay over 15,398 distinct video paths misclassified 2,475 legacy videos, skipped one numbered alternate and left 498 episode names unparsed. Operators also need to distinguish an actual missing file from an ignored work, shared subtitle, split movie or stale server record.

## What Changes

- Extend the single-work filename audit and document conventions for Emby, Jellyfin and Plex.
- Add opt-in checks for metadata, exclusions, subtitles and media health.
- Compare read-only server exports by physical path and logical coverage, including before and after observations. Produce reviewable reports.
- Ship the checks to existing local targets and exercise the contracts with synthetic samples.

## Capabilities

### New Capabilities

- `apps-cli-nas-media-audits`: inspect media and verify indexing across three servers.

### Modified Capabilities

## Impact

CthuAgent nas-library resources, distribution manifest, CLI tests and user documentation. Existing inventory remains dependency-free. Optional checks need Python 3 or FFmpeg tools. No service deployment or changes to media, credentials or plugin caches.
