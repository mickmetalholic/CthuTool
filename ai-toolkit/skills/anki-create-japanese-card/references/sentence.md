# Japanese Sentence

Deck: `0.Japanese::Japanese Sentences`. Model: `Japanese Sentence`. Required fields: `文`, `ヒント`, `訳`, `メモ`.

## Parse the grammar point

Accept an inline marker such as `うちの課は女性がよく飲みに行くの**に対して**、男性は皆まっすぐ家に帰る。`, a `[[...]]` span, or a separate `に対して` line. A tag-like line is a tag, not a grammar clue. If the clue is inflected, a partial phrase, or a minor typo, infer the matching construction only when clear. If it occurs more than once without a marker, or multiple spans are marked, ask which construction to study.

Store the canonical grammar pattern in `ヒント`, usually in citation form with `～`: `買うことにした` becomes `～ことにする`. Ask when multiple patterns could explain the same phrase.

## Choose the cloze span

Hide the smallest natural phrase that carries the construction. The marked grammar clue locates the phrase but does not necessarily define the entire cloze. Include a governed predicate, adjective, noun, or nominalizer when needed: prefer `行くのに対して`, `買うことにした`, `先生だって`, or `聞いたところによると` over an isolated particle or suffix. Use only the marker when it is already the complete learning target, a wider span would hide unrelated content, or the user explicitly requests it. Ask when multiple wider spans are plausible.

## Fill the fields

- `文`: Japanese sentence with one cloze `{{c1::<natural span>::<short English meaning hint>}}`.
- `ヒント`: canonical grammar point, not the hidden sentence fragment.
- `訳`: natural English translation of the full sentence.
- `メモ`: English explanation of the grammar meaning, connection pattern, and its role in this sentence.

Example:

```text
文: 冷蔵庫が壊れたので、新しいのを{{c1::買うことにした::decided to buy}}。
ヒント: ～ことにする
訳: The refrigerator broke, so I decided to buy a new one.
メモ: ～ことにする expresses a decision made by the speaker or subject. Here the speaker decides to buy a new refrigerator because the old one broke.
```
