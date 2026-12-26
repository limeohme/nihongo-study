// Japanese text-to-speech via the browser's built-in voices (works offline on most phones).
let voice: SpeechSynthesisVoice | null | undefined

function pickVoice(): SpeechSynthesisVoice | null {
  if (voice !== undefined && voice !== null) return voice
  const voices = window.speechSynthesis?.getVoices() ?? []
  voice = voices.find(v => v.lang === 'ja-JP') ?? voices.find(v => v.lang.startsWith('ja')) ?? null
  return voice
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speak(text: string, rate = 0.9) {
  if (!canSpeak()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text.replace(/～|〜/g, ''))
  u.lang = 'ja-JP'
  u.rate = rate
  const v = pickVoice()
  if (v) u.voice = v
  window.speechSynthesis.speak(u)
}

if (canSpeak()) window.speechSynthesis.onvoiceschanged = () => (voice = undefined)
