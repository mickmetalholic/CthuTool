# Notion Management Specification

## Purpose

Provide one explicitly invoked entry point that loads only the library-specific guidance needed for personal Notion management requests.

## Requirements

### Requirement: Shared Notion access skill
The Toolkit SHALL distribute the `notion` skill and its template guidance to all six targets. The `notion-manage`, `notion-review-notes`, and `english-story-retelling` skills SHALL use it for host connection selection, capability checks, schema discovery, template handling, scoped reads and writes, and result verification while preserving their business-specific authorization and operation rules.

#### Scenario: Packaging Notion workflows
- **WHEN** a Toolkit package is built for any supported target
- **THEN** the shared Notion skill and all three business skills SHALL be included
- **AND** each workflow SHALL use the host's authorized Notion connection and its supported capabilities

### Requirement: Single manual entry point
The Toolkit SHALL expose only `notion-manage` for the 28 library management workflows, with implicit invocation disabled. All six packages SHALL include the indexed references.

#### Scenario: Explicit invocation
- **WHEN** the user invokes `$notion-manage` with a clear library request
- **THEN** the shared CRUD rules and that library's guidance govern the operation without a mandatory second confirmation

### Requirement: Selective library reference loading
The skill SHALL keep an index and common rules in its entry point and load only relevant library references. It SHALL clarify ambiguous destinations and SHALL NOT treat a related database as independently authorized for management.

#### Scenario: Music work matching
- **WHEN** a Music Release request needs Works matching
- **THEN** the skill additionally loads Classical Work guidance without gaining permission to create or edit works

#### Scenario: Ordinary book query
- **WHEN** a user asks for books
- **THEN** only the book reference is needed, with no music resolver or unrelated library references loaded

### Requirement: Independent catalogs and personal records
The skill SHALL support direct requests for People & Organizations, Book Series, Magazine Library, Magazine Issue, Podcast Library, Classical Work, Video Game Series, Video Game Developer, Video Gaming Emulator, Variety Shows, Food, Consumables, Ideas, Aircraft Types, Airports and Aircraft Encounters. It SHALL apply the shared CRUD rules to the requested records without granting new side effects to earlier workflows.

#### Scenario: Choosing the right publication
- **WHEN** the user requests a magazine article or individual podcast episode
- **THEN** the skill SHALL use Knowledge Vault and its supported types, resolving the publication or show through existing relations
- **AND** a magazine issue SHALL use Magazine Issue with a verified magazine relation

#### Scenario: Capturing private information
- **WHEN** a user records an idea or aircraft encounter
- **THEN** private content SHALL stay out of public metadata lookups
- **AND** the skill SHALL preserve personal flight status and avoid writing rollups

#### Scenario: Template selection by library
- **WHEN** a Food entry is created
- **THEN** the skill SHALL distinguish the category templates by live defaults, IDs and icons
- **AND** Book Series, Video Gaming Emulator, Aircraft Types and Organization entries SHALL use their verified dedicated templates

### Requirement: Safe cross-library operations
The skill SHALL share duplicate, relation, removal, option and template policies across library guides. Local preflight checks SHALL remain read-only and portable hosts SHALL follow equivalent instructions.

#### Scenario: Query allowance unavailable
- **WHEN** SQL and rows share an exhausted allowance
- **THEN** check effective view filters, paginate and deduplicate by page ID
- **AND** a partial result or empty search alone SHALL NOT authorize creation

#### Scenario: Missing or incomplete relation
- **WHEN** a verified target is missing from a managed library
- **THEN** group candidates for explicit selection, reuse confirmed pages and create only explicitly selected or requested targets before linking
- **AND** an ambiguous identity, incomplete membership or stale snapshot SHALL block an affected whole-set write

#### Scenario: Missing related records awaiting a decision
- **WHEN** any library has eligible missing related records without an explicit user decision
- **THEN** the skill SHALL group them in one numbered question offering all, none, or selected names or numbers
- **AND** it MAY complete independent work but SHALL keep the task pending until the user explicitly answers, including for optional relations
- **AND** tool acknowledgement, preselection, timeout, silence or unrelated instructions SHALL NOT resolve the question
- **AND** if the choice interface is unavailable or remains unanswered after independent work, the skill SHALL show the same numbered question in chat and pause for a reply
- **AND** on reply it SHALL resume from verified saved pages without duplicating them and clarify ambiguous selections before acting

