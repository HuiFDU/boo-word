# Requirements: Mistake Book fresh same-skill practice

## Baseline (verified by reading existing V3.1 code; NOT introduced by this feature)
- A wrong answer saves the ID to `boo-word.v1.mistakes`, crosses out the choice, shows a generic per-type hint and **Try again**. After two wrong picks the authored `clue` appears. Crossed-out choices stay disabled on retry.
- Notebook practice (`session.mode === "book"`) replays the same question. First-try correct writes the ID to `boo-word.v3.mastered`; a wrong answer removes it. It never writes `solved` or chapter stars.
- Gap: mastery can be earned by re-answering the identical question (memory, not skill).

## R1 Authored fresh practice pairs
1. At least one original practice question per chapter (letters, sentence, reading evidence), matched to its source by stable `sourceId`.
2. Own ID; prompt differs from source; option set not identical to source; reading items use a different passage.
3. Same type/chapter; option count within one of the source's.
4. Realistic child-friendly distractors.
5. First wrong feedback never reveals the answer. Authored `clue` (shown after two misses) and `gloss` must not contain the correct option or the target word.

## R2 Practice flow
1. Paired card -> paired item with shuffled options. Unpaired card -> original question as before.
2. Rows for paired cards say fresh practice is available; unpaired rows must not claim an authored challenge.
3. Hint, Try again, crossed-out choices, companion skills, keyboard and reduced-motion behavior work.

## R3 Notebook integrity
1. One card per source ID; a miss on a practice item saves the source ID; stored practice IDs resolve to source and are de-duplicated.
2. Missing/corrupt/old localStorage loads without errors (existing tolerant `readIds`).

## R4 Mastery
1. `boo-word.v4.fresh` stores source IDs mastered via fresh practice: first-try correct adds, wrong removes.
2. For paired cards the fresh indicator and pending count depend only on that set. Legacy `v3.mastered` entries are never deleted by this feature and display as "Earlier star".
3. Unpaired cards keep the existing rule and label.
4. Notebook review never changes `solved`, campaign lights, `meta.stars`, or companions.

## R5 Compatibility
Campaign and its retry unchanged. v1/v3 keys unchanged. Assets, soundtrack, characters, story, desktop layout, reduced motion unchanged. No dependencies. Offline.

## R6 Verification
`validate.cjs` checks pair structure, no leakage, and static wiring regressions. Browser steps are manual (see tasks.md).
