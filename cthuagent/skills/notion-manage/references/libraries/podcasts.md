# Podcast Library

Database: `https://app.notion.com/p/57314ea80b824bb19bec3ee3bf1e3c5f`.
Data source: `collection://28e87621-0acb-4670-aacd-2e2e662195d7`.

Manage the show here. Use `Name` for the official show title and
`userDefined:URL` for the canonical show page. Distinguish the user URL
property from the Notion page URL. Check the publisher, feed identity,
language and edition using the metadata skill's podcast sources. A feed
redirect or a renamed show needs identity verification before creation.
Never store an episode URL or a private subscription feed as a public show URL.

`Series` is a select and `Tags` a multi-select. Use existing options
only. `Podcast Episodes` is the reverse of [Knowledge Vault](knowledge.md)
→ `Podcast Show`. Query existing episodes through this relation. Change
the owning field only for requested membership updates. Do not ingest
the feed automatically or remove episodes when removing a show.

Apply the matching live template. The observed template had a gray
`headphones` icon and ID `e663aee3-8367-4a21-af0b-251c8bf2fee4`.