#### Scenario: Dependent record removal
- **WHEN** an intended removal affects other records
- **THEN** preview affected libraries, links and counts and obtain confirmation covering the current impact
- **AND** incomplete dependency checks SHALL block the affected removal

#### Scenario: New option
- **WHEN** a requested value cannot be mapped to a live option
- **THEN** ordinary record writes SHALL leave the option list intact
- **AND** only a separate authorized addition to a designated extensible field may extend the complete verified list

### Requirement: Preserve existing behavior and portable helper
The unified skill SHALL preserve library identity, personal-field, relation, template/icon, and image-output requirements. The optional music resolver SHALL remain usable from the installed skill directory without a repository-specific path.

#### Scenario: Installed music helper
- **WHEN** music enrichment uses a copied Toolkit installation
- **THEN** its resolver and linked notes remain available within the unified skill

### Requirement: Explicit template application and verification
Creation SHALL explicitly apply the selected live template using the connector's template parameter, without conflicting body content. The skill MUST distinguish background creation success, template application, and icon repair, and MUST NOT silently treat copying an icon as successful template application.

#### Scenario: Asynchronous template
- **WHEN** background creation reports success
- **THEN** the skill refetches with bounded backoff to verify template defaults and icon before dependent edits, allowing blank template bodies and requested property overrides
- **AND** an observation timeout SHALL mean unconfirmed completion, not proven failure; copied icons or explicit property overrides alone SHALL NOT prove template application

#### Scenario: Missing or unsupported template
- **WHEN** a matching template is absent or cannot be applied
- **THEN** the skill discloses the gap and clarifies before affected creation unless the library explicitly allows a no-template exception

#### Scenario: Recovery after creation
- **WHEN** an existing newly created page has unresolved template application
- **THEN** the skill inspects that page, preserves content, reports icon repair separately, and does not recreate it

### Requirement: Cover source and delivery workflow
For new media entries and requested cover completion or replacement, the skill SHALL use verified direct image links from Goodreads for English books, TMDB Movie then IMDb for movies, TMDB TV matching season posters for multi-season dramas and TMDB TV then IMDb for other dramas, IGDB where possible for games, TMDB then IMDb for documentaries, IMDb for animation, and MusicBrainz / Cover Art Archive then Discogs front-cover direct links for music releases. Music artwork SHALL match the verified release group or recording; actual image URLs SHALL come from source pages or API responses. Missing TMDB posters for multi-season dramas SHALL be reported without automatic substitution. Other cases SHALL use matching Douban cover files, including Chinese books, comics, and unavailable direct-link covers. For documentaries, the Douban fallback SHALL save the matching image locally under ~/downloads for manual setting without automatic native upload. Existing covers SHALL be preserved unless replacement is requested. Knowledge, channels, apps, people/organizations, and belongings inventory SHALL have no cover requirement.

#### Scenario: Direct-link cover
- **WHEN** a matching image from an applicable direct-link source is available
- **THEN** the skill SHALL set the page cover using that image URL and refetch to verify the result, preserving the template icon

#### Scenario: Douban file upload
- **WHEN** a verified Douban image for a library other than documentaries is downloaded and the connected Notion tool supports file uploads
- **THEN** the skill SHALL upload the file through that connection, assign it as the page cover, and verify the cover independently of upload success
- **AND** it SHALL not read local Notion tokens or extract MCP credentials

#### Scenario: Connected upload unavailable
- **WHEN** the connected tool cannot upload or assign the cover
- **THEN** on a host that can save local downloads, the skill SHALL retain the verified downloaded image under ~/downloads and return its absolute path and the Notion page link for manual setup without blocking successful record creation
- **AND** if image download failed, it SHALL report the failure without claiming a local file exists

#### Scenario: Manual cover setup without local file access
- **WHEN** the current session cannot save a local file and the cover requires manual setup
- **THEN** the skill SHALL provide the Notion page link and the verified image link, or the matching source page if a direct image link is unavailable
- **AND** it SHALL report the cover as still pending

### Requirement: Original names for entry titles
When creating or renaming public catalog entries, the skill SHALL use verified original-language names in their original script. Books SHALL use the selected edition's published title, including the Chinese title for a Chinese translation and the English title for an English edition. Translated names and aliases SHALL remain usable for search and identity matching. Official or self-used names SHALL apply to channels, apps, people and organizations, subject to the person-specific script conventions below.

Personal notes, belongings, food, consumables, ideas and aircraft encounters SHALL retain user-supplied labels. This rule SHALL NOT authorize renaming records during unrelated updates or merging distinct editions or seasons.

