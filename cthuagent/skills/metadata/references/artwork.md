# Choose the image

Apply the [same-source browser fallback](browser.md) for each primary below
when retrieval fails or the image is hidden by rendering. Continue to the next
primary only for unresolved artwork. A verified metadata page is not proof
that its image is available. Recheck identity before using supplemental art.

| Library | Primary artwork order |
| --- | --- |
| English-language books | Goodreads, then Douban for the exact edition |
| Chinese-language books and comics | Douban |
| Music releases | MusicBrainz / Cover Art Archive, Discogs, then Douban |
| Movies | TMDB Movie, IMDb, then Douban |
| Dramas | Multi-season entries use only the exact TMDB TV season poster. Other dramas use TMDB TV, IMDb, then Douban. |
| Games | IGDB, then Douban for the same edition |
| Documentaries | TMDB, IMDb, then Douban for the selected scope |
| Animation | TMDB, IMDb, then Douban for the selected work, season or episode |

For multi-season drama entries, each season uses
its own TMDB TV season poster. If unavailable, report it; do not automatically fall
back to IMDb, Douban, a general series poster, or another season's image.

Use a verified actual image URL from the matching source record, not its detail-page
URL or a guessed image path.

If none of the primary images can be verified, use the selected library's
supplemental sources for official artwork where available, such as the publisher,
label, game store or distributor. Keep the seasonal-drama exception. Match the work and edition, release or season. Label
representative volume art used for a whole comic work.
This cover policy does not change metadata-source priorities. Do not use unrelated
artwork or invent an image URL when no matching cover can be verified.

For music, prefer the verified Release Group's Cover Art Archive front cover;
otherwise use a matching release's front cover, then the verified Discogs Master's
front artwork. Read actual image URLs from source pages or API responses, not
catalog detail URLs or guessed image paths. Match the album/recording identity;
if neither source yields usable artwork, look for matching Douban artwork.
