import { useState } from 'react'
import { LESSONS } from '../data'
import type { Drill, GrammarPoint } from '../types'
import { answerMatches, isLatin, romajiToKana } from '../lib/kana'
import { shuffle } from '../lib/queue'
import { getState, logToday, update, useStore } from '../lib/store'
import { speak } from '../lib/speech'

interface Item {
  g: GrammarPoint
  lesson: number
  drill: Drill
  choiceOrder?: number[] // shuffled indexes for choice drills
}

function buildDrills(lessons: number[], count: number, only?: string): Item[] {
  const s = getState()
  const items: (Item & { weight: number })[] = []
  for (const l of LESSONS) {
    if (!lessons.includes(l.lesson)) continue
    for (const g of l.grammar) {
      if (only && g.id !== only) continue
      const st = s.grammar[g.id]
      const acc = st && st.seen ? st.correct / st.seen : 0
      // weak or unseen grammar points get drawn more often
      const weight = 1 + (1 - acc) * 2 + (st ? 0 : 1)
      for (const drill of g.drills) {
        items.push({
          g, lesson: l.lesson, drill, weight: weight * Math.random(),
          choiceOrder: drill.type === 'choice' ? shuffle(drill.choices.map((_, i) => i)) : undefined,
        })
      }
    }
  }
  const picked = items.sort((a, b) => b.weight - a.weight).slice(0, only ? items.length : count)
  return shuffle(picked)
}

