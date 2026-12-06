---
name: anki-create-english-expression-card
description: Create English Expression Anki notes from marked expressions in a sentence or excerpt. Use only when explicitly invoked as $anki-create-english-expression-card.
---

# English Expression cards

Use the Toolkit `anki` skill and its remote Anki MCP for connection, sync preflight, duplicate checks, writing, and post-write sync. Host tool prefixes may differ. This skill supplies the English card format; it does not call the old `cthu_anki_*` tools.

## Read the input

- Use each `[[...]]` span as a target. If a span is `[[label|surface]]`, use `surface` as the expression and sentence text; `label` is only a meaning or lemma clue. When brackets exist, ignore bold spans for target selection.
- Otherwise, use each `**...**` span. Without markers, use the last short non-tag line as the expression clue. For an excerpt, select the one sentence containing the intended span. If the target or occurrence is ambiguous, ask before writing.
- Remove markup from stored fields. When there are multiple targets, make one note per target. Cloze only that note's target; leave other targets as plain text.
- Tags are optional. Accept `tags:` or a standalone tag-like line containing `::`, spaced `A - B` hierarchy, or an existing collection tag (check `get_all_tags` if needed). Split comma-separated tags, trim whitespace, and convert spaced hierarchy separators to `::`; preserve unspaced hyphens. If none are supplied, use `[]`.

## Build each note

Deck: `0.English`. Model: `English Expression`. Required fields: `Sentence`, `Expression`, `Explanation`.

- `Sentence`: the selected English sentence, with the target span as `{{c1::<expression>::<hint>}}`. The hint has two to four short meaning-based synonyms or paraphrases, without spelling, initials, or word-count cues.
- `Expression`: the expression without input markup.
- `Explanation`: English HTML in the collection's `Definition:<br>...<br><br>Synonyms:<br>...<br><br>Other Examples:<br>...` style. Give five to eight useful synonyms or paraphrases and usually three to five natural examples.

Example:

```text
Sentence: Nutrition labels can offer some helpful clues if you can {{c1::get past the maze of::navigate / work through / overcome}} information and jargon.
Expression: get past the maze of
Explanation: Definition:<br>To move through a confusing set of information or obstacles.<br><br>Synonyms:<br>navigate, work through, overcome, make sense of, find a way through<br><br>Other Examples:<br>She helped me get past the maze of paperwork.<br>We need to get past the maze of conflicting advice.<br>The guide helped us get past the maze of options.
```

## Create and report

Follow the `anki` skill's sync preflight. Confirm the deck and model exist with `get_deck_names` and `get_model_names`; confirm exact fields with `get_model_field_names`. Check plausible duplicates with `find_notes` and `get_notes_info`. Prepare all candidates before writing, and resolve unclear expressions, fields, or duplicates first. Do not use a separate batch-validation tool.

For a preview request, show the candidates without writing. Otherwise call `add_note` for each candidate with the deck, model, fields, and optional tags. Follow the `anki` skill's immediate post-write sync after each confirmed write before the next write. If a write or sync is uncertain, follow its recovery rules and stop further writes until resolved.

After writing, show each card **in the chat** under a heading with its expression and note ID. Show the deck, `Sentence` with exact cloze syntax in inline code or a code block, and the `Explanation` rendered as readable Definition, Synonyms, and Other Examples sections. Show tags and write/sync status separately. Do not attempt to open Anki Browser or rely on local Anki being open. If creation or sync failed, label the candidate or confirmed write accurately rather than presenting it as complete.
