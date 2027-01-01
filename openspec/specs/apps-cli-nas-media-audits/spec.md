# apps-cli-nas-media-audits Specification

## Purpose
Give operators read-only evidence for validating local media and its presentation in Emby, Jellyfin and Plex.

## Requirements

### Requirement: Preserve media identity during inventory
The skill SHALL retain existing report fields, enforce single-work scope, recognize legacy containers and distinguish episode zero, year seasons, special episodes, combined ranges, alternates and movie parts.

#### Scenario: Multiple forms of episode coverage
- **WHEN** a work includes RM, RMVB and FLV files using S2006E01, S01E00, S00E901, S01E01-02, S01E03-E04 and numbered Extra suffixes
- **THEN** the inventory reports their coverage without inventing a zero-based season count or discarding the numbered alternate

#### Scenario: Ambiguous coverage
- **WHEN** a range is reversed or malformed or an expected season count is absent
- **THEN** the skill retains ambiguous names for review and only estimates missing episodes with a supplied verified count

### Requirement: Inspect sidecars and health safely
The skill SHALL support optional metadata, subtitle, exclusion and media health checks that report findings separately from missing evidence without modifying files.

#### Scenario: Sidecar review
- **WHEN** a work contains multi-record XML, conflicting identifiers, missing art, empty subtitles or unmatched language variants
- **THEN** report the relevant paths, fields and review candidates without replacing artwork or deleting alternate versions

#### Scenario: Limited evidence
- **WHEN** a marker, timing outlier, missing language tag, unavailable probe or decode error is encountered
- **THEN** report the observation and its limitations without inferring a confirmed missing episode or automatically repairing it

### Requirement: Review three server snapshots
The skill SHALL compare a scoped expected inventory with Emby, Jellyfin and Plex observations and optional prior state, reporting differences in structured and human-readable formats without credentials or network writes.

#### Scenario: Different representations
- **WHEN** files cover multiple episodes or one item uses several versions or parts
- **THEN** compare paths and logical coverage separately, flag excluded paths that leaked through and identify missing or unexpected files by server

#### Scenario: Incremental refresh
- **WHEN** a prior export and current export have changed metadata, artwork, associations or viewing state
- **THEN** distinguish remaining mismatches from successful updates and report unexpected state changes or unavailable evidence

#### Scenario: Incomplete or unsafe input
- **WHEN** a service export is absent, a scope differs or a path escapes the work
- **THEN** refuse an all-clear result and identify the affected input
