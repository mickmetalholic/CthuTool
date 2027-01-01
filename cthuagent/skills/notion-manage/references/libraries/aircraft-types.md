# Aircraft Types

Database: `https://app.notion.com/p/3e9afceceb9080b198a7d26cbcecb0db`.
Data source: `collection://3e9afcec-eb90-8046-88a1-000bf0a1a53b`.

Use `Aircraft Type` as the title. Match the exact manufacturer, model
and variant with the aviation sources in the metadata skill. A shared
`ICAO Type` designator alone cannot identify a configuration. Verify
the model suffix, engine option and applicable weight variant. Keep
`Manufacturer` and `Production Status` as existing select values,
`Family` as a multi-select (see [options](../common/options.md) for additions), and `ICAO Type`, `Engines` and
`Typical Seating` as text. Preserve seating ranges and configuration scope.

Write numbers in the units indicated by `Length (m)`, `Wingspan (m)`,
`Height (m)`, `MTOW (t)` and `Range (km)`. Verify the source units
and convert explicitly. Do not combine figures from different variants
or treat maximum seating as typical. Distinguish `First Flight` from
`Entry Into Service`. Leave incomplete dates unset when their precision
cannot be represented.

`Photo Records` is the reverse link from [Aircraft Encounters](aircraft-encounters.md).
Never infer sightings or modify logs while enriching or removing a type.

Verify and apply the matching live template. The observed ID is
`446afcec-eb90-81da-8571-e5c469352a58` with a gray `airplane` icon.
Do not substitute a blank page if the template is unavailable.
