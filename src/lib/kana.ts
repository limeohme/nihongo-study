// Kana tables, romaji→kana conversion and answer normalisation.

export interface KanaChar {
  kana: string // hiragana
  romaji: string // Hepburn
  alt?: string[] // accepted alternative romaji
  group: 'basic' | 'dakuten' | 'combo'
}

const BASIC: [string, string, string[]?][] = [
  ['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o'],
  ['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko'],
  ['さ', 'sa'], ['し', 'shi', ['si']], ['す', 'su'], ['せ', 'se'], ['そ', 'so'],
  ['た', 'ta'], ['ち', 'chi', ['ti']], ['つ', 'tsu', ['tu']], ['て', 'te'], ['と', 'to'],
  ['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no'],
  ['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu', ['hu']], ['へ', 'he'], ['ほ', 'ho'],
  ['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo'],
  ['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo'],
  ['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro'],
  ['わ', 'wa'], ['を', 'wo', ['o']], ['ん', 'n', ['nn']],
]

const DAKUTEN: [string, string, string[]?][] = [
  ['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go'],
  ['ざ', 'za'], ['じ', 'ji', ['zi']], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo'],
  ['だ', 'da'], ['ぢ', 'ji', ['di']], ['づ', 'zu', ['du']], ['で', 'de'], ['ど', 'do'],
  ['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo'],
  ['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po'],
]

const COMBO: [string, string, string[]?][] = [
  ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'],
  ['しゃ', 'sha', ['sya']], ['しゅ', 'shu', ['syu']], ['しょ', 'sho', ['syo']],
  ['ちゃ', 'cha', ['tya']], ['ちゅ', 'chu', ['tyu']], ['ちょ', 'cho', ['tyo']],
  ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'],
  ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'],
  ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'],
  ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'],
  ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'],
  ['じゃ', 'ja', ['zya', 'jya']], ['じゅ', 'ju', ['zyu', 'jyu']], ['じょ', 'jo', ['zyo', 'jyo']],
  ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
  ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo'],
]

export const KANA: KanaChar[] = [
  ...BASIC.map(([kana, romaji, alt]) => ({ kana, romaji, alt, group: 'basic' as const })),
  ...DAKUTEN.map(([kana, romaji, alt]) => ({ kana, romaji, alt, group: 'dakuten' as const })),
  ...COMBO.map(([kana, romaji, alt]) => ({ kana, romaji, alt, group: 'combo' as const })),
]

export function toKatakana(s: string): string {
  return s.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))
}

export function toHiragana(s: string): string {
  return s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
}

// romaji → hiragana map (longest match first)
const R2K: Record<string, string> = {}
for (const [kana, romaji, alt] of [...BASIC, ...DAKUTEN, ...COMBO]) {
  for (const r of [romaji, ...(alt ?? [])]) if (!(r in R2K)) R2K[r] = kana
}
Object.assign(R2K, {
  o: 'お', n: 'ん', nn: 'ん', "n'": 'ん', ji: 'じ', zu: 'ず', wo: 'を',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti: 'ち', tu: 'つ', di: 'ぢ', du: 'づ',
  la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ', xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ',
  ltu: 'っ', xtu: 'っ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ',
  she: 'しぇ', che: 'ちぇ', je: 'じぇ', '-': 'ー',
})
const MAXLEN = Math.max(...Object.keys(R2K).map(k => k.length))

/** Convert romaji (and any mix of romaji/kana) to hiragana. Unknown chars pass through. */
export function romajiToKana(input: string): string {
  const s = input.toLowerCase()
  let out = ''
  let i = 0
  while (i < s.length) {
    const c = s[i]
    // double consonant → っ
    if (i + 1 < s.length && c === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(c)) {
      out += 'っ'
      i++
      continue
    }
    // "tch" → っch
    if (c === 't' && s.slice(i, i + 3) === 'tch') {
      out += 'っ'
      i++
      continue
    }
    // n before a consonant (not y, not vowel) or at end → ん
    if (c === 'n') {
      const next = s[i + 1]
      if (next === 'n') {
        // "konnichiwa": nn + vowel → ん + n-syllable; "nn" otherwise → ん
        const after = s[i + 2]
        out += 'ん'
        i += after !== undefined && /[aiueoy]/.test(after) ? 1 : 2
        continue
      }
      if (next === "'") {
        out += 'ん'
        i += 2
        continue
      }
      if (next === undefined || !/[aiueoy]/.test(next)) {
        out += 'ん'
        i++
        continue
      }
    }
    let matched = false
    for (let len = Math.min(MAXLEN, s.length - i); len > 0; len--) {
      const chunk = s.slice(i, i + len)
      if (chunk in R2K) {
        out += R2K[chunk]
        i += len
        matched = true
        break
      }
    }
    if (!matched) {
      out += input[i]
      i++
    }
  }
  return out
}

/** Normalise an answer for comparison: romaji→kana, katakana→hiragana, strip spaces & punctuation. */
export function normalizeAnswer(s: string): string {
  return toHiragana(romajiToKana(s.trim()))
    .replace(/[\s　、。,.!?！？「」『』（）()～〜]/g, '')
}

// When typed in romaji, particles は/へ/を are naturally written wa/e/o,
// so compare with those collapsed to their pronunciation.
const loosen = (s: string) => s.replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず')

export function answerMatches(given: string, answers: string[]): boolean {
  const g = normalizeAnswer(given)
  if (!g) return false
  if (answers.some(a => normalizeAnswer(a) === g)) return true
  if (isLatin(given)) return answers.some(a => loosen(normalizeAnswer(a)) === loosen(g))
  return false
}

export function isLatin(s: string): boolean {
  return /[a-z]/i.test(s)
}
