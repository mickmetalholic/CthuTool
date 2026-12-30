# Calibre books and magazines

Use the [NAS approval workflow](../SKILL.md#plan-and-approve-writes) for every catalog change. Read-only searches need no write plan. Keep the two catalogs separate even if titles or numeric IDs coincide.

| Share and managed folder | Unit of management | Primary evidence |
| --- | --- | --- |
| `01.Books/Book Library` | One edition of a book or volume | ISBN or other edition ID, title, authors, language, publisher, edition, series and volume |
| `01.Magazines/Magazine Library` | One issue, combined issue or special of one edition | Publication, regional/language edition, cover date, volume, issue number and special designation |

Inbox and Archive are ordinary storage outside these catalogs. A file there is not proof of a catalog entry. A book about games or a PDF in another share does not automatically belong here.

## Select the catalog

1. Check the live share and folder. Treat `metadata.db` as a management boundary. Calibre owns author directories, numeric folder suffixes, format filenames, OPF files and covers. Never edit these by hand, run SQL against the database or use the NAS copy scripts inside the library.
2. Use the authorized Calibre application on the host that owns the library, or `calibredb` against its authenticated Calibre Content server. Never open a live catalog directly over SMB, a mapped drive or a synced copy. Avoid concurrent writers. A Calibre-Web address or a reachable share alone does not establish a compatible Content server.
3. Check `calibredb --version` and command help. Explicitly pass the verified library on every call. For a known Content server, use `calibredb list --with-library "<server-base>/#-"` to discover IDs, then select `<server-base>/#<library-id>`. Confirm the mapping with the displayed library name and sample records. Do not guess IDs from folder names or use the default catalog. Use the authorized session or secure input for credentials. Keep secrets out of plans and command arguments.
4. If the catalog is unavailable, report filesystem findings separately and leave catalog actions pending. Never initialize a missing library as a side effect of a lookup.

## Find and compare

Substitute verified values. Use an explicit existing host-local library path only on its owning host. Start narrow, broaden to aliases and identifiers, and remove or adjust the preview limit before claiming completeness.

~~~sh
calibredb list --with-library "<library>" --for-machine --fields title,authors,identifiers,formats,languages,publisher,pubdate,series,series_index,tags --limit 25 --search 'title:"<title>"'
calibredb show_metadata --with-library "<library>" --as-opf <record-id>
~~~

- **Books.** Preserve original script, ordered creators, translation, publisher, publication date and edition. Compare ISBNs by format and check the copyright page. Different ISBNs may identify different formats of the same edition. Keep translations, revisions, abridgments and separate volumes distinct. Match existing series spelling and verified series indices. Never derive a record ID or title from a transliterated folder.
- **Magazines.** Check the masthead, cover and imprint. Reuse sibling metadata conventions, e.g. `Publication - 2025.03` for a monthly title or `刊名 2025年第02期` for a numbered issue. Preserve weekly dates, special issues, combined numbers, supplements and total issue numbers when present. Do not invent a day for a month-only cover date or split a combined issue. An ISSN identifies a publication and cannot identify a specific issue. Audit missing issues against the verified schedule for that edition.
- **Both.** Inspect existing custom fields before using them. Preserve unrelated identifiers, tags, comments, covers, ratings and reading state. Confirm the actual format, file size and content. Distinguish a missing format from a missing record. Use the shared metadata skill for unresolved public identities.

## Plan and apply

Show the library ID, record ID or proposed new record, matching evidence, source files and hashes, existing and proposed formats, field changes, conflicts and originals to retain. For metadata-only edits show the field diff. Re-read the affected records and check source snapshots after approval. Use the application or the corresponding command below only for the approved operation.

| Decision | Action |
| --- | --- |
| Verified new edition or issue | Add one source to the selected catalog. Capture the new ID and check it before attaching anything else. |
| Same edition, new format | Attach to that verified ID with `add_format --dont-replace`. |
| Same format already present | Skip verified identical bytes. For different scans, revisions or quality, retain both sources and resolve the conflict before writing. |
| Correct a field | Use a targeted field edit. For lists, preserve the complete set of unmodified values. |

~~~sh
calibredb add --with-library "<library>" --title "<title>" --authors "<creators>" "<source-file>"
calibredb add_format --with-library "<library>" --dont-replace <record-id> "<source-file>"
calibredb set_metadata --with-library "<library>" --field "publisher:<publisher>" <record-id>
~~~

Avoid automatic merges, forced duplicates, full OPF replacement and bulk directory imports. Treat conversion, embedding metadata into files, replacement, deletion, merging records and cover changes as separate actions requiring explicit scope.

Re-query each affected ID. Verify fields, format list, readability and expected count change. For byte-preserving imports compare stored size and SHA-256 with the original. If Calibre transformed a format or remote access prevents verification, state what remains unverified. Retain source files and report skipped or failed records. A successful import never authorizes removing the source.

See the [calibredb manual](https://manual.calibre-ebook.com/generated/en/calibredb.html) and [Calibre network storage guidance](https://manual.calibre-ebook.com/faq.html#i-am-getting-errors-with-my-calibre-library-on-a-networked-drive-nas).
