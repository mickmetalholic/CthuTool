# Cover handling

Apply on creation in the eight media libraries, or when cover completion/replacement
is requested. Preserve existing covers unless replacement is requested, including
covers supplied by a template. Wait for template application before setting a cover.
Knowledge, channels, apps, and people/organizations are outside this workflow.

Use the Toolkit `metadata` skill and its `references/artwork.md` for source selection,
including the TMDB TV season-only rule. Set the verified image through the supported
Notion page cover operation and refetch to verify. Check uncertain writes before retrying.

## Douban exception and upload fallback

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
