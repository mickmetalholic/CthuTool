# Three-server media workflow

Use the [library map](library-map.md) to choose the exact share. Verify its current mount, permissions, scanner, server version, metadata providers, automatic jobs and library language before planning. A server path may differ from the SMB path. Keep credentials out of reports.

## KAELTHAS preferences

Treat these as local preferences to verify on each visit. Never apply them to another collection by assumption.

- Emby owns metadata and writes local NFO and images. Keep automatic subtitle downloads disabled and manual lookup available. Check embedded-title preference off, Plex ignore compatibility on, image prefetch on, sample threshold 100, adult metadata enabled and forced subtitle hash matching off. Do not change user access or parental controls.
- Keep Animation separate from Anime. Documentary Films contains standalone movies. Documentaries contains series. Use simplified Chinese text and traditional Chinese artwork for HK and TW. Match each remaining library's actual language. Fill missing artwork only from matching official sources. Use suitable wide backgrounds and leave gaps when no suitable image exists.
- [Jellyfin](jellyfin.md) and [Plex](plex.md) consume local assets. Keep mounts read-only where configured. Never turn on deletion or automatic trash emptying for an audit. Do not change agents or global preferences as part of a scan.

## Procedure

1. Inventory a named work with the [Emby audit](emby.md#read-only-audit). For a larger review use exported inventories. Never recursively walk a share root. Distinguish confirmed damage, candidate gaps, deliberate omissions, partial collections and unverified cases.
2. Check [naming](media-naming.md), sidecars and live associations. Preserve ignore rules, manual metadata locks, backups, watch progress, recent timestamps, collections and user permissions. Record paths, bytes, conflicts, intended fields and recovery location in the approval plan.
3. Use synthetic samples in isolation first for unfamiliar mappings. For authorized changes verify SHA-256 backups before mutation. Pilot one item, validate all targets and repeat the scan before batching. Stop on unexplained drift. Re-read uncertain outcomes before retrying. No audit command authorizes a write.
4. Follow the [offline export and comparison procedure](media-validation.md). After Emby finishes writing, verify the files and then verify each reader. Track expected edits separately from automatic rewrites. Test representative playback without affecting real watch history, preferably on an isolated copy. Record unresolved issues and scope limits.

## Optional checks

Use [metadata and exclusions](media-metadata.md), [subtitles](media-subtitles.md) and [health](media-health.md) as needed. All findings go to standard output. Missing evidence and review candidates require follow-up.
