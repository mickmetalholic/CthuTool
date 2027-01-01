# Library template and icon selection

## Check every new page

Use the [shared Notion workflow](../../../notion/references/templates.md).
After [duplicate checks](duplicates.md), run `node scripts/check-operation.mjs`
from the `notion-manage` directory separately for each new record, including
authorized relations. On hosts without JavaScript, apply the same checks manually.
The helper checks supplied facts only. It cannot query Notion or send a write.

Example stdin for a new book (replace the example ID with the live ID):

```json
{
  "kind": "create", "library": "books",
  "source": "query", "complete": true, "matches": [], "ambiguous": false,
  "templatesComplete": true, "templates": [{"id": "book-template", "match": true}],
  "canApply": true, "template_id": "book-template"
}
```

- Use the destination guide filename without `.md` as `library`. Fetch all live
  templates from that data source. Set `templatesComplete` only after resolving
  pagination, access and any defaults needed to judge applicability. A failed
  or unsupported read is never an empty list.
- Include each live ID once. Set `match` by record type and verified defaults
  using the destination guide. Treat historical IDs and icons as hints.
  If applicability is uncertain, pause instead of marking it false.
- Require exactly one match, `canApply: true` from the connector's capabilities,
  and the same `template_id` as the planned page. Never send bodies or credentials
  to the helper. A missing capability never qualifies as an exception.
- On `reuse`, return the verified existing record unchanged. On `block`, hold
  the page and dependent links. On `create`, use the returned `template_id` on
  that page in `create_pages` and omit `content`, or use the supported equivalent.
  Keep preflight fields out of the connector request. Recheck if the plan changes.

## Only permitted exceptions

Omit `template_id` only when the complete list has **zero matches** and one
of the following rules applies. Require the corresponding `exception` result.

- [Apps](../libraries/apps.md) requires an empty live list. Follow the verified
  website icon rule.
- [Belongings](../libraries/belongings.md) allows an empty list or verified
  nonmatching templates. Leave the icon unset unless the user supplies a verified choice.
- [Knowledge](../libraries/knowledge.md) allows a magazine article or podcast
  episode only when the nonempty list contains exclusively ordinary templates.
  Mark each such row `ordinary: true`. Include `manual: null` and both verified
  parent flags (`publication` and `show`), exactly one true. Apply the specified
  icon and verify the derived type. Ordinary notes and articles require templates.

## Verify and report

Wait for application and refetch defaults, icon and expected body before dependent
edits or links. Report each link, template name or ID and verification result, or
the exact exception. Keep unconfirmed applications pending. Never recreate a page
or use an icon as a substitute. On updates, preserve notes and personal values,
avoid reapplying a template and verify any missing-icon repair separately.