#### Scenario: Translated title supplied
- **WHEN** a user supplies a translated title to create a non-book work entry
- **THEN** the skill SHALL resolve the matching work and write its verified original title while preserving the intended edition or season and library source priorities
- **AND** it SHALL clarify an unverified original name rather than guess or invent a transliteration

#### Scenario: Existing translated title during an unrelated update
- **WHEN** the user updates only a personal score or status
- **THEN** the skill SHALL preserve the existing name without performing an incidental rename

### Requirement: Shared maintenance rules
The entry point SHALL own common CRUD, live-schema, naming, personal-field, note-body, date-precision, relation-preservation, and write-verification rules. Template application and icon recovery SHALL be maintained in one shared reference loaded for creation or updates. Library references SHALL retain their distinct sources, identity scope, schema hints, template selection, icons, and related-record permissions rather than repeat the common workflow.

#### Scenario: Library creation or update
- **WHEN** the skill creates or updates an entry in any library
- **THEN** it SHALL load the shared template workflow and the selected library's applicable conventions
- **AND** App website icons, type/platform-specific templates, seasonal TMDB covers, and library-specific relation permissions SHALL remain intact

#### Scenario: Read-only lookup
- **WHEN** the user requests only a query
- **THEN** the skill SHALL not require loading template or cover mutation workflows

### Requirement: Connected cover assignment
The skill SHALL assign verified covers through the host's connected Notion tool when supported, preserving existing covers unless replacement is requested. It SHALL verify assignment separately from upload success and return the available image or source for manual setup when the connected tool cannot complete the write. Image identity and source selection SHALL remain agent responsibilities.

#### Scenario: Existing or concurrently changed cover
- **WHEN** a cover exists without explicit replacement intent, or changes between initial read and assignment
- **THEN** the skill SHALL preserve it and report the outcome without blindly overwriting it

#### Scenario: Uncertain cover assignment
- **WHEN** an update result is uncertain or refetch does not verify the assigned cover
- **THEN** the skill SHALL inspect state before retrying, report unresolved uncertainty, and provide the available image or source for manual setup

### Requirement: Shared in-app browser fallback
For all libraries and related entities, when public metadata or image retrieval fails or returns incomplete content, the skill SHALL try opening the matching source page in the in-app browser before changing sources. It SHALL read rendered evidence and actual image URLs through supported browser tools, preserving source priorities and identity/edition scope. This read-only fallback SHALL NOT access unrelated tabs, history, cookies, storage, credentials, or profile files.

#### Scenario: Incomplete or blocked source retrieval
- **WHEN** ordinary retrieval fails or omits needed metadata or image URLs
- **THEN** the skill SHALL try the corresponding source page in the in-app browser as part of the requested lookup
- **AND** if browser access remains unavailable or blocked, it SHALL report the limitation and follow existing source/cover fallbacks, handling login or verification under normal browser handoff requirements

### Requirement: Select missing people for movie and drama creation
When adding movies or dramas, the skill SHALL deduplicate credited identities and directly link verified existing people. It SHALL present only missing people with names, roles, and relevant work/season context for explicit selection before creation. A person spanning roles or seasons SHALL appear once. Ambiguous matches SHALL be clarified rather than duplicated.

#### Scenario: Select new people
- **WHEN** verified credited people are absent from the relation target
- **THEN** one question SHALL list numbered candidates and offer `全部添加` and `都不添加`, with the tool's built-in free-text input accepting selected names or multiple numbers; no redundant Other option SHALL be added
- **AND** if UI preselection is mandatory, `都不添加` SHALL be preselected; without a choice-capable tool, the same answers SHALL be accepted in text, and ambiguous or conflicting selections SHALL be clarified
- **AND** only selected missing people SHALL be created with the live Person template, a verified icon and any type property present in the live schema, and supported role tags, then linked to the work
- **AND** silence or preselection SHALL NOT authorize creation; unselected people SHALL remain uncreated and unlinked

#### Scenario: Independent creation work
- **WHEN** the missing-person selection is pending
- **THEN** independent metadata, template, cover, and existing-person links SHALL complete without recreating the work later
- **AND** this workflow SHALL NOT trigger unsolicited backfill of existing dramas or expand other libraries' related-record creation permissions

### Requirement: Catalog link completeness on creation
On creation, the skill SHALL attempt to populate each catalog-specific URL property in the live schema with a verified matching work, edition, or season link, independently of metadata and cover source priorities. Movie and drama creation SHALL attempt TMDB, IMDb, and Douban links. It SHALL preserve the existing metadata and cover priorities, report unverified links left unset, and neither invent identifiers nor add schema fields or body links to compensate. Generic Reference fields SHALL retain their library-specific source policy.

