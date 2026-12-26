import { useState } from 'react'
import { LESSONS, cardsForLesson, getLesson } from '../data'
import { update, useStore, type AppState } from '../lib/store'
import { isMature } from '../lib/srs'
import { speak } from '../lib/speech'
import { GrammarCard } from './Grammar'
import { POS_LABEL } from './labels'

export function lessonProgress(s: AppState, n: number) {
  const cards = cardsForLesson(n, s.includeProduction)
  let seen = 0
  let mature = 0
  for (const c of cards) {
    const st = s.cards[c.id]
    if (st) {
      seen++
      if (isMature(st)) mature++
    }
  }
  return { total: cards.length, seen, mature }
}

export function Lessons() {
  const s = useStore()
  const [open, setOpen] = useState<number | null>(null)
  if (open !== null) return <LessonDetail n={open} onBack={() => { setOpen(null); window.scrollTo(0, 0) }} />
  const openLesson = (n: number) => { setOpen(n); window.scrollTo(0, 0) }

  const toggleActive = (n: number) =>
    update(st => {
      st.activeLessons = st.activeLessons.includes(n) ? st.activeLessons.filter(x => x !== n) : [...st.activeLessons, n]
    })
  const toggleDone = (n: number) =>
    update(st => {
      st.lessonsDone = st.lessonsDone.includes(n) ? st.lessonsDone.filter(x => x !== n) : [...st.lessonsDone, n]
    })

  return (
    <div className="screen">
      <h1>Lessons</h1>
      <p className="muted small">
        <b>Study</b> adds a lesson's words and kanji to your flashcards. <b>Done</b> marks it as finished in the book.
      </p>
      {LESSONS.length === 0 && <p>No lesson data found.</p>}
      <ul className="list">
        {LESSONS.map(l => {
          const p = lessonProgress(s, l.lesson)
          const active = s.activeLessons.includes(l.lesson)
          const done = s.lessonsDone.includes(l.lesson)
          return (
            <li key={l.lesson} className="lesson-item">
              <div className="lesson-main" onClick={() => openLesson(l.lesson)}>
                <div className="lesson-num">{l.lesson}</div>
                <div className="grow">
                  <div><b>{l.title}</b></div>
                  <div className="muted small">{l.vocab.length} words · {l.grammar.length} grammar · {l.kanji.length} kanji</div>
                  <div className="mini-bar">
                    <div className="seen" style={{ width: `${(p.seen / Math.max(1, p.total)) * 100}%` }} />
                    <div className="mature" style={{ width: `${(p.mature / Math.max(1, p.total)) * 100}%` }} />
                  </div>
                </div>
              </div>
              <div className="lesson-toggles">
                <button className={`chip ${active ? 'on' : ''}`} onClick={() => toggleActive(l.lesson)}>{active ? '✓ Study' : '+ Study'}</button>
                <button className={`chip ${done ? 'on done' : ''}`} onClick={() => toggleDone(l.lesson)}>{done ? '✓ Done' : 'Done'}</button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function LessonDetail({ n, onBack }: { n: number; onBack: () => void }) {
  const l = getLesson(n)!
  const [tab, setTab] = useState<'vocab' | 'grammar' | 'kanji'>('grammar')
  return (
    <div className="screen">
      <button className="link" onClick={onBack}>‹ Lessons</button>
      <h1>Lesson {l.lesson} <span className="muted">· {l.title}</span></h1>
      <div className="tabs">
        <button className={tab === 'grammar' ? 'on' : ''} onClick={() => setTab('grammar')}>Grammar</button>
        <button className={tab === 'vocab' ? 'on' : ''} onClick={() => setTab('vocab')}>Vocab</button>
        <button className={tab === 'kanji' ? 'on' : ''} onClick={() => setTab('kanji')}>Kanji</button>
      </div>
      {tab === 'grammar' && l.grammar.map(g => <GrammarCard key={g.id} g={g} />)}
      {tab === 'vocab' && (
        <table className="vocab-table">
          <tbody>
            {l.vocab.map(v => (
              <tr key={v.id} onClick={() => speak(v.kana)}>
                <td className="jp">{v.kanji ?? v.kana}{v.kanji && <div className="muted small">{v.kana}</div>}</td>
                <td>{v.en}<div className="muted small">{POS_LABEL[v.pos]}{v.note ? ` · ${v.note}` : ''}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tab === 'kanji' && (
        <div className="kanji-list">
          {l.kanji.map(k => (
            <div key={k.char} className="kanji-row">
              <div className="kanji-mid">{k.char}</div>
              <div>
                <b>{k.meaning}</b>
                <div className="small">on: {k.on.join('、') || '–'} · kun: {k.kun.join('、') || '–'}</div>
                <div className="small muted">{k.words.map(w => `${w.word}（${w.kana}）${w.en}`).join(' · ')}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
