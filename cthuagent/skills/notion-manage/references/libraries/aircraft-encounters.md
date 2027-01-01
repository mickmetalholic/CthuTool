# Aircraft Encounters

Database: `https://app.notion.com/p/3e9afceceb90802fbae3c8089a60f655`.
Data source: `collection://3e9afcec-eb90-80e7-959c-000b43e82d0a`.

Manage the user's private sighting or flight log. Use `Record` as the
title, retaining the supplied label. Match a specific event by the
available date, airport, registration, flight and user context. Repeated
encounters with the same aircraft can be independent records. Ask about
indistinguishable duplicates before a write. Avoid public lookups of logs,
photos, travel dates, flight numbers or registrations.

- Use user-supplied `Date` with its original precision and time zone.
  Keep `Registration`, `MSN / c/n`, `Operator` and `Flight Number` as
  text, including leading zeros. Keep the serial number separate from the
  registration. Do not infer an operator from a marketing flight number.
- `Flown` is a personal checkbox. A photograph or observation alone
  cannot establish that the user flew. Preserve the default or existing
  value unless the user confirms their flight status.
- Link `Aircraft Type` and `Airport` only to verified existing
  [types](aircraft-types.md) and [airports](airports.md). Clarify ambiguous
  variants or locations. Offer missing types and airports via
  [selection](../common/relations.md). A separately requested public model or airport
  lookup may use only the public identifier. Never send the encounter.
- `ICAO Type` and `Manufacturer` are read-only rollups. Recheck the
  linked type if a rollup looks wrong. Removing the encounter preserves
  the model, airport and all other events.

Apply the matching live template. The observed template had a gray
`departures` icon and ID `3faafcec-eb90-8082-8fc0-d8dcce40b1b9`.
