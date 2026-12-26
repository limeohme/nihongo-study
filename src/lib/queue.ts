import { cardsForLesson, parseCardId, type CardRef } from '../data'
import { newCountToday, type AppState } from './store'

export function dueCards(s: AppState, now = Date.now()): CardRef[] {
  const out: CardRef[] = []
  for (const [id, c] of Object.entries(s.cards)) {
    if (c.due <= now) {
      const ref = parseCardId(id)
      if (ref) out.push(ref)
    }
  }
  // most overdue first
  return out.sort((a, b) => s.cards[a.id].due - s.cards[b.id].due)
}

/** Cards never seen yet from the lessons being studied, in book order. */
export function availableNew(s: AppState): CardRef[] {
  const out: CardRef[] = []
  for (const n of [...s.activeLessons].sort((a, b) => a - b)) {
    for (const ref of cardsForLesson(n, s.includeProduction)) {
      if (s.cards[ref.id]) continue
      // English→Japanese only after the Japanese→English card has been learned once
      if (ref.kind === 'production') {
        const r = s.cards[ref.id.replace(/:p$/, ':r')]
        if (!r || r.interval === 0) continue
      }
      out.push(ref)
    }
  }
  return out
}

export function newCards(s: AppState): CardRef[] {
  const left = Math.max(0, s.newPerDay - newCountToday(s))
  return availableNew(s).slice(0, left)
}

/** Build a session: due reviews with new cards spread among them. */
export function buildSession(s: AppState): CardRef[] {
  const due = dueCards(s)
  const fresh = newCards(s)
  if (!fresh.length) return due
  if (!due.length) return fresh
  const out: CardRef[] = []
  const step = Math.max(1, Math.floor(due.length / fresh.length))
  let f = 0
  due.forEach((c, i) => {
    out.push(c)
    if ((i + 1) % step === 0 && f < fresh.length) out.push(fresh[f++])
  })
  while (f < fresh.length) out.push(fresh[f++])
  return out
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
