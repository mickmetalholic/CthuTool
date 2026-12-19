# Template and icon workflow

Refetch live templates before selection. Use the invoking workflow's type,
identity, and template requirements to choose the matching template. For
related records, select the target database's template.

- When a matching template is required, explicitly apply it. With Notion
  `create_pages`, pass `template_id` on each page and omit `content`; override
  defaults only with requested properties. A separate body edit can follow
  verified template application. Do not assume a database or view default
  is automatically applied by the connector.
- Wait for any background creation task, then refetch to verify template
  defaults and icon. Task success alone does not establish template completion.
  Blank template bodies are normal. If pending, use bounded refetches before
  dependent edits. Preserve explicit property overrides.
  `allow_async: false` waits for page creation, while the template may still
  apply separately. Space pending refetches with backoff (for example 5, 15,
  then 30 seconds). At the observation timeout, report template completion as
  unconfirmed. For a blank template without distinct defaults, explicit
  creation properties cannot prove template application. Once an icon has
  been repaired, it is no longer evidence of template completion.
- If a known matching template cannot be applied, report the limitation before
  a creation that requires it. Follow explicit no-template exceptions in the
  invoking workflow. If creation already happened, inspect that page, preserve
  its content, and avoid recreating the page to retry.
- On updates, verify relevant template conventions and icon, preserving
  existing content and data without reapplying the template. Repair a missing icon with the verified template
  or workflow-specific icon where supported. Refetch and report icon repair
  separately from template application. Refresh temporary uploaded-icon URLs
  from live data each time they are needed.
