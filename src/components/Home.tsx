import { LESSONS } from '../data'
import { availableNew, dueCards, newCards } from '../lib/queue'
import { isMature } from '../lib/srs'
import { newCountToday, streak, today, useStore } from '../lib/store'
import type { Tab } from '../App'

export function Home({ go }: { go: (t: Tab) => void }) {
  const s = useStore()
  const due = dueCards(s).length
  const fresh = newCards(s).length
  const backlog = availableNew(s).length
  const st = streak(s)
  const log = s.log[today()]
  const allCards = Object.values(s.cards)
  const mature = allCards.filter(isMature).length

  // last 14 days activity
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (13 - i))
    const l = s.log[today(d)]
    return l ? l.reviews + l.drills + l.kana : 0
  })
  const maxDay = Math.max(1, ...days)

  const studying = [...s.activeLessons].sort((a, b) => a - b)

  return (
    <div className="screen">
      <header className="home-head">
        <div>
          <h1>日本語 Study</h1>
          <p className="muted small">
            Studying {studying.length ? `lesson${studying.length > 1 ? 's' : ''} ${compactRange(studying)}` : 'no lessons yet'}
          </p>
        </div>
        <div className="streak" title="Day streak">🔥 {st}</div>
      </header>

      <div className="hero-card">
        <div className="hero-stats">
          <div><div className="num">{due}</div><div className="muted small">due</div></div>
          <div><div className="num">{fresh}</div><div className="muted small">new today</div></div>
        </div>
        <button className="btn primary wide" onClick={() => go('review')} disabled={!due && !fresh}>
          {due || fresh ? 'Start flashcards' : 'All caught up ✓'}
        </button>
        {!due && !fresh && backlog > 0 && (
          <p className="muted small">Daily new-card limit reached ({newCountToday(s)}/{s.newPerDay}). {backlog} more waiting tomorrow.</p>
        )}
        {!studying.length && (
          <button className="btn wide" onClick={() => go('lessons')}>Choose lessons to study</button>
        )}
      </div>

      <div className="grid2 tiles">
        <button className="tile" onClick={() => go('grammar')}>
          <span className="tile-icon">文</span>
          <b>Grammar drills</b>
          <span className="muted small">fill-ins & forms</span>
        </button>
        <button className="tile" onClick={() => go('kana')}>
          <span className="tile-icon">あ</span>
          <b>Kana & kanji</b>
          <span className="muted small">reading practice</span>
        </button>
      </div>

      <div className="section-label">Today</div>
      <div className="stat-row">
        <div><b>{log?.reviews ?? 0}</b><span className="muted small">cards</span></div>
        <div><b>{log?.drills ?? 0}</b><span className="muted small">drills</span></div>
        <div><b>{log?.kana ?? 0}</b><span className="muted small">kana</span></div>
        <div><b>{mature}</b><span className="muted small">mature</span></div>
      </div>

      <div className="section-label">Last 14 days</div>
      <div className="spark">
        {days.map((v, i) => (
          <div key={i} className="spark-bar" style={{ height: `${Math.max(4, (v / maxDay) * 100)}%`, opacity: v ? 1 : 0.25 }} title={`${v}`} />
        ))}
      </div>

      <p className="muted small center-text">
        {allCards.length} cards learned · {LESSONS.length} lessons available
      </p>
    </div>
  )
}

function compactRange(ns: number[]): string {
  const parts: string[] = []
  let start = ns[0]
  let prev = ns[0]
  for (const n of [...ns.slice(1), Infinity]) {
    if (n === prev + 1) {
      prev = n
      continue
    }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`)
    start = prev = n
  }
  return parts.join(', ')
}
