# Myki Madness 🚊

A dodge-and-run arcade game where you race down a Melbourne tram platform to
catch your tram **before the doors slide shut**. Weave between tourists with
wheelie luggage, ground-pecking pigeons, and strumming buskers — tap a Myki
reader for a bonus boost — and make it aboard before the timer runs out.

> Week 17 of **"52 apps in 52 weeks before I turn 52"** by Hey I'm Papa.

Every character and object — the commuter, the pigeons, the tram, the skyline —
is drawn entirely in code with the **Canvas 2D API**. No image files. Every
sound is synthesised at runtime with the **Web Audio API**. No audio files.

## How to play

- **Desktop:** `↑` / `↓` (or `W` / `S`) to switch between the three lanes.
- **Mobile:** swipe up/down, or tap the top/bottom half of the screen.
- The player auto-runs forward — dodge obstacles by changing lanes.
- Tap the **yellow Myki reader podiums** for **+20 points** and a short speed
  boost (optional).
- Reach the doors before the **door-close timer** empties to win the level.
- Hit an obstacle and you lose one of your **3 lives**. Run out of lives, or let
  the doors close, and it's game over.
- High score is saved to your browser's `localStorage`.

Each level gets faster, the timer gets tighter, and from level 5 a second tram
occasionally cuts across the background as a distraction (it's harmless).

## Tech stack

- **React + Vite**
- **Canvas 2D API** for all game rendering
- **Web Audio API** for all sound effects
- **Tailwind CSS** for UI outside the canvas

## Run locally

```bash
npm install
npm run dev
```

Then open the printed local URL (default http://localhost:5173).

To build and preview a production bundle:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

This project is Vercel-ready out of the box.

1. Push the repo to GitHub.
2. In Vercel, **New Project → Import** the repository.
3. Vercel auto-detects Vite. Defaults are correct:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Deploy.

`vite.config.js` sets `base: './'` so asset paths are relative and the build
works on Vercel (and any static host or sub-path) without extra configuration.

## Project structure

```
index.html
vite.config.js          # base: './' for Vercel
src/
  main.jsx              # React entry
  App.jsx               # tabs: Play / About This Build
  index.css             # Tailwind + fonts
  AboutBuild.jsx        # editable build notes (localStorage)
  game/
    MykiGame.jsx        # game loop, input, state machine, HUD
    draw.js             # all Canvas 2D character & scenery drawing
    audio.js            # Web Audio API sound effects
PROMPTS.txt             # the full build prompt
```

## License

MIT — have fun, and mind the gap.
