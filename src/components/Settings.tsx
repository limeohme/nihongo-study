import { useRef, useState } from 'react'
import { exportBackup, importBackup, resetAll, today, update, useStore } from '../lib/store'
import { LESSONS } from '../data'

export function Settings() {
  const s = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `minna-backup-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      importBackup(await f.text())
      setMsg('Backup restored ✓')
    } catch (e) {
      setMsg(`Could not restore: ${(e as Error).message}`)
    }
  }

  const studyUpTo = (n: number) =>
    update(st => {
      st.activeLessons = Array.from({ length: n }, (_, i) => i + 1)
      st.lessonsDone = Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1)
    })

  return (
    <div className="screen">
      <h1>Settings</h1>

      <div className="section-label">New cards per day</div>
      <div className="chips">
        {[5, 10, 15, 20, 30, 50].map(n => (
          <button key={n} className={`chip ${s.newPerDay === n ? 'on' : ''}`} onClick={() => update(st => { st.newPerDay = n })}>{n}</button>
        ))}
      </div>

      <div className="section-label">Card directions</div>
      <label className="check-row">
        <input type="checkbox" checked={s.includeProduction} onChange={e => update(st => { st.includeProduction = e.target.checked })} />
        Also quiz English → Japanese (after you've learned a word)
      </label>

      <div className="section-label">Quick setup</div>
      <p className="muted small">Add every lesson from 1 up to the one you're on, and mark the earlier ones as done.</p>
      <div className="row gap">
        <select id="upto" defaultValue={Math.max(...s.activeLessons, 1)}>
          {LESSONS.map(l => <option key={l.lesson} value={l.lesson}>Up to lesson {l.lesson}</option>)}
        </select>
        <button className="btn" onClick={() => studyUpTo(Number((document.getElementById('upto') as HTMLSelectElement).value))}>Apply</button>
      </div>

      <div className="section-label">Backup</div>
      <p className="muted small">Progress is saved in this browser only. Export a backup to move it to another device.</p>
      <div className="row gap">
        <button className="btn" onClick={download}>Export</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>Import</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => onFile(e.target.files?.[0])} />
      </div>
      {msg && <p className="small">{msg}</p>}

      <div className="section-label">Danger zone</div>
      <button className="btn danger" onClick={() => { if (confirm('Delete all progress? This cannot be undone.')) resetAll() }}>
        Reset all progress
      </button>

      <p className="muted small" style={{ marginTop: 32 }}>
        Lesson order follows Minna no Nihongo Shokyu I and II. This is an unofficial study aid, not affiliated with the publisher. Explanations, examples and drills are original — use them alongside your own copy of the book.
      </p>
    </div>
  )
}
