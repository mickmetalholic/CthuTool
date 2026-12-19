# Cover handling

Apply on creation in the eight media libraries, or when cover completion/replacement
is requested. Preserve existing covers unless replacement is requested, including
covers supplied by a template. Wait for template application before setting a cover.
Knowledge, channels, apps, and people/organizations are outside this workflow.

## Choose the image

| Library | Direct-link sources, in priority order |
| --- | --- |
| English-language books | Goodreads, matching the selected edition |
| Music releases | MusicBrainz / Cover Art Archive, then Discogs |
| Movies | TMDB Movie, then IMDb |
| Dramas | Multi-season entries: TMDB TV matching season poster; other dramas: TMDB TV, then IMDb |
| Games | IGDB wherever possible, matching the game/edition |
| Documentaries | TMDB, then IMDb, matching the selected film/series/season/episode |
| Animation | IMDb, matching the selected work/season/episode |

For multi-season drama entries, follow [drama rules](dramas.md): each season uses
its own TMDB TV season poster. If unavailable, report it; do not automatically fall
back to IMDb, Douban, a general series poster, or another season's image.

Use a verified actual image URL from the matching source record, not its detail-page
URL or a guessed image path. Set it through the supported Notion page `cover` URL
operation and refetch to verify. For image retrieval failures or missing image URLs, first try the shared in-app
browser fallback in [SKILL.md](../SKILL.md). If retrieval or application fails, follow the
Douban route below; inspect uncertain writes before retrying or replacing anything.

Except for the seasonal-drama rule above, use the corresponding Douban cover for all other cases: this includes Chinese books,
comics, and unavailable direct-link covers above. Match the work and
edition/release/season; label representative volume art used for a whole comic work.
This cover policy does not change metadata-source priorities. Do not use unrelated
artwork or invent an image URL when no matching cover can be verified.

For music, prefer the verified Release Group's Cover Art Archive front cover;
otherwise use a matching release's front cover, then the verified Discogs Master's
front artwork. Read actual image URLs from source pages or API responses, not
catalog detail URLs or guessed image paths. Match the album/recording identity;
if neither source yields usable artwork, follow the Douban upload route below.

## Douban cover fallback

For documentaries, use the manual handoff below for the matching Douban image.
Do not automatically upload it or set it as an external cover.
Documentary TMDB/IMDb covers still use verified direct image links.

For other libraries, use a verified direct image URL with the connected Notion
`update_page` cover operation when the host accepts it. If Notion rejects the
remote URL but the connected tool supports file uploads, use its authorized
upload flow and then set the returned file upload as cover. Read the tool's
current input rules; do not use a local `NOTION_TOKEN` or extract OAuth tokens.

If the connected tool cannot set the cover, return the Notion page link and
hand off the verified image for manual setting. If the host can save a local
download, use `~/downloads` and return the actual path. In ChatGPT Web or any
session without local file access, return the verified direct image link when
available, or the verified source page when the image cannot be linked directly.
State that the cover still needs to be set.
Preserve existing covers unless replacement was requested. Recheck the page before
retrying an uncertain write, and refetch to verify the final cover. Report cover
completion separately from record creation.
