import { useEffect, useState } from 'react'

const STORE_KEY = 'mykiMadness.about'
const GITHUB_URL = 'https://github.com/hayimpapa/myki-madness'

const DEFAULTS = {
  problem:
    "Week 17 of '52 apps in 52 weeks before I turn 52'. The brief: a charming, " +
    'comedic, recognisably-Melbourne arcade game about the very specific dread of ' +
    'watching your tram doors start to close while you are still halfway down the ' +
    'platform. It needed to run anywhere, install nothing, and load images from ' +
    'nothing — every pixel drawn in code.',
  approach:
    'A single React + Vite app rendering the whole game on one Canvas 2D context. ' +
    'No sprite sheets, no image files: the commuter, the tourists with wheelie bags, ' +
    'the pigeons, the buskers and the tram itself are all built from arcs, rects and ' +
    'lines. A small game loop drives a three-lane endless-runner where the world ' +
    'scrolls left while the player auto-runs in place. Web Audio API synthesises ' +
    'every sound effect at runtime. State is a plain mutable ref updated each frame, ' +
    'with React only handling the HUD and screens.',
  prompt:
    'See PROMPTS.txt in the repo for the full brief. In short: build “Myki Madness”, ' +
    'a dodge-and-run game where you race to catch a Melbourne tram before the doors ' +
    'close — three lanes, swipe/arrow controls, obstacles to weave around, optional ' +
    'Myki-tap bonuses, escalating difficulty, all drawn with Canvas primitives and ' +
    'scored to localStorage.',
  built:
    '• Three-lane runner with keyboard (↑/↓, W/S) and touch (swipe or tap halves)\n' +
    '• Hand-drawn commuter with a running cycle, trailing scarf, coffee cup and ' +
    'lane-switch lean\n' +
    '• Obstacles: tourists with wheelie luggage, ground-pecking pigeons that fly ' +
    'across lanes, and strumming buskers\n' +
    '• Myki reader podiums for a +20 bonus and a short speed boost\n' +
    '• Target tram with doors that slide shut on a draining timer\n' +
    '• Difficulty scaling: faster scroll, tighter timer, more spawns, and a ' +
    'background distraction tram from level 5\n' +
    '• Lives, score, high score (localStorage) and synthesised Web Audio sound',
  differently:
    '• Add parallax cloud layers and rain for more Melbourne atmosphere\n' +
    '• A proper attract-mode demo and a daily-seed challenge\n' +
    '• Tune obstacle fairness with guaranteed reachable gaps rather than ' +
    'probabilistic spawning\n' +
    '• Particle polish on the coffee spill and a screen-shake on collisions\n' +
    '• Persist settings (mute) and add a pause state',
}

const SECTIONS = [
  { key: 'problem', title: 'The Problem' },
  { key: 'approach', title: 'The Approach' },
  { key: 'prompt', title: 'The Prompt' },
  { key: 'built', title: 'What Got Built' },
  { key: 'differently', title: "What I'd Do Differently" },
]

export default function AboutBuild() {
  const [data, setData] = useState(DEFAULTS)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
      setData({ ...DEFAULTS, ...saved })
    } catch {
      /* ignore corrupt storage */
    }
  }, [])

  function persist(next) {
    setData(next)
    localStorage.setItem(STORE_KEY, JSON.stringify(next))
  }

  function startEdit(key) {
    setEditing(key)
    setDraft(data[key])
  }
  function save() {
    persist({ ...data, [editing]: draft })
    setEditing(null)
  }
  function resetSection(key) {
    persist({ ...data, [key]: DEFAULTS[key] })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-10">
      <p className="text-sm text-slate-300">
        Notes on this build. Every section is editable and saved to your browser&apos;s
        localStorage.
      </p>

      {SECTIONS.map(({ key, title }) => (
        <section key={key} className="rounded-xl bg-slate-800/70 p-4 shadow">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-lg font-bold text-emerald-300">{title}</h3>
            {editing === key ? (
              <div className="flex gap-2">
                <button
                  onClick={save}
                  className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-bold text-white"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditing(null)}
                  className="rounded-md bg-slate-600 px-3 py-1 text-xs font-bold text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(key)}
                  className="rounded-md bg-slate-700 px-3 py-1 text-xs font-semibold text-slate-100 hover:bg-slate-600"
                >
                  Edit
                </button>
                <button
                  onClick={() => resetSection(key)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-slate-400 hover:text-slate-200"
                >
                  Reset
                </button>
              </div>
            )}
          </div>
          {editing === key ? (
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={8}
              className="w-full resize-y rounded-lg border border-slate-600 bg-slate-900 p-3 text-sm text-slate-100 outline-none focus:border-emerald-400"
            />
          ) : (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {data[key]}
            </p>
          )}
        </section>
      ))}

      <section className="rounded-xl bg-slate-800/70 p-4 shadow">
        <h3 className="mb-2 text-lg font-bold text-emerald-300">GitHub Link</h3>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-yellow-300 hover:bg-slate-700"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 4.6 18 4.9 18 4.9c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .4.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
          </svg>
          hayimpapa/myki-madness
        </a>
      </section>
    </div>
  )
}