export function Grammar() {
  const s = useStore()
  const [session, setSession] = useState<Item[] | null>(null)
  const defaultLessons = [...new Set([...s.activeLessons, ...s.lessonsDone])].sort((a, b) => a - b)
  const [lessons, setLessons] = useState<number[]>(defaultLessons.length ? defaultLessons : [1])
  const [count, setCount] = useState(15)

  if (session) return <DrillRunner items={session} onExit={() => setSession(null)} />

  const toggle = (n: number) => setLessons(ls => (ls.includes(n) ? ls.filter(x => x !== n) : [...ls, n].sort((a, b) => a - b)))
  const points = LESSONS.filter(l => lessons.includes(l.lesson)).flatMap(l => l.grammar.map(g => ({ g, lesson: l.lesson })))

  return (
    <div className="screen">
      <h1>Grammar drills</h1>
      <p className="muted">Pick lessons to practise. Weak and new grammar points come up more often.</p>

      <div className="section-label">Lessons</div>
      <div className="chips">
        {LESSONS.map(l => (
          <button key={l.lesson} className={`chip ${lessons.includes(l.lesson) ? 'on' : ''}`} onClick={() => toggle(l.lesson)}>
            {l.lesson}
          </button>
        ))}
      </div>
      <div className="row gap">
        <button className="link small" onClick={() => setLessons(LESSONS.map(l => l.lesson))}>All</button>
        <button className="link small" onClick={() => setLessons([])}>None</button>
      </div>

      <div className="section-label">Questions</div>
      <div className="chips">
        {[10, 15, 25, 40].map(n => (
          <button key={n} className={`chip ${count === n ? 'on' : ''}`} onClick={() => setCount(n)}>{n}</button>
        ))}
      </div>

      <button className="btn primary wide" disabled={!points.length} onClick={() => setSession(buildDrills(lessons, count))}>
        Start mixed drill
      </button>

      <div className="section-label">Or drill one grammar point</div>
      <ul className="list">
        {points.map(({ g, lesson }) => {
          const st = s.grammar[g.id]
          const pct = st?.seen ? Math.round((st.correct / st.seen) * 100) : null
          return (
            <li key={g.id} className="list-item" onClick={() => setSession(buildDrills([lesson], 0, g.id))}>
              <div>
                <div className="jp">{g.pattern}</div>
                <div className="muted small">L{lesson} · {g.meaning}</div>
              </div>
              <span className={`score ${pct === null ? '' : pct >= 80 ? 'ok' : pct >= 50 ? 'mid' : 'bad'}`}>
                {pct === null ? '–' : `${pct}%`}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function DrillRunner({ items, onExit }: { items: Item[]; onExit: () => void }) {
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState<string | number | null>(null)
  const [typed, setTyped] = useState('')
  const [showRule, setShowRule] = useState(false)
  const [score, setScore] = useState(0)
  const item = items[i]

  if (!item) {
    return (
      <div className="screen center">
        <div className="big-emoji">{score / items.length >= 0.8 ? '🌸' : '💪'}</div>
        <h2>{score} / {items.length} correct</h2>
        <button className="btn primary" onClick={onExit}>Done</button>
      </div>
    )
  }

  const { drill, g } = item
  const answered = answer !== null
  const isCorrect =
    drill.type === 'choice'
      ? answer === drill.answer
      : typeof answer === 'string' && answerMatches(answer, [drill.answer, ...(drill.accepted ?? [])])

  const submit = (a: string | number) => {
    if (answered) return
    setAnswer(a)
    const ok = drill.type === 'choice' ? a === drill.answer : answerMatches(String(a), [drill.answer, ...(drill.accepted ?? [])])
    if (ok) setScore(x => x + 1)
    update(s => {
      const st = s.grammar[g.id] ?? { seen: 0, correct: 0 }
      st.seen++
      if (ok) st.correct++
      s.grammar[g.id] = st
      logToday(s, { drills: 1, drillsCorrect: ok ? 1 : 0 })
    })
  }

  const next = () => {
    setI(x => x + 1)
    setAnswer(null)
    setTyped('')
    setShowRule(false)
  }

  const correctText = drill.type === 'choice' ? drill.choices[drill.answer] : drill.answer
  const filled = drill.prompt.replace(/＿＿+|__+/, correctText)

  return (
    <div className="screen drill">
      <div className="review-top">
        <button className="link" onClick={onExit}>✕</button>
        <div className="progress-bar"><div style={{ width: `${(i / items.length) * 100}%` }} /></div>
        <span className="muted small">{i + 1}/{items.length}</span>
      </div>

      <div className="drill-pattern muted small">L{item.lesson} · {g.pattern}</div>
      <div className="drill-prompt jp">{drill.prompt}</div>
      {answered && <div className="muted">{drill.en}</div>}

      {drill.type === 'choice' ? (
        <div className="choices">
          {item.choiceOrder!.map(idx => {
            const c = drill.choices[idx]
            let cls = 'choice'
            if (answered) {
              if (idx === drill.answer) cls += ' right'
              else if (idx === answer) cls += ' wrong'
            }
            return (
              <button key={idx} className={cls} onClick={() => submit(idx)} disabled={answered}>{c}</button>
            )
          })}
        </div>
      ) : (
        <form className="type-form" onSubmit={e => { e.preventDefault(); if (!answered && typed.trim()) submit(typed); else if (answered) next() }}>
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            disabled={answered}
            placeholder="type in kana or romaji"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus
          />
          {typed && isLatin(typed) && !answered && <div className="kana-preview">{romajiToKana(typed)}</div>}
          {!answered && <button className="btn primary wide" type="submit" disabled={!typed.trim()}>Check</button>}
        </form>
      )}

      {answered && (
        <div className={`feedback ${isCorrect ? 'ok' : 'bad'}`}>
          <div className="feedback-title">{isCorrect ? '✓ Correct' : `✗ Answer: ${correctText}`}</div>
          <div className="jp" onClick={() => speak(filled)}>{filled} 🔊</div>
          {drill.explain && <p className="small">{drill.explain}</p>}
          <button className="link small" onClick={() => setShowRule(x => !x)}>
            {showRule ? 'Hide' : 'Show'} grammar explanation
          </button>
          {showRule && <GrammarCard g={g} />}
        </div>
      )}

      {answered && <button className="btn primary wide" onClick={next}>Next</button>}
    </div>
  )
}

export function GrammarCard({ g }: { g: GrammarPoint }) {
  return (
    <div className="grammar-card">
      <div className="jp pattern">{g.pattern}</div>
      <div className="small"><b>{g.meaning}</b></div>
      <p className="small">{g.explanation}</p>
      <ul className="examples">
        {g.examples.map((e, i) => (
          <li key={i} onClick={() => speak(e.kana)}>
            <div className="jp">{e.jp} <span className="speak-inline">🔊</span></div>
            <div className="muted small">{e.kana}</div>
            <div className="small">{e.en}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
