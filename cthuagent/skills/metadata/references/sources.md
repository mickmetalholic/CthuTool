# Sources for public works

Use the [field lookup order](workflow.md). The caller owns all private fields and destination-specific rules. For non-media Notion records, follow the calling library’s source rules, including its exclusive authorities.

## Books

Primary: Douban for Chinese-language books and Goodreads for English-language books,
based on the selected edition's language rather than the author's nationality or
original language. Match the work and edition before using metadata.
For missing fields, supplement Chinese editions from the publisher, Open Library,
then Google Books. For English editions try Open Library, the publisher, then
Google Books. Search by ISBN and verify the specific edition, including language,
publisher and translator.

## Book series and periodicals

For a book series, check the publisher's series catalog, then its volume
listings. Supplement from a national library catalog or a matching Goodreads
series. Check translated editions separately. For a magazine, start with the
publisher's masthead and official archive. Use the issue index or cover
for numbering, including special issues. Supplement from the ISSN register
for serial identity and a national library catalog for holdings and numbering.
An article URL identifies neither the entire publication nor a particular
print edition without corroboration.

## Podcasts

Start with the publisher's show page and its public RSS feed. Supplement
with Apple Podcasts or the named network's directory. Distinguish shows
from individual episodes, trailers, translated feeds and unrelated reissues.
Keep private feeds and subscription tokens out of lookups.

## Classical works

Check the composer's thematic catalogue or authoritative publisher edition,
then the IMSLP work page. Supplement with MusicBrainz Work and national
library authority records. Verify composer, catalogue prefix and number,
movement and arrangement. Only the actual matching IMSLP work page can
supply the IMSLP field. Recording dates and release credits are separate.

## Aviation

For aircraft types, use manufacturer specifications and the relevant civil
aviation authority's type certificate data sheet for the exact variant.
Check the ICAO aircraft type designator directory for codes. Supplement
historical dates with the manufacturer's archive and launch operator's
announcements. Record source configuration and units in the evidence.

For airports, use the airport operator and national aeronautical information
publication for location and operating identity. Verify IATA assignments
in the IATA code directory and ICAO identifiers in the current national AIP
or ICAO location indicators. Supplement historical identities using official
rename or closure notices. Preserve conflicting or uncertain codes as gaps.
Never query public sources for personal encounters or itineraries.

## Comics

Primary: use Goodreads for English-language editions, even when a mainland Chinese edition
exists. For non-English entries, use Douban when the intended work/volume has a
mainland Chinese publication; otherwise use Goodreads. Verify mainland publication
rather than infer it from a Chinese title, a Taiwan/Hong Kong edition, or a Douban
listing alone. If publication status is unclear, report it rather than assume no
mainland edition exists. Match the intended work, volume, and edition; clarify any
edition conflict instead of silently switching editions.

Supplement missing fields from the publisher, Bangumi, AniList, then Japan's
National Diet Library where applicable. Use publication evidence to resolve
the market before selecting a catalog. Verify ISBN and volume for edition
facts.

## Movies

Use metadata sources in order: TMDB Movie, then IMDb, then Douban. Fall back
when the higher-priority source is unavailable or lacks the requested field.
Verify the same movie identity across sources and disclose material conflicts.
After those primaries, supplement gaps from Wikidata matched by external IDs,
then the official distributor. Check the region before using a release date.

## Dramas

Use primary sources in order: TMDB TV, then IMDb, then Douban. Fall back
when the higher-priority source is unavailable or lacks the requested field.
Match the same series/season/part across sources and disclose material conflicts.
Supplement gaps from TVmaze, the official broadcaster or streaming platform,
then Wikidata. Verify season numbering and whether specials count before
using episode totals. A platform's split release may differ from a TV season.

## Documentaries

Primary order: TMDB Movie or TMDB TV as appropriate, then IMDb, then Douban.
Supplement missing fields from the relevant BBC or PBS program page, then
the producer or distributor. Match the exact film, series, season or episode.

## Animation

Primary order: TMDB Movie or TMDB TV as appropriate, then IMDb, then Douban.
Supplement missing fields from Bangumi, AniList, then the official animation
site. Verify original script, adaptation, studio and season or cour boundaries
before combining credits or counts.

## Games

Use IGDB for as much factual metadata as possible, including title, genre, release
date, developer, and series. Use other verified sources only for unavailable IGDB
records or fields, identify the fallback source, and preserve the intended game
and edition scope. Supplement gaps from Steam, GOG, the relevant official console
store, then the developer. Verify the Steam App ID or product ID and platform.

## Music Releases

Use MusicBrainz Release Group for identity and original release date,
and Discogs Master for Genre and Style. Try
the matching public page if retrieval fails. Supplement
unresolved credits or identity evidence from Apple Music, the releasing label,
then Bandcamp. Verify the recording and edition. These sources cannot replace
Release Group identity, original release date or Discogs Genre/Style. Report
gaps in those fields.

## Courses

Use the official course page and syllabus first, then the instructor’s or publisher’s course listing. Check the edition before using lesson totals. Keep part numbers and companion material distinct.
