# Game libraries

Start with the platform and release. Verify the live share, platform spelling, existing collection and nearby entries before proposing a path. Search both PC shares or Sony shares when the generation is uncertain. Use the [general workflow](../SKILL.md) for unmatched material. The examples below are relative to their share and do not authorize creating missing directories.

## Match a release

- Search localized and original titles, aliases and known product or title IDs. Confirm platform, region, language, edition, revision, distribution channel, format and disc or part. Use the metadata skill for unresolved public identities. Distinguish original releases, ports, remasters and compilations.
- Match the platform's existing `Roms/` layout. Keep curated sets intact, including `中文 YYYY-MM-DD`, `全集 YYYY-MM-DD`, `英日文 YYYY-MM-DD`, dated DLC sets, numbered folders, translation credits, indexes and manifests. The date identifies the set. Do not assign today's date to a new dump or silently add loose files to a historical set.
- For new standalone items use a verified neighboring convention. A typical stem is `Title (Region) (Languages) (Rev N) (Disc 1)`. Omit unknown fields. Keep meaningful titles, IDs, version numbers, translation groups and original extensions, including compound extensions like `.xiso.iso`. Preserve catalog slugs and filenames needed by a launcher, emulator or installer.
- Keep games distinct from updates, DLC, patches, manuals and saves. Record which release each companion belongs to. Preserve existing `BIOS`, `HDD`, `Device`, `Devices`, `Tools`, `Saves` and `Archive` trees. Do not inspect key material, expose secrets or run downloaded executables as part of an inventory.

## Console and arcade destinations

| Share | Platform folder or collection | Naming and preservation |
| --- | --- | --- |
| `04.Arcade` | Existing emulator or arcade collection | Keep the set and its emulator version together. Preserve ZIP short names, parent/clone relationships, CHD subdirectories, DATs, artwork and configuration. Never replace short names with display titles. |
| `04.Microsoft` | `Xbox` | Use the existing title/region folder under `Roms`, e.g. `Title (USA)/Title (USA).xiso.iso`. Keep extracted trees separate from disc images. |
| `04.Microsoft` | `Xbox 360` | Match the existing retail, Kinect or XBLA collection. Preserve numbered IDs, title/content directories, package layout, disc order and update associations. |
| `04.Microsoft` | `Xbox One` | Preserve the existing archive and device backup structure. Do not invent a ROM tree for an archive-only platform. |
| `04.Nintendo` | `Game Boy`, `Game Boy Color`, `Game Boy Advance` | Resolve GB, GBC and GBA separately. Preserve original region, color enhancements, patch revisions and translation variants. |
| `04.Nintendo` | `Nintendo Entertainment System`, `Super Nintendo Entertainment System`, `Nintendo 64` | Map FC/NES and SFC/SNES to their respective folders. Keep disk-system sets, multicarts and translated variants distinct. Preserve N64 image formats and save-fix labels. |
| `04.Nintendo` | `Nintendo DS`, `Nintendo 3DS` | Match NDS and 3DS separately. Keep numbered collections, cartridge images, installable packages, updates and saves distinct. |
| `04.Nintendo` | `Nintendo GameCube`, `Wii`, `Wii U` | Preserve catalog folders such as `NGCCH001`, game IDs and multi-disc sets. Keep Wii U component trees intact, including `code`, `content` and `meta` when present. |
| `04.Nintendo` | `Nintendo Switch` | Match flat `Roms/Title [TitleID] [vN].ext` where present. Preserve original package IDs and bundle tags. Distinguish base games, updates, DLC and combined packages. |
| `04.Sega` | `Sega Genesis` | Map Mega Drive here. Keep Mega-CD in its existing separate collection, preserving numbered folders such as `MDCD001` and audio tracks. |
| `04.Sega` | `Sega Saturn`, `Dreamcast` | Preserve numbered sets such as `SSCH001` and `DCCH001`, region and revision tags, multi-disc order and descriptor/track groups. |
| `04.Sega` | `Sega ST-V` | Respect the existing BIOS-only layout where applicable. Verify the target arcade set before placing software. |
| `04.Sony 1` | `PlayStation 3` | Preserve disc markers, `PS3_GAME`, `PS3_UPDATE`, title IDs, versioned packages and existing dated collection codes. |
| `04.Sony 2` | `PlayStation`, `PlayStation 2` | Preserve numbered sets such as `PS1CH001`, existing serial prefixes, disc labels, playlists, cue sheets, tracks and sidecars. |
| `04.Sony 2` | `PlayStation Portable` | Keep PSP games, minis and DLC collections separate. Preserve title IDs, ISO/CSO variants, package folders and save bindings. |
| `04.Sony 2` | `PlayStation Vita` | Keep per-title trees and title IDs intact. Distinguish application, patch, DLC and device backup data. |

## PC and supporting materials

- `04.PC 1` contains `Steam`, `Origin`, `DRM Free`, `Dos` and existing `Cracked` collections. Match the verified source and title. Preserve storefront IDs, build numbers, installer parts, patches, manuals and bonus content. Keep DOS collections and their launch configuration together.
- `04.PC 2` groups existing titles under `Cracked/<series>/<title>/`. Check the series first, including annual releases. Keep different games, editions and builds separate. Leave an unverified source or series pending.
- `04.Others` contains `Books`, `Devices`, `Tools`, `Video Gaming Emulators` and `Videos`. Keep emulator versions separate from platform collections. Respect Calibre boundaries if detected under Books. Use the general workflow for supporting media without a matching rule.
- `04.Inbox` holds mixed material. Confirm the platform and collection before proposing a destination. Do not infer a platform from a generic extension or the name of the source device.

## Check the complete set

1. Inventory an outer game or collection folder with every companion. Resolve relative CUE, GDI and M3U references within the approved scope. Flag broken, external or ambiguous references. Check disc and part counts, split archives and any set indexes. Preserve inner names and relative paths by default.
2. For a new multi-file release use one outer title folder unless the library requires a different layout. Plan every changed path and reference together. Leave unresolved dependencies pending. Do not change formats, unpack or rebuild a set as part of naming.
3. Compare byte counts and SHA-256 per file. For whole sets compare manifests of relative paths, sizes and hashes. Shared tracks, common BIOS files or identical assets alone cannot establish duplicate games. Preserve alternate formats and builds until explicitly resolved.
4. Follow the [import and verification workflow](import.md). After approved changes recheck paths, hashes, disc order, sidecars and references. Report missing dependencies separately from missing titles. Do not claim playability from filenames or hashes alone.

For a scoped read-only check use [collection checks](collection-checks.md) in game mode.
