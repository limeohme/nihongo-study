import { useState } from 'react'
import { KANA, toKatakana, type KanaChar } from '../lib/kana'
import { shuffle } from '../lib/queue'
import { getState, logToday, update, useStore } from '../lib/store'
import { speak } from '../lib/speech'
import { KANJI_BY_CHAR } from '../data'

type Script = 'hiragana' | 'katakana' | 'both'
type Group = KanaChar['group']
type Mode = 'choice' | 'type'

interface Q {
  shown: string
  key: string // hiragana key for stats
  answers: string[]
  options: string[]
}

function makeQuestions(script: Script, groups: Group[], count: number): Q[] {
  const pool = KANA.filter(k => groups.includes(k.group))
  const s = getState()
  const weighted = pool
    .map(k => {
      const st = s.kana[k.kana]
      const err = st?.seen ? st.wrong / st.seen : 0.5
      return { k, w: (0.5 + err * 2) * Math.random() }
    })
    .sort((a, b) => b.w - a.w)
    .slice(0, count)
    .map(x => x.k)
  return shuffle(weighted).map(k => {
    const kata = script === 'katakana' || (script === 'both' && Math.random() < 0.5)
    const distractors = shuffle(pool.filter(p => p.romaji !== k.romaji)).slice(0, 3).map(p => p.romaji)
    return {
      shown: kata ? toKatakana(k.kana) : k.kana,
      key: k.kana,
      answers: [k.romaji, ...(k.alt ?? [])],
      options: shuffle([k.romaji, ...distractors]),
    }
  })
}

export function Kana() {
  const [tab, setTab] = useState<'kana' | 'kanji'>('kana')
  return (
    <div className="screen">
      <h1>Reading practice</h1>
      <div className="tabs">
        <button className={tab === 'kana' ? 'on' : ''} onClick={() => setTab('kana')}>Kana</button>
        <button className={tab === 'kanji' ? 'on' : ''} onClick={() => setTab('kanji')}>Kanji readings</button>
      </div>
      {tab === 'kana' ? <KanaPractice /> : <KanjiReading />}
    </div>
  )
}

function KanaPractice() {
  const [script, setScript] = useState<Script>('katakana')
  const [groups, setGroups] = useState<Group[]>(['basic', 'dakuten', 'combo'])
  const [mode, setMode] = useState<Mode>('type')
  const [qs, setQs] = useState<Q[] | null>(null)

  if (qs) return <KanaQuiz qs={qs} mode={mode} onExit={() => setQs(null)} />

  const toggleGroup = (g: Group) => setGroups(gs => (gs.includes(g) ? gs.filter(x => x !== g) : [...gs, g]))
  return (
    <>
      <div className="section-label">Script</div>
      <div className="chips">
        {(['hiragana', 'katakana', 'both'] as Script[]).map(s => (
          <button key={s} className={`chip ${script === s ? 'on' : ''}`} onClick={() => setScript(s)}>{s}</button>
        ))}
      </div>
      <div className="section-label">Include</div>
      <div className="chips">
        {([['basic', 'Basic'], ['dakuten', 'が ぱ (dakuten)'], ['combo', 'きゃ (combos)']] as [Group, string][]).map(([g, label]) => (
          <button key={g} className={`chip ${groups.includes(g) ? 'on' : ''}`} onClick={() => toggleGroup(g)}>{label}</button>
        ))}
      </div>
      <div className="section-label">Answer by</div>
      <div className="chips">
        <button className={`chip ${mode === 'type' ? 'on' : ''}`} onClick={() => setMode('type')}>Typing romaji</button>
        <button className={`chip ${mode === 'choice' ? 'on' : ''}`} onClick={() => setMode('choice')}>Multiple choice</button>
      </div>
      <button className="btn primary wide" disabled={!groups.length} onClick={() => setQs(makeQuestions(script, groups, 20))}>
        Start (20 characters)
      </button>
      <p className="muted small">Characters you miss come back more often.</p>
    </>
  )
}

