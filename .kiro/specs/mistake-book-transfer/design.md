# Design: Mistake Book fresh same-skill practice

## Data
`dist/questions.js` keeps `window.BOO_QUESTIONS` (18, unchanged) and adds `window.BOO_PRACTICE_PAIRS`:
`{ id: "fresh-<sourceId>", sourceId, type, chapter, storyTag, prompt, options, answer, keyword, clue, gloss, explanation, word?, speakSentence?, passage?, evidence? }`.
A separate array leaves shelves, counts and star math untouched.

## app.js
- Load pairs defensively into `pairBySource` (sourceId -> item with 0-based `chapter`, `fresh: true`) and `sourceOfFresh`. Invalid pairs are ignored (card falls back to same-card practice).
- `cardId(q) = q.sourceId || q.id` for notebook writes. `savedQuestions()` maps stored IDs through `sourceOfFresh` and de-duplicates.
- `freshMastered` set from `boo-word.v4.fresh`. `isCardDone(q)`: paired -> fresh set; unpaired -> `mastered`.
- `begin("book")` swaps paired sources for shuffled practice items.
- `answer()`: wrong on fresh item saves source ID and removes it from the fresh set only; first-try correct adds it. Unpaired and campaign paths unchanged.
- `quiz()` guards passage page numbering for practice items.
- Notebook pills: `★ Fresh practice mastered`, `Earlier ★ · try fresh practice`, `Fresh practice ready`; unpaired keep `★ Mastered` / `Needs practice`.

## style.css
Two static pill variants; no animation, so reduced motion is unaffected.

## Save compatibility
v1/v3 keys and sound key untouched; v4.fresh is additive.
