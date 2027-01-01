# Airports

Database: `https://app.notion.com/p/9d54cf8e8bc84f5c9284f718d69c84fd`.
Data source: `collection://451b7010-af39-4795-ad7f-c0166821dcb3`.

Use `Airport` as the title. Check the airport authority, current codes,
`City` and `Country / Region` using the aviation sources in the metadata
skill. Match the specific airfield and relevant period. Resolve renamed,
closed and replacement airports separately. Distinguish city-wide codes
from airport-specific assignments.

`IATA` and `ICAO` are text. Verify assigned three-letter and four-letter
codes independently. Leave unavailable or disputed codes unset. Use the
live country or region select. Follow the [option policy](../common/options.md)
for a missing jurisdiction. Do not infer a location solely from the name.

`Aircraft Encounters` points back to [personal records](aircraft-encounters.md).
Preserve those records and never infer a visit from an airport lookup.

Apply the matching live template. The observed template had a gray
`arrivals` icon and ID `3faafcec-eb90-80fb-81de-f98ca4a553a3`.