function KanaQuiz({ qs, mode, onExit }: { qs: Q[]; mode: Mode; onExit: () => void }) {
  const [i, setI] = useState(0)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<null | boolean>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const q = qs[i]

  if (!q) {
    return (
      <div className="center">
        <h2>{score} / {qs.length}</h2>
        <button className="btn primary" onClick={onExit}>Done</button>
      </div>
    )
  }

  const check = (given: string) => {
    if (result !== null) return
    const ok = q.answers.includes(given.trim().toLowerCase())
    setResult(ok)
    setPicked(given)
    if (ok) setScore(x => x + 1)
    speak(q.key)
    update(s => {
      const st = s.kana[q.key] ?? { seen: 0, wrong: 0 }
      st.seen++
      if (!ok) st.wrong++
      s.kana[q.key] = st
      logToday(s, { kana: 1 })
    })
    if (ok) setTimeout(next, 600)
  }

  function next() {
    setI(x => x + 1)
    setTyped('')
    setResult(null)
    setPicked(null)
  }

  return (
    <div className="kana-quiz">
      <div className="review-top">
        <button className="link" onClick={onExit}>✕</button>
        <div className="progress-bar"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
        <span className="muted small">{i + 1}/{qs.length}</span>
      </div>
      <div className={`kana-big ${result === true ? 'ok' : result === false ? 'bad' : ''}`}>{q.shown}</div>
      {mode === 'choice' ? (
        <div className="choices grid2">
          {q.options.map(o => {
            let cls = 'choice'
            if (result !== null) {
              if (q.answers.includes(o)) cls += ' right'
              else if (o === picked) cls += ' wrong'
            }
            return <button key={o} className={cls} onClick={() => check(o)} disabled={result !== null}>{o}</button>
          })}
        </div>
      ) : (
        <form className="type-form" onSubmit={e => { e.preventDefault(); if (result === null) check(typed); else next() }}>
          <input value={typed} onChange={e => setTyped(e.target.value)} disabled={result !== null}
            placeholder="romaji" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus />
        </form>
      )}
      {result === false && (
        <div className="feedback bad">
          <div className="feedback-title">✗ {q.shown} = {q.answers[0]}</div>
          <button className="btn primary wide" onClick={next}>Next</button>
        </div>
      )}
    </div>
  )
}

function KanjiReading() {
  const s = useStore()
  const all = [...KANJI_BY_CHAR.values()]
  const unlocked = all.filter(k => s.activeLessons.includes(k.lesson) || s.lessonsDone.includes(k.lesson))
  const [qs, setQs] = useState<typeof all[number]['words'] | null>(null)
  const [i, setI] = useState(0)
  const [show, setShow] = useState(false)

  if (!unlocked.length) return <p className="muted">Add lessons in the Lessons tab to unlock their kanji.</p>

  if (!qs) {
    return (
      <>
        <p className="muted">Read words built from the kanji of your lessons ({unlocked.length} kanji unlocked).</p>
        <div className="kanji-grid">
          {unlocked.map(k => <span key={k.char} title={k.meaning}>{k.char}</span>)}
        </div>
        <button className="btn primary wide" onClick={() => { setQs(shuffle(unlocked.flatMap(k => k.words)).slice(0, 20)); setI(0); setShow(false) }}>
          Start word reading
        </button>
      </>
    )
  }

  const w = qs[i]
  if (!w) return (
    <div className="center">
      <h2>Done!</h2>
      <button className="btn primary" onClick={() => setQs(null)}>Back</button>
    </div>
  )
  return (
    <div className="kana-quiz">
      <div className="review-top">
        <button className="link" onClick={() => setQs(null)}>✕</button>
        <div className="progress-bar"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
        <span className="muted small">{i + 1}/{qs.length}</span>
      </div>
      <div className="kana-big">{w.word}</div>
      {show ? (
        <>
          <div className="meaning"><div className="jp-reading big">{w.kana}</div><div className="en">{w.en}</div></div>
          <button className="btn primary wide" onClick={() => { setI(x => x + 1); setShow(false) }}>Next</button>
        </>
      ) : (
        <button className="btn primary wide" onClick={() => { setShow(true); speak(w.kana) }}>Show reading</button>
      )}
    </div>
  )
}
