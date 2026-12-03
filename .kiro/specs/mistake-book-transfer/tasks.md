# Tasks
- [x] 1. Inspect app.js, questions.js, style.css, README.md, validate.cjs; record baseline.
- [x] 2. Author six pairs in dist/questions.js (BOO_PRACTICE_PAIRS).
- [x] 3. app.js: load/validate pairs, cardId, freshMastered, isCardDone.
- [x] 4. app.js: book-mode swap, answer() fresh rules, quiz() passage guards.
- [x] 5. app.js: notebook rows/summary/badge.
- [x] 6. style.css pills.
- [x] 7. validate.cjs pair + regression checks.
- [x] 8. README section.
- [x] 9. Run `node validate.cjs`.
- [x] 10. Manual browser checks: campaign wrong -> Try again keeps crossed-out choice; paired card shows "Fresh practice ready"; first-try fresh answer -> gold pill, survives reload; lights/stars/companions unchanged; unpaired card still practices original; set `boo-word.v4.fresh` to `"garbage"` and confirm no error.

Verification: node validate.cjs and node test-mistake-book.cjs passed with the Windows Chrome installation and a new temporary profile. Audio playback and the visual ending were not checked in this automated pass.