#### Scenario: Primary metadata source is sufficient
- **WHEN** TMDB provides complete metadata for a movie or drama
- **THEN** the skill SHALL still try to verify IMDb and Douban links for their own URL fields
- **AND** a season record SHALL use matching season links where available and disclose series-level catalog scope

#### Scenario: Partial catalog scope
- **WHEN** a secondary catalog link covers only part of the selected season
- **THEN** the skill SHALL prefer a full-scope link; it MAY retain a user-approved representative part link while disclosing its scope
- **AND** The Glory SHALL retain Douban 35314632 for its full 16-episode record as explicitly requested; other unapproved partial links SHALL remain unset
- **AND** it SHALL not split a season solely to match that catalog's release parts

### Requirement: Person naming and current schema
Person names SHALL use verified Traditional Chinese for Hong Kong/Taiwan people and verified Hanja for Korean people when available, otherwise verified Korean. Unverified transliterations SHALL NOT substitute for Hanja. Template selection SHALL use actual entity identity; an absent Entity Type property SHALL NOT be required or recreated.

#### Scenario: Person creation with no type property
- **WHEN** an authorized person creation targets a schema without Entity Type
- **THEN** it SHALL select the live person template, verify the icon, and apply the relevant naming convention without writing a nonexistent type property

### Requirement: Local cover handoff
The cover helper SHALL accept a browser-downloaded local image, bound its read to the image size limit, validate it using the same image checks as URL downloads, preserve the input file, and continue through the existing upload and manual-fallback workflow without fetching the image origin again.

#### Scenario: Browser download after blocked image URL
- **WHEN** the caller supplies a verified local image after direct retrieval failed
- **THEN** the helper SHALL validate and save a collision-free copy under ~/downloads and upload it when native API access is available
- **AND** absent credentials SHALL return a validated local file for manual setting without uploading

### Requirement: Year suffixes only for disambiguation
Entry names SHALL omit added release/publication year suffixes by default. Verified same-name works or versions MAY use ` (YYYY)` when needed for disambiguation. Official title years and meaningful season, volume, edition, and version labels SHALL be preserved.

#### Scenario: Requested name cleanup
- **WHEN** the user requests removal of unnecessary year suffixes
- **THEN** the skill SHALL verify identity and name collisions before renaming, preserve disambiguating years, and avoid merging or changing unrelated records

### Requirement: Manage personal belongings and containment safely
The unified skill SHALL also provide explicitly invoked CRUD for the existing
Belongings Inventory data source, with a selectively loaded library reference.
It SHALL use live property names, options, templates, and relation targets, and
SHALL NOT modify the database schema, options, or views as part of record CRUD.
Inventory labels, prices, dates, sources, priority, and storage assignments are
user-supplied facts, not product catalog metadata. When no applicable live
template is available, this inventory MAY use its documented no-template
exception; a missing icon or unapplied template SHALL NOT be reported as
successfully applied.

#### Scenario: Similar physical items
- **WHEN** the user asks to add an item with the same name, brand, or model as an existing item
- **THEN** the skill SHALL check contextual candidates, preserve distinct physical units and user labels, and clarify any unresolved same-item versus additional-unit ambiguity before creating
- **AND** it SHALL NOT invent a quantity field, auto-relabel the user's item, or infer ownership, price, or storage from public metadata

#### Scenario: Find or move an item in nested storage
- **WHEN** the user asks where an item is, what a container holds, or to move one item into another container
- **THEN** the skill SHALL resolve the exact records and follow verified `Stored place` / `Contents` self-relations, with cycle detection, without conflating them with `Group` or `Storage Category`
- **AND** it SHALL preserve unrelated relation members and fields, reject self/descendant containment, use the user's add-versus-move intent, and verify reciprocal links after mutation

#### Scenario: Remove a container with contents
- **WHEN** an item targeted for reversible removal contains other inventory records
- **THEN** the skill SHALL disclose the dependent records and clarify their intended location before removal, without cascading deletions, detaching, or relocating contents on its own

#### Scenario: Unavailable templates or unexpected field spelling
- **WHEN** the live inventory has no applicable template or contains the observed misspelling `Prority`
- **THEN** the skill MAY create without a template under the inventory-specific exception and SHALL report that choice, leave unverified icons unset, and use the exact live property name rather than modifying the schema
