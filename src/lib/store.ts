// Persistent app state in localStorage, exposed through a tiny external store.
import { useSyncExternalStore } from 'react'
import type { CardState } from './srs'

export interface DayLog {
  reviews: number
  correct: number
  drills: number
  drillsCorrect: number
  kana: number
}

export interface AppState {
  version: 1
  cards: Record<string, CardState>
  activeLessons: number[]
  lessonsDone: number[]
  newPerDay: number
  includeProduction: boolean // also quiz English → Japanese
  newToday: { date: string; count: number }
  log: Record<string, DayLog>
  grammar: Record<string, { seen: number; correct: number }>
  kana: Record<string, { seen: number; wrong: number }>
}

const KEY = 'minna-app-state-v1'

export function today(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function defaults(): AppState {
  return {
    version: 1,
    cards: {},
    activeLessons: [1],
    lessonsDone: [],
    newPerDay: 15,
    includeProduction: true,
    newToday: { date: today(), count: 0 },
    log: {},
    grammar: {},
    kana: {},
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...defaults(), ...JSON.parse(raw) }
  } catch {
    /* fall through */
  }
  return defaults()
}

let state: AppState = load()
const listeners = new Set<() => void>()

function emit() {
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach(l => l())
}

export function getState(): AppState {
  return state
}

export function update(fn: (s: AppState) => AppState | void) {
  const draft = structuredClone(state)
  const result = fn(draft)
  state = result ?? draft
  emit()
}

export function useStore(): AppState {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

export function logToday(s: AppState, patch: Partial<DayLog>) {
  const d = today()
  const cur = s.log[d] ?? { reviews: 0, correct: 0, drills: 0, drillsCorrect: 0, kana: 0 }
  for (const [k, v] of Object.entries(patch)) cur[k as keyof DayLog] += v as number
  s.log[d] = cur
}

export function newCountToday(s: AppState): number {
  return s.newToday.date === today() ? s.newToday.count : 0
}

export function streak(s: AppState): number {
  let n = 0
  const d = new Date()
  // today counts if studied; otherwise start from yesterday
  if (!s.log[today(d)]) d.setDate(d.getDate() - 1)
  while (s.log[today(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export function exportBackup(): string {
  return JSON.stringify(state)
}

export function importBackup(json: string) {
  const parsed = JSON.parse(json)
  if (parsed?.version !== 1 || typeof parsed.cards !== 'object') throw new Error('Not a valid backup file')
  state = { ...defaults(), ...parsed }
  emit()
}

export function resetAll() {
  state = defaults()
  emit()
}
