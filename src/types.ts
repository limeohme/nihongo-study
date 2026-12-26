// Content schema for lesson data files (src/data/lessons/lessonNN.json).
// All explanations, example sentences and drills are original writing that
// follows the textbook's lesson order; no text is copied from the book.

export type PartOfSpeech =
  | 'noun'
  | 'pronoun'
  | 'verb1' // godan / Group I
  | 'verb2' // ichidan / Group II
  | 'verb3' // irregular / Group III (する, 来る, ～します)
  | 'i-adj'
  | 'na-adj'
  | 'adverb'
  | 'counter'
  | 'particle'
  | 'conjunction'
  | 'expression'
  | 'other'

export interface Vocab {
  id: string // "L01-V001"
  kana: string // reading in hiragana/katakana, e.g. "がくせい"
  kanji?: string // written form if commonly written with kanji, e.g. "学生"
  en: string // English meaning, short
  pos: PartOfSpeech
  cue?: string // context shown on the card front; marks a new meaning of a repeated word, which then gets its own flashcard
  note?: string // optional usage note, e.g. "polite form of …"
}

export interface Example {
  jp: string // Japanese sentence (kanji allowed)
  kana: string // full reading in kana
  en: string
}

export interface ChoiceDrill {
  type: 'choice'
  prompt: string // Japanese with ＿＿ marking the gap, e.g. "わたしは がくせい＿＿。"
  en: string // English meaning of the completed sentence
  choices: string[] // 3–4 options
  answer: number // index into choices
  explain?: string
}

export interface InputDrill {
  type: 'input'
  prompt: string // Japanese with ＿＿, or an instruction like "Make the て-form: かきます"
  en: string
  answer: string // in kana only (app converts typed romaji to kana)
  accepted?: string[] // other acceptable kana answers
  explain?: string
}

export type Drill = ChoiceDrill | InputDrill

export interface GrammarPoint {
  id: string // "L01-G1"
  pattern: string // e.g. "N1 は N2 です"
  meaning: string // one-line summary
  explanation: string // 2–5 sentences, plain English
  examples: Example[] // 3
  drills: Drill[] // 6
}

export interface KanjiWord {
  word: string
  kana: string
  en: string
}

export interface Kanji {
  char: string
  meaning: string
  on: string[] // katakana
  kun: string[] // hiragana
  words: KanjiWord[] // 2–3, preferably vocab from this or earlier lessons
}

export interface Lesson {
  lesson: number
  title: string // short English theme, e.g. "Introductions"
  vocab: Vocab[]
  grammar: GrammarPoint[]
  kanji: Kanji[]
}
