# Public metadata lookup

1. [Verify identity](identity.md) and select the [source rules](sources.md)
   for the requested work, edition and fields. Keep private context local.
2. Track each outstanding field with its required scope, eligible sources,
   evidence URL and verified value. Keep this working list in the session.
   The selected library defines the order and any exclusive authorities.
   A supplied URL can establish identity without changing field authority.
3. Try one **primary** at a time for all outstanding fields it can supply.
   Use an available authorized API, direct page read or host search scoped
   to that source. Open the actual record behind a search result. Check
   identity, final destination and meaningful content even on HTTP 200.
4. If access or rendering failed, try the [same source in the browser](browser.md)
   before advancing. Skip this step for a field confirmed absent on a complete
   page. Keep successful fields and continue to the next primary for gaps.
   Avoid repeated visits for each field. For example, try TMDB, then its
   rendered page if needed, before IMDb. Stop early on complete evidence.
5. Only after applicable primaries are exhausted, consult **supplemental**
   sources in the library's order for remaining gaps. Use the same identity
   checks and browser fallback. Never replace a verified value merely because
   a lower-ranked source has more precision. Distinguish incompatible evidence
   from absence. If unresolved, hold the affected field and report both sources.
   If identity is unclear, keep candidates separate.
6. Return the verified identity, requested facts, useful aliases and evidence
   URLs. Identify fallback sources, gaps, precision and conflicts by field.
   Resolve separately requested catalog links and [artwork](artwork.md)
   independently. Return control to the calling skill for any actions.

Example: if TMDB confirms the original title and date but lacks a writer,
look up just that credit on IMDb. Still verify the Douban link when required
on creation. An unverified writer does not invalidate a confirmed date.
