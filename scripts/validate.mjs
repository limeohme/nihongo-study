// Validates lesson JSON files against the schema in src/types.ts.
// Usage: node scripts/validate.mjs [lessonNumbers...]
import { readFileSync, existsSync, readdirSync } from 'node:fs'

const POS = ['noun','pronoun','verb1','verb2','verb3','i-adj','na-adj','adverb','counter','particle','conjunction','expression','other']
const KANA = /^[\u3040-\u30ff\u30fc～〜・ 　、。？！?!（）()0-9０-９]+$/

const nums = process.argv.slice(2).map(Number)
const lessons = nums.length
  ? nums
  : readdirSync('src/data/lessons').map(f => /^lesson(\d+)\.json$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b)
let errors = 0
const err = (f, m) => { errors++; console.log(`${f}: ${m}`) }

for (const n of lessons) {
  const f = `src/data/lessons/lesson${String(n).padStart(2, '0')}.json`
  if (!existsSync(f)) { err(f, 'missing'); continue }
  const before = errors
  let d
  try { d = JSON.parse(readFileSync(f, 'utf8')) } catch (e) { err(f, 'invalid JSON: ' + e.message); continue }
  if (d.lesson !== n) err(f, 'lesson number mismatch')
  if (!d.title) err(f, 'no title')
  const ids = new Set()
  const dup = id => { if (ids.has(id)) err(f, 'duplicate id ' + id); ids.add(id) }
  if (!Array.isArray(d.vocab) || d.vocab.length < 15) err(f, 'vocab too short')
  for (const v of d.vocab ?? []) {
    dup(v.id)
    if (!v.id?.startsWith(`L${String(n).padStart(2, '0')}-V`)) err(f, 'bad vocab id ' + v.id)
    if (!v.kana || !KANA.test(v.kana)) err(f, `vocab ${v.id} kana not pure kana: ${v.kana}`)
    if (!v.en) err(f, `vocab ${v.id} no en`)
    if (!POS.includes(v.pos)) err(f, `vocab ${v.id} bad pos ${v.pos}`)
  }
  if (!Array.isArray(d.grammar) || d.grammar.length < 2) err(f, 'grammar too short')
  for (const g of d.grammar ?? []) {
    dup(g.id)
    for (const k of ['pattern', 'meaning', 'explanation']) if (!g[k]) err(f, `${g.id} missing ${k}`)
    if (!Array.isArray(g.examples) || g.examples.length < 2) err(f, `${g.id} needs examples`)
    for (const e of g.examples ?? []) {
      if (!e.jp || !e.en || !e.kana) err(f, `${g.id} example incomplete`)
      else if (!KANA.test(e.kana)) err(f, `${g.id} example kana has non-kana: ${e.kana}`)
    }
    if (!Array.isArray(g.drills) || g.drills.length < 4) err(f, `${g.id} needs >=4 drills`)
    for (const [i, dr] of (g.drills ?? []).entries()) {
      const where = `${g.id} drill ${i}`
      if (!dr.prompt || !dr.en) err(f, `${where} missing prompt/en`)
      if (dr.type === 'choice') {
        if (!Array.isArray(dr.choices) || dr.choices.length < 2) err(f, `${where} needs choices`)
        else if (!(Number.isInteger(dr.answer) && dr.answer >= 0 && dr.answer < dr.choices.length)) err(f, `${where} bad answer index`)
        else if (new Set(dr.choices).size !== dr.choices.length) err(f, `${where} duplicate choices`)
      } else if (dr.type === 'input') {
        for (const a of [dr.answer, ...(dr.accepted ?? [])]) if (!a || !KANA.test(a)) err(f, `${where} answer not pure kana: ${a}`)
      } else err(f, `${where} bad type ${dr.type}`)
    }
  }
  if (!Array.isArray(d.kanji)) err(f, 'kanji must be array')
  for (const k of d.kanji ?? []) {
    if (!k.char || [...k.char].length !== 1) err(f, `kanji bad char ${k.char}`)
    if (!k.meaning || !Array.isArray(k.on) || !Array.isArray(k.kun) || !Array.isArray(k.words)) err(f, `kanji ${k.char} incomplete`)
    for (const w of k.words ?? []) if (!w.word || !w.kana || !w.en || !KANA.test(w.kana)) err(f, `kanji ${k.char} word bad: ${JSON.stringify(w)}`)
  }
  if (errors === before) console.log(`${f}: OK (${d.vocab.length} vocab, ${d.grammar.length} grammar, ${d.kanji.length} kanji)`)
}
console.log(errors ? `\n${errors} error(s)` : '\nAll valid')
process.exit(errors ? 1 : 0)
