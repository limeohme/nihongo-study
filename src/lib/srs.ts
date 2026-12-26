// SM-2-style spaced repetition scheduler.

export type Grade = 0 | 1 | 2 | 3 // again, hard, good, easy

export interface CardState {
  due: number // epoch ms
  interval: number // days (0 = learning)
  ease: number
  reps: number
  lapses: number
  last?: number
}

const MIN = 60_000
const DAY = 86_400_000

export function newCard(now = Date.now()): CardState {
  return { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 }
}

export function schedule(card: CardState, grade: Grade, now = Date.now()): CardState {
  let { interval, ease, reps, lapses } = card
  if (grade === 0) {
    if (interval > 0) lapses++
    ease = Math.max(1.3, ease - 0.2)
    return { due: now + MIN, interval: 0, ease, reps: 0, lapses, last: now }
  }
  if (interval === 0) {
    // learning → graduate
    interval = grade === 1 ? 0.5 : grade === 2 ? 1 : 4
  } else if (grade === 1) {
    interval = Math.max(1, interval * 1.2)
    ease = Math.max(1.3, ease - 0.15)
  } else if (grade === 2) {
    interval = interval * ease
  } else {
    interval = interval * ease * 1.3
    ease += 0.15
  }
  interval = Math.min(interval, 365)
  reps++
  // light fuzz so cards added together don't stay clumped
  const fuzz = interval >= 3 ? 1 + (Math.random() - 0.5) * 0.1 : 1
  return { due: now + interval * fuzz * DAY, interval, ease, reps, lapses, last: now }
}

export function previewInterval(card: CardState, grade: Grade): string {
  const next = schedule(card, grade, 0)
  const ms = next.due
  if (ms < 60 * MIN) return `${Math.round(ms / MIN)}m`
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))}h`
  const d = ms / DAY
  if (d < 30) return `${Math.round(d)}d`
  if (d < 365) return `${Math.round(d / 30)}mo`
  return `${(d / 365).toFixed(1)}y`
}

/** A card counts as "mature" once its interval reaches 21 days. */
export function isMature(c: CardState): boolean {
  return c.interval >= 21
}
