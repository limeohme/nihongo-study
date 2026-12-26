import type { Lesson, Vocab, Kanji } from '../types'

const modules = import.meta.glob<Lesson>('./lessons/lesson*.json', { eager: true, import: 'default' })

export const LESSONS: Lesson[] = Object.values(modules).sort((a, b) => a.lesson - b.lesson)

export function getLesson(n: number): Lesson | undefined {
  return LESSONS.find(l => l.lesson === n)
}

export const VOCAB_BY_ID = new Map<string, Vocab & { lesson: number }>()
for (const l of LESSONS) for (const v of l.vocab) VOCAB_BY_ID.set(v.id, { ...v, lesson: l.lesson })

// Words repeated in later lessons get a flashcard only in the first lesson they appear in.
const FIRST_VOCAB = new Map<string, string>() // "kanji|kana" → vocab id
for (const l of LESSONS) for (const v of l.vocab) {
  const key = `${v.kanji ?? ''}|${v.kana}`
  if (!FIRST_VOCAB.has(key)) FIRST_VOCAB.set(key, v.id)
}
// A repeated word with a `cue` has a new meaning, so it keeps its own card.
const isFirstVocab = (v: Vocab) => !!v.cue || FIRST_VOCAB.get(`${v.kanji ?? ''}|${v.kana}`) === v.id

// Kanji deduplicated: first lesson a character appears in wins.
export const KANJI_BY_CHAR = new Map<string, Kanji & { lesson: number }>()
for (const l of LESSONS) for (const k of l.kanji) if (!KANJI_BY_CHAR.has(k.char)) KANJI_BY_CHAR.set(k.char, { ...k, lesson: l.lesson })

export type CardKind = 'recognition' | 'production' | 'kanji'

export interface CardRef {
  id: string
  kind: CardKind
  lesson: number
}

/** All card ids for a lesson, in introduction order. */
export function cardsForLesson(n: number, includeProduction: boolean): CardRef[] {
  const l = getLesson(n)
  if (!l) return []
  const out: CardRef[] = []
  for (const v of l.vocab) {
    if (!isFirstVocab(v)) continue
    out.push({ id: `${v.id}:r`, kind: 'recognition', lesson: n })
    if (includeProduction) out.push({ id: `${v.id}:p`, kind: 'production', lesson: n })
  }
  for (const k of l.kanji) {
    if (KANJI_BY_CHAR.get(k.char)?.lesson === n) out.push({ id: `K:${k.char}`, kind: 'kanji', lesson: n })
  }
  return out
}

export function parseCardId(id: string): CardRef | null {
  if (id.startsWith('K:')) {
    const k = KANJI_BY_CHAR.get(id.slice(2))
    return k ? { id, kind: 'kanji', lesson: k.lesson } : null
  }
  const [vid, dir] = id.split(':')
  const v = VOCAB_BY_ID.get(vid)
  if (!v) return null
  return { id, kind: dir === 'p' ? 'production' : 'recognition', lesson: v.lesson }
}
