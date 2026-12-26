import { useRef, useState } from 'react'
import { KANJI_BY_CHAR, VOCAB_BY_ID, type CardRef } from '../data'
import { answerMatches, romajiToKana, isLatin } from '../lib/kana'
import { newCard, previewInterval, schedule, type Grade } from '../lib/srs'
import { buildSession } from '../lib/queue'
import { getState, logToday, today, update } from '../lib/store'
import { speak } from '../lib/speech'
import { POS_LABEL } from './labels'

const GRADES: { g: Grade; label: string; cls: string }[] = [
  { g: 0, label: 'Again', cls: 'again' },
  { g: 1, label: 'Hard', cls: 'hard' },
  { g: 2, label: 'Good', cls: 'good' },
  { g: 3, label: 'Easy', cls: 'easy' },
]

export function Review({ onDone }: { onDone: () => void }) {
  const [queue, setQueue] = useState<CardRef[]>(() => buildSession(getState()))
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')
  const [stats, setStats] = useState({ done: 0, correct: 0 })
  const total = useRef(queue.length)
  const card = queue[pos]

  const cardState = card ? getState().cards[card.id] ?? null : null
  const isNew = card != null && cardState == null

  if (!card) {
    return (
      <div className="screen center">
        <div className="big-emoji">🎉</div>
        <h2>{stats.done ? 'Session complete!' : 'Nothing due right now'}</h2>
        {stats.done > 0 && (
          <p className="muted">
            {stats.done} reviews · {Math.round((stats.correct / stats.done) * 100)}% remembered
          </p>
        )}
        {!stats.done && <p className="muted">Add a lesson to your studies or come back later.</p>}
        <button className="btn primary" onClick={onDone}>Back home</button>
      </div>
    )
  }

  const grade = (g: Grade) => {
    const now = Date.now()
    update(s => {
      const prev = s.cards[card.id]
      if (!prev) {
        if (s.newToday.date !== today()) s.newToday = { date: today(), count: 0 }
        s.newToday.count++
      }
      s.cards[card.id] = schedule(prev ?? newCard(now), g, now)
      logToday(s, { reviews: 1, correct: g > 0 ? 1 : 0 })
    })
    setStats(st => ({ done: st.done + 1, correct: st.correct + (g > 0 ? 1 : 0) }))
    if (g === 0) {
      // see it again a few cards later in this session
      setQueue(q => {
        const next = [...q]
        next.splice(Math.min(pos + 4, next.length), 0, card)
        return next
      })
      total.current++
    }
    setPos(p => p + 1)
    setRevealed(false)
    setTyped('')
  }

  const state = cardState ?? newCard()
  const remaining = queue.length - pos

  return (
    <div className="screen review">
      <div className="review-top">
        <button className="link" onClick={onDone}>✕</button>
        <div className="progress-bar"><div style={{ width: `${(pos / total.current) * 100}%` }} /></div>
        <span className="muted small">{remaining}</span>
      </div>

      <div className="card-face">
        {isNew && <span className="badge new">New</span>}
        <span className="badge lesson">L{card.lesson}</span>
        {card.kind === 'kanji' ? (
          <KanjiCard id={card.id} revealed={revealed} />
        ) : (
          <VocabCard card={card} revealed={revealed} typed={typed} setTyped={setTyped} onSubmit={() => setRevealed(true)} />
        )}
      </div>

      <div className="review-actions">
        {!revealed ? (
          <button className="btn primary wide" onClick={() => setRevealed(true)}>Show answer</button>
        ) : (
          <div className="grades">
            {GRADES.map(({ g, label, cls }) => (
              <button key={g} className={`btn grade ${cls}`} onClick={() => grade(g)}>
                <span>{label}</span>
                <small>{previewInterval(state, g)}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function VocabCard({ card, revealed, typed, setTyped, onSubmit }: {
  card: CardRef
  revealed: boolean
  typed: string
  setTyped: (s: string) => void
  onSubmit: () => void
}) {
  const v = VOCAB_BY_ID.get(card.id.split(':')[0])!
  const word = (
    <div className="jp-word" onClick={() => speak(v.kana)}>
      <div className="jp-main">{v.kanji ?? v.kana}</div>
      {v.kanji && <div className="jp-reading">{v.kana}</div>}
      <button className="speak" aria-label="Play audio">🔊</button>
    </div>
  )
  const meaning = (
    <div className="meaning">
      <div className="en">{v.en}</div>
      <div className="muted small">{POS_LABEL[v.pos]}{v.note ? ` · ${v.note}` : ''}</div>
    </div>
  )

  if (card.kind === 'recognition') {
    return (
      <>
        {word}
        {v.cue && <p className="muted">{v.cue}</p>}
        {revealed ? meaning : <p className="hint">What does it mean?</p>}
      </>
    )
  }

  // production: English → Japanese, optional typed answer
  const correct = typed.trim() ? answerMatches(typed, [v.kana, ...(v.kanji ? [v.kanji] : [])]) : null
  return (
    <>
      <div className="meaning prompt">
        <div className="en">{v.en}</div>
        <div className="muted small">{POS_LABEL[v.pos]} · say or type it in Japanese</div>
      </div>
      {!revealed ? (
        <form onSubmit={e => { e.preventDefault(); onSubmit() }} className="type-form">
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            placeholder="optional: type kana or romaji"
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
          />
          {typed && isLatin(typed) && <div className="kana-preview">{romajiToKana(typed)}</div>}
        </form>
      ) : (
        <>
          {correct !== null && (
            <div className={`check ${correct ? 'ok' : 'bad'}`}>
              {correct ? '✓ Correct' : `✗ You wrote ${romajiToKana(typed)}`}
            </div>
          )}
          {word}
        </>
      )}
    </>
  )
}

function KanjiCard({ id, revealed }: { id: string; revealed: boolean }) {
  const k = KANJI_BY_CHAR.get(id.slice(2))!
  return (
    <>
      <div className="kanji-big">{k.char}</div>
      {!revealed ? (
        <p className="hint">Meaning and readings?</p>
      ) : (
        <div className="meaning">
          <div className="en">{k.meaning}</div>
          <div className="readings">
            {k.on.length > 0 && <div><span className="tag">on</span> {k.on.join('、')}</div>}
            {k.kun.length > 0 && <div><span className="tag">kun</span> {k.kun.join('、')}</div>}
          </div>
          <ul className="kanji-words">
            {k.words.map(w => (
              <li key={w.word} onClick={() => speak(w.kana)}>
                <b>{w.word}</b> <span className="muted">{w.kana}</span> — {w.en}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
