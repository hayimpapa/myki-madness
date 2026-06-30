import { useState } from 'react'
import MykiGame from './game/MykiGame.jsx'
import AboutBuild from './AboutBuild.jsx'

export default function App() {
  const [tab, setTab] = useState('game')

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-900 to-slate-800 text-white">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4 py-5">
        <header className="mb-4 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            <span className="text-yellow-300">Myki</span>{' '}
            <span className="text-emerald-300">Madness</span>{' '}
            <span aria-hidden>🚊</span>
          </h1>
          <p className="text-xs text-slate-400">
            Week 17 · 52 apps in 52 weeks · Hey I&apos;m Papa
          </p>
        </header>

        <nav className="mb-4 flex justify-center gap-2">
          <TabButton active={tab === 'game'} onClick={() => setTab('game')}>
            Play
          </TabButton>
          <TabButton active={tab === 'about'} onClick={() => setTab('about')}>
            About This Build
          </TabButton>
        </nav>

        <main className="flex-1">
          {tab === 'game' ? (
            <div className="space-y-3">
              <MykiGame />
              <p className="text-center text-xs text-slate-400">
                Desktop: ↑ / ↓ (or W / S) to switch lanes. Mobile: swipe or tap the top/bottom
                half. Tap the yellow Myki readers for a bonus boost!
              </p>
            </div>
          ) : (
            <AboutBuild />
          )}
        </main>

        <footer className="mt-6 text-center text-xs text-slate-500">
          Built with React, Vite &amp; the Canvas 2D API — every character drawn in code.
        </footer>
      </div>
    </div>
  )
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-5 py-2 text-sm font-bold transition ${
        active
          ? 'bg-emerald-400 text-slate-900 shadow'
          : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
      }`}
    >
      {children}
    </button>
  )
}
