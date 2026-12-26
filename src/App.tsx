import { useEffect, useState } from 'react'
import { Home } from './components/Home'
import { Review } from './components/Review'
import { Grammar } from './components/Grammar'
import { Kana } from './components/Kana'
import { Lessons } from './components/Lessons'
import { Settings } from './components/Settings'

export type Tab = 'home' | 'review' | 'grammar' | 'kana' | 'lessons' | 'settings'

const NAV: { tab: Tab; icon: string; label: string }[] = [
  { tab: 'home', icon: '⌂', label: 'Home' },
  { tab: 'grammar', icon: '文', label: 'Grammar' },
  { tab: 'kana', icon: 'あ', label: 'Reading' },
  { tab: 'lessons', icon: '課', label: 'Lessons' },
  { tab: 'settings', icon: '⚙', label: 'Settings' },
]

function tabFromHash(): Tab {
  const h = location.hash.slice(1) as Tab
  return ['home', 'review', 'grammar', 'kana', 'lessons', 'settings'].includes(h) ? h : 'home'
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  // keep the phone's back button working between tabs
  useEffect(() => {
    const on = () => setTab(tabFromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (t: Tab) => {
    if (t !== tab) location.hash = t
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <main>
        {tab === 'home' && <Home go={go} />}
        {tab === 'review' && <Review onDone={() => go('home')} />}
        {tab === 'grammar' && <Grammar />}
        {tab === 'kana' && <Kana />}
        {tab === 'lessons' && <Lessons />}
        {tab === 'settings' && <Settings />}
      </main>
      {tab !== 'review' && (
        <nav className="bottom-nav">
          {NAV.map(n => (
            <button key={n.tab} className={tab === n.tab ? 'on' : ''} onClick={() => go(n.tab)}>
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
