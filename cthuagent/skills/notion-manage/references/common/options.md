# Select and multi-select options

Use the live property type and exact existing option. Normalize case,
spacing and aliases only to find candidates. Never map an unknown value to
Other automatically. Update memberships using [set safeguards](relations.md).

All fields are fixed by default, including statuses, personal ratings,
knowledge types, Food categories and review fields. Report an unmatched
value and leave that field unchanged. Hold a dependent write when the
missing value determines record identity or template choice.

Only these fields support separately authorized additions:

| Library | Property | Check |
| --- | --- | --- |
| Airports | Country / Region | Verified airport jurisdiction and workspace language |
| Aircraft Types | Family | Verified family designation, excluding variants |
| Food | Brand | Exact brand, aliases and parent brand |
| Belongings Inventory | Brand | Exact brand, aliases and parent brand |
| Variety Shows | Tags | User-selected taxonomy |

An ordinary request to save a record never authorizes editing the schema.
Group new labels by source and property, show the proposed additions and
obtain an explicit choice unless already requested by name. Skip rejected
values and finish independent work. Do not issue a speculative page write
that could implicitly create an option.

Before an approved addition, refetch the complete schema and validate that
the original options, type and description are unchanged. Preserve every
existing option ID, name, color, order and description. If the connector
replaces a list, supply the entire current list plus additions only when
preservation can be verified. Stop on a partial list, concurrent change
or unsupported operation. Never drop, merge, rename or recolor options in
this flow. Refetch and verify the schema before assigning the new value.
