# Content brief for lesson files

Lesson files follow the lesson order of "Minna no Nihongo Shokyu" (2nd edition). Book I = lessons 1–25 (done), Book II = lessons 26–50.
Each file `src/data/lessons/lessonNN.json` must match the `Lesson` interface in `src/types.ts` exactly. Look at `src/data/lessons/lesson24.json` as a reference for format and quality.

## Rules

- **Originality:** write ALL explanations, example sentences and drills yourself. Do NOT reproduce the textbook's dialogues, example sentences, exercises or explanation text. Following its lesson order and vocabulary scope is fine. Don't use the textbook's recurring characters; use generic names (田中, 木村, キム, リー, マリア …).
- **vocab:** 30–45 entries per lesson — the core words a learner meets at that point. IDs `"L26-V001"`… `kana` must be PURE kana (hiragana/katakana, ー, ～ allowed; no kanji, no romaji, no brackets like ［］). `kanji` only when the word is normally written with kanji. Verbs in ます-form (`"なおします"` / `"直します"`) with correct pos verb1/verb2/verb3 (watch group II exceptions: おきます, あびます, できます, かります, たります, きます(着), etc.). い-adj dictionary form, な-adj stem. Short English glosses.
  - Avoid repeating words already taught in earlier lessons — see `scripts/book1-vocab.txt` (Book I words) and any Book II lesson files that already exist. A repeat is only OK if it's a genuinely new meaning (then explain in `note`).
- **grammar:** one entry per listed grammar point, ids `"L26-G1"`… Each has: `pattern`, one-line `meaning`, `explanation` (2–5 plain-English sentences for a learner who has finished Book I; include conjugation rules compactly for form-introducing points; flag common mistakes and contrasts with similar grammar), exactly 3 `examples`, and 6 `drills` (form-conjugation points may have 8, mostly "make the potential form: かきます →" style input drills).
- **examples:** `jp` uses natural kanji; `kana` is the full reading in PURE kana (punctuation 、。？！ allowed; no kanji, no romaji, no Latin letters, no 「」, no …, no ／); `en` natural English.
- **drills:** mix ~4 `choice` + ~2 `input`. Use ＿＿ (two full-width underscores) to mark the gap in `prompt`. Use vocabulary from this and earlier lessons. `choice`: 3–4 distinct options, `answer` = zero-based index, vary which index is correct, wrong options must be clearly wrong (not merely less natural). `input`: answer short (a particle, word or conjugated form) and in PURE kana; list `accepted` alternatives when several are correct. Input-drill prompts written in kana. `en` = meaning of the completed sentence. One-sentence `explain` on each drill.
- **kanji:** 5–7 kanji per lesson from that lesson's vocab, each with `meaning`, `on` (katakana), `kun` (hiragana; write okurigana as plain hiragana like "おもう", no brackets), and 2–3 `words` (word, pure-kana reading, en). NEVER use a kanji listed in `scripts/book1-kanji.txt` or already used in another Book II lesson file.
- **Accuracy matters most:** double-check readings, particles, conjugations, verb groups and keigo forms. Natural, correct Japanese only.

## Writing files

Use the Write tool (UTF-8). Do NOT use PowerShell (Set-Content / Out-File / Get-Content) to create, read-modify or edit these files — Windows PowerShell 5.1 corrupts UTF-8 Japanese text. Do not touch any file other than your own lesson files.

## Checking

Run from the project folder: `node scripts/validate.mjs <your lesson numbers>` and fix every error until it prints "All valid". Then re-read and spot-check at least 10 items for Japanese accuracy.

Report back briefly: per lesson counts (vocab/grammar/kanji), validator result, and any doubts about accuracy.
