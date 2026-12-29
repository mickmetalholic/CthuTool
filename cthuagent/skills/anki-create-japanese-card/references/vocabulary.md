# Japanese Vocabulary

Deck: `0.Japanese::Japanese Vocabulary`. Model: `Japanese Vocabulary`. Required fields: `単語`, `読み方`, `穴埋め例文`, `例文`, `意味`.

## Parse the target

For `子供が生まれて（うまれて）うれしかった**一方で**、[[重い]]責任（せきにん）も感じた。`, study `重い`; the bold grammar span is context. If there is no `[[...]]`, use a single `**...**` span. Otherwise accept a separate vocabulary line when it identifies one word or inflected form in the sentence. Do not mistake a tag-like line for the vocabulary clue. Ask when multiple targets remain.

Use the exact sentence form as `surfaceForm` and the dictionary form as `lemma`. Convert inflected forms when confident, such as `重かった` to `重い` or `起こします` to `起こす`. Ask when dictionary form or reading is uncertain.

## Fill the fields

- `単語`: dictionary form, which may differ from the sentence form.
- `読み方`: reading of the dictionary form.
- `穴埋め例文`: original sentence with only the target surface form replaced by a short contextual English cue in square brackets. Preserve other kana annotations.
- `例文`: original sentence without target markup; preserve kana annotations.
- `意味`: English meaning and useful context-specific nuance.

Example:

```text
単語: 重い
読み方: おもい
穴埋め例文: 子供が生まれて（うまれて）うれしかった一方で、[serious]責任（せきにん）も感じた。
例文: 子供が生まれて（うまれて）うれしかった一方で、重い責任（せきにん）も感じた。
意味: heavy; serious; significant. Here it describes the weight of responsibility.
```

For an inflected target, keep the original sentence in `例文` while writing the lemma to `単語`. Keep the cue short; put fuller explanation in `意味`.
