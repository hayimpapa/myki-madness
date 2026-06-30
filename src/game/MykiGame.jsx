import { useEffect, useRef, useState } from 'react'
import {
  drawBackground,
  drawPlayer,
  drawTourist,
  drawPigeon,
  drawBusker,
  drawMykiReader,
  drawSpeedLines,
  drawFlyingCup,
} from './draw'
import * as snd from './audio'

const HS_KEY = 'mykiMadness.highScore'

// Difficulty knobs, clamped so the game stays beatable at high levels.
function levelConfig(level) {
  const speed = Math.min(150 + (level - 1) * 20, 300)
  const doorTotal = Math.max(8.5, 16 - (level - 1) * 0.9)
  const progressFactor = Math.min(0.9, 0.74 + (level - 1) * 0.02)
  const target = speed * doorTotal * progressFactor
  const spawnInterval = Math.max(0.62, 1.45 - (level - 1) * 0.08)
  return { speed, doorTotal, target, spawnInterval }
}

// Interpolate a per-lane array by a fractional lane index (for smooth motion).
function lerpArr(arr, f) {
  const i = Math.max(0, Math.min(arr.length - 1, f))
  const lo = Math.floor(i)
  const hi = Math.min(arr.length - 1, lo + 1)
  return arr[lo] + (arr[hi] - arr[lo]) * (i - lo)
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

const OBSTACLE_TYPES = ['tourist', 'pigeon', 'busker']
const JACKETS = ['#e23b34', '#f0a93b', '#d83b6e']
const HATS = ['#f0c14b', '#e8e0c0', '#f6a5c0']
const BAGS = ['#4a6fa5', '#7a4a8a', '#3a8f72']

export default function MykiGame() {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const gRef = useRef(null)
  const rafRef = useRef(0)

  const [state, setState] = useState('start') // 'start' | 'playing' | 'gameover'
  const stateRef = useRef('start')
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, door: 1 })
  const [banner, setBanner] = useState(null)
  const [gameOver, setGameOver] = useState({ reason: '', score: 0, level: 1 })
  const [highScore, setHighScore] = useState(0)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const hs = parseInt(localStorage.getItem(HS_KEY) || '0', 10)
    if (!Number.isNaN(hs)) setHighScore(hs)
  }, [])

  // ---- world geometry derived from current canvas size ----
  function geometry() {
    const c = canvasRef.current
    const W = c ? c.clientWidth : 800
    const H = c ? c.clientHeight : 480
    const platformTop = H * 0.42
    const playable = H - platformTop
    const laneYs = [
      platformTop + playable * 0.34,
      platformTop + playable * 0.62,
      platformTop + playable * 0.9,
    ]
    const laneScales = [0.82, 0.98, 1.14]
    const playerX = W * 0.27
    return { W, H, platformTop, laneYs, laneScales, playerX }
  }

  function freshGame() {
    const cfg = levelConfig(1)
    return {
      level: 1,
      lane: 1,
      playerLaneF: 1,
      phase: 0,
      lean: 0,
      worldScroll: 0,
      skylineScroll: 0,
      totalDist: 0,
      levelDist: 0,
      bonus: 0,
      lives: 3,
      cfg,
      doorTime: cfg.doorTotal,
      speed: cfg.speed,
      obstacles: [],
      readers: [],
      spawnTimer: 1.0,
      readerTimer: 3.5,
      bgTram: null,
      bgTramTimer: 6,
      invuln: 0,
      stumble: 0,
      tapPose: 0,
      boost: 0,
      redFlash: 0,
      cup: null,
      banner: null,
      time: 0,
      lastHud: 0,
    }
  }

  // ---- input ----
  function moveLane(dir) {
    const g = gRef.current
    if (!g || stateRef.current !== 'playing' || g.banner) return
    const next = Math.max(0, Math.min(2, g.lane + dir))
    if (next !== g.lane) {
      g.lane = next
      g.lean = dir
      snd.playStep()
    }
  }

  function startGame() {
    snd.unlockAudio()
    snd.playStart()
    gRef.current = freshGame()
    setBanner(null)
    stateRef.current = 'playing'
    setState('playing')
  }

  // keyboard
  useEffect(() => {
    function onKey(e) {
      const code = e.key
      if (stateRef.current === 'start') {
        startGame()
        e.preventDefault()
        return
      }
      if (stateRef.current === 'gameover') {
        if (code === 'Enter' || code === ' ') {
          startGame()
          e.preventDefault()
        }
        return
      }
      if (code === 'ArrowUp' || code === 'w' || code === 'W') {
        moveLane(-1)
        e.preventDefault()
      } else if (code === 'ArrowDown' || code === 's' || code === 'S') {
        moveLane(1)
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // touch / pointer
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    let startY = null
    let startX = null
    let moved = false

    function down(e) {
      const t = e.touches ? e.touches[0] : e
      startY = t.clientY
      startX = t.clientX
      moved = false
    }
    function move(e) {
      if (startY == null) return
      const t = e.touches ? e.touches[0] : e
      const dy = t.clientY - startY
      const dx = t.clientX - startX
      if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx)) {
        moveLane(dy < 0 ? -1 : 1)
        startY = t.clientY
        startX = t.clientX
        moved = true
      }
    }
    function up(e) {
      if (stateRef.current === 'start') {
        startGame()
        startY = null
        return
      }
      if (stateRef.current === 'gameover') {
        startY = null
        return
      }
      if (!moved && startY != null) {
        // tap upper/lower half to change lanes
        const rect = c.getBoundingClientRect()
        const t = e.changedTouches ? e.changedTouches[0] : e
        const rel = (t.clientY - rect.top) / rect.height
        moveLane(rel < 0.5 ? -1 : 1)
      }
      startY = null
    }
    c.addEventListener('touchstart', down, { passive: true })
    c.addEventListener('touchmove', move, { passive: true })
    c.addEventListener('touchend', up)
    c.addEventListener('mousedown', down)
    c.addEventListener('mouseup', up)
    return () => {
      c.removeEventListener('touchstart', down)
      c.removeEventListener('touchmove', move)
      c.removeEventListener('touchend', up)
      c.removeEventListener('mousedown', down)
      c.removeEventListener('mouseup', up)
    }
  }, [])

  // ---- spawning ----
  function spawnObstacle(g, W, lane, type) {
    const o = { type, lane, laneF: lane, x: W + 70, t: Math.random() * 1000, collected: false }
    if (type === 'tourist') {
      o.jacket = JACKETS[(Math.random() * JACKETS.length) | 0]
      o.hat = HATS[(Math.random() * HATS.length) | 0]
      o.bag = BAGS[(Math.random() * BAGS.length) | 0]
    } else if (type === 'pigeon') {
      o.flying = false
      o.flyCd = 0.6 + Math.random() * 1.2
      o.flyProg = 0
      o.fromLane = lane
      o.toLane = lane
      o.yOff = 0
    }
    g.obstacles.push(o)
  }

  function spawnWave(g, W) {
    const lanesUsed = new Set()
    const first = (Math.random() * 3) | 0
    lanesUsed.add(first)
    spawnObstacle(g, W, first, OBSTACLE_TYPES[(Math.random() * OBSTACLE_TYPES.length) | 0])
    // After level 2 sometimes spawn a second obstacle (never block all 3 lanes).
    if (g.level > 2 && Math.random() < 0.45) {
      let second = (Math.random() * 3) | 0
      if (!lanesUsed.has(second)) {
        spawnObstacle(g, W, second, OBSTACLE_TYPES[(Math.random() * OBSTACLE_TYPES.length) | 0])
      }
    }
  }

  // ---- collision helpers ----
  function obstacleBox(o, geo) {
    const dims = {
      tourist: { w: 46, h: 70, dx: 0 },
      pigeon: { w: 26, h: 24, dx: -4 },
      busker: { w: 44, h: 72, dx: 0 },
    }[o.type]
    const scale = lerpArr(geo.laneScales, o.laneF)
    const y = lerpArr(geo.laneYs, o.laneF) + (o.yOff || 0)
    const w = dims.w * scale * 0.7
    const h = dims.h * scale * 0.7
    return { cx: o.x + dims.dx * scale, top: y - h, bottom: y, halfW: w / 2 }
  }

  function nextLevel(g) {
    g.level += 1
    g.cfg = levelConfig(g.level)
    g.speed = g.cfg.speed
    g.doorTime = g.cfg.doorTotal
    g.levelDist = 0
    g.obstacles = []
    g.readers = []
    g.spawnTimer = 1.0
    g.bgTram = null
    g.banner = null
    g.invuln = 1.0
    setBanner(null)
  }

  function endGame(g, reason) {
    const finalScore = Math.floor(g.totalDist / 8) + g.bonus
    const hs = Math.max(highScore, finalScore)
    if (hs > highScore) {
      setHighScore(hs)
      localStorage.setItem(HS_KEY, String(hs))
    }
    setGameOver({ reason, score: finalScore, level: g.level })
    stateRef.current = 'gameover'
    setState('gameover')
    snd.playGameOver()
  }

  // ---- main loop ----
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    function resize() {
      const wrap = wrapRef.current
      if (!wrap) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let last = performance.now()

    function frame(now) {
      let dt = (now - last) / 1000
      last = now
      if (dt > 0.05) dt = 0.05
      const geo = geometry()
      const st = stateRef.current

      if (st === 'playing') update(dt, geo)
      render(ctx, geo, st, dt)

      rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function update(dt, geo) {
    const g = gRef.current
    if (!g) return
    g.time += dt * 1000

    // Banner (ALL ABOARD) freezes the world briefly between levels.
    if (g.banner) {
      g.phase += dt * 6
      g.banner.timer -= dt
      if (g.banner.timer <= 0) nextLevel(g)
      pushHud(g)
      return
    }

    // timers
    g.invuln = Math.max(0, g.invuln - dt)
    g.stumble = Math.max(0, g.stumble - dt)
    g.tapPose = Math.max(0, g.tapPose - dt)
    g.boost = Math.max(0, g.boost - dt)
    g.redFlash = Math.max(0, g.redFlash - dt * 2.2)
    g.lean *= 0.86
    if (Math.abs(g.lean) < 0.02) g.lean = 0

    // player lane interpolation
    g.playerLaneF += (g.lane - g.playerLaneF) * Math.min(1, dt * 14)

    // door close timer always runs down
    g.doorTime -= dt
    if (g.doorTime <= 0) {
      endGame(g, 'missed')
      return
    }

    // scrolling — halted while stumbling, boosted on a myki tap
    const boosting = g.boost > 0
    const moveSpeed = g.stumble > 0 ? 0 : g.speed * (boosting ? 1.6 : 1)
    const adv = moveSpeed * dt
    g.worldScroll += adv
    g.skylineScroll += adv
    g.levelDist += adv
    g.totalDist += adv
    g.phase += dt * (g.stumble > 0 ? 2 : boosting ? 16 : 11)

    // win — reached the doors in time
    if (g.levelDist >= g.cfg.target) {
      g.banner = { type: 'win', timer: 1.8 }
      setBanner({ type: 'win', level: g.level })
      snd.playWin()
      pushHud(g)
      return
    }

    // ---- spawning ----
    g.spawnTimer -= dt
    if (g.spawnTimer <= 0) {
      spawnWave(g, geo.W)
      g.spawnTimer = g.cfg.spawnInterval * (0.8 + Math.random() * 0.5)
    }
    g.readerTimer -= dt
    if (g.readerTimer <= 0) {
      g.readers.push({
        lane: (Math.random() * 3) | 0,
        x: geo.W + 70,
        t: Math.random() * 1000,
        collected: false,
        tapped: 0,
      })
      g.readerTimer = 4 + Math.random() * 3
    }

    // bg distraction tram (level 5+)
    if (g.level >= 5) {
      g.bgTramTimer -= dt
      if (!g.bgTram && g.bgTramTimer <= 0) {
        g.bgTram = { x: geo.W + 120 }
        g.bgTramTimer = 7 + Math.random() * 5
      }
    }
    if (g.bgTram) {
      g.bgTram.x -= (g.speed * 2.0) * dt
      if (g.bgTram.x < -260) g.bgTram = null
    }

    // ---- update obstacles ----
    for (const o of g.obstacles) {
      o.x -= adv
      o.t += dt * 1000
      if (o.type === 'pigeon') updatePigeon(o, dt)
    }
    g.obstacles = g.obstacles.filter((o) => o.x > -140)

    for (const r of g.readers) {
      r.x -= adv
      r.t += dt * 1000
      if (r.tapped > 0) r.tapped = Math.max(0, r.tapped - dt * 1.5)
    }
    g.readers = g.readers.filter((r) => r.x > -120)

    // flying coffee cup particle
    if (g.cup) {
      g.cup.life -= dt
      g.cup.x += g.cup.vx * dt - adv
      g.cup.y += g.cup.vy * dt
      g.cup.vy += 900 * dt
      g.cup.rot += g.cup.vr * dt
      if (g.cup.life <= 0) g.cup = null
    }

    // ---- collisions ----
    const pScale = lerpArr(geo.laneScales, g.playerLaneF)
    const pY = lerpArr(geo.laneYs, g.playerLaneF)
    const pBox = {
      cx: geo.playerX,
      top: pY - 58 * pScale * 0.72,
      bottom: pY,
      halfW: 26 * pScale * 0.5 * 0.7,
    }

    // myki readers (bonus)
    for (const r of g.readers) {
      if (r.collected) continue
      const rScale = lerpArr(geo.laneScales, r.lane)
      const ry = lerpArr(geo.laneYs, r.lane)
      const rcx = r.x
      if (
        Math.abs(rcx - pBox.cx) < 24 * rScale &&
        Math.abs(ry - pY) < 30 &&
        Math.round(g.playerLaneF) === r.lane
      ) {
        r.collected = true
        r.tapped = 1
        g.bonus += 20
        g.boost = 3.5
        g.tapPose = 0.5
        snd.playBonus()
      }
    }

    // obstacles
    if (g.invuln <= 0) {
      for (const o of g.obstacles) {
        const b = obstacleBox(o, geo)
        const overlapX = Math.abs(b.cx - pBox.cx) < b.halfW + pBox.halfW
        const overlapY = pBox.bottom > b.top && pBox.top < b.bottom
        if (overlapX && overlapY) {
          hitPlayer(g, geo, pBox.cx, pY, pScale)
          break
        }
      }
    }

    pushHud(g)
  }

  function updatePigeon(o, dt) {
    if (o.flying) {
      o.flyProg += dt / 0.7
      const e = easeInOut(Math.min(1, o.flyProg))
      o.laneF = o.fromLane + (o.toLane - o.fromLane) * e
      o.yOff = -Math.sin(Math.min(1, o.flyProg) * Math.PI) * 34
      if (o.flyProg >= 1) {
        o.flying = false
        o.laneF = o.toLane
        o.lane = o.toLane
        o.yOff = 0
        o.flyCd = 0.7 + Math.random() * 1.4
      }
    } else {
      o.flyCd -= dt
      if (o.flyCd <= 0) {
        // hop to a different lane
        let target = (Math.random() * 3) | 0
        if (target === o.lane) target = (target + 1) % 3
        o.fromLane = o.lane
        o.toLane = target
        o.flying = true
        o.flyProg = 0
      }
    }
  }

  function hitPlayer(g, geo, px, py, scale) {
    g.lives -= 1
    g.invuln = 1.3
    g.stumble = 0.4
    g.redFlash = 1
    // coffee cup flies out with droplets
    g.cup = {
      x: px + 6 * scale,
      y: py - 56 * scale,
      vx: 120 + Math.random() * 60,
      vy: -260,
      rot: 0,
      vr: 9,
      life: 1.1,
      drops: [
        { dx: -8, dy: 6, r: 2 },
        { dx: -16, dy: 12, r: 1.6 },
        { dx: -24, dy: 4, r: 1.3 },
      ],
    }
    if (g.lives <= 0) {
      endGame(g, 'lives')
    } else {
      snd.playHit()
    }
  }

  function pushHud(g) {
    if (g.time - g.lastHud < 90) return
    g.lastHud = g.time
    setHud({
      score: Math.floor(g.totalDist / 8) + g.bonus,
      lives: g.lives,
      level: g.level,
      door: Math.max(0, g.doorTime / g.cfg.doorTotal),
    })
  }

  // ---- rendering ----
  function render(ctx, geo, st, dt) {
    const { W, H } = geo
    const g = gRef.current

    const sceneState = {
      worldScroll: g ? g.worldScroll : performance.now() * 0.02,
      skylineScroll: g ? g.skylineScroll : performance.now() * 0.02,
      doorProgress: g ? Math.max(0, Math.min(1, 1 - g.doorTime / g.cfg.doorTotal)) : 0,
      time: performance.now(),
      bgTram: g && g.bgTram ? g.bgTram : null,
    }
    drawBackground(ctx, W, H, sceneState)

    if (st === 'start') {
      // idle running player loop, centred
      const phase = performance.now() * 0.012
      drawPlayer(ctx, W * 0.5, geo.laneYs[1], geo.laneScales[1] * 1.15, {
        phase,
        state: 'run',
        lean: Math.sin(performance.now() * 0.002) * 0.1,
      })
      return
    }

    if (!g) return

    // draw readers (behind obstacles/player)
    for (const r of g.readers) {
      drawMykiReader(ctx, r.x, lerpArr(geo.laneYs, r.lane), lerpArr(geo.laneScales, r.lane), r)
    }

    // depth-sort obstacles + player by their y (lane) so nearer ones overlap.
    const drawables = []
    for (const o of g.obstacles) {
      drawables.push({ y: lerpArr(geo.laneYs, o.laneF), kind: 'obs', o })
    }
    const pY = lerpArr(geo.laneYs, g.playerLaneF)
    drawables.push({ y: pY, kind: 'player' })
    drawables.sort((a, b) => a.y - b.y)

    const pScale = lerpArr(geo.laneScales, g.playerLaneF)
    let pState = 'run'
    if (st === 'gameover') pState = 'stumble'
    else if (g.banner) pState = 'win'
    else if (g.stumble > 0) pState = 'stumble'
    else if (g.tapPose > 0) pState = 'tap'
    const hideFlicker = g.invuln > 0 && Math.floor(g.time / 80) % 2 === 0 && st === 'playing'

    for (const d of drawables) {
      if (d.kind === 'player') {
        if (g.boost > 0) drawSpeedLines(ctx, geo.playerX, pY, g.time)
        if (!hideFlicker) {
          drawPlayer(ctx, geo.playerX, pY, pScale, {
            phase: g.phase,
            state: pState,
            lean: g.lean,
          })
        }
      } else {
        const o = d.o
        const oy = lerpArr(geo.laneYs, o.laneF) + (o.yOff || 0)
        const os = lerpArr(geo.laneScales, o.laneF)
        if (o.type === 'tourist') drawTourist(ctx, o.x, oy, os, o)
        else if (o.type === 'pigeon') drawPigeon(ctx, o.x, oy, os, o)
        else if (o.type === 'busker') drawBusker(ctx, o.x, oy, os, o)
      }
    }

    if (g.cup) drawFlyingCup(ctx, g.cup)

    // red flash overlay on hit
    if (g.redFlash > 0) {
      ctx.fillStyle = `rgba(220,40,30,${g.redFlash * 0.4})`
      ctx.fillRect(0, 0, W, H)
    }
  }

  // -------------------------------------------------------------------------
  // UI overlay (Tailwind) — everything outside the canvas
  // -------------------------------------------------------------------------
  const lives = hud.lives

  return (
    <div
      ref={wrapRef}
      className="relative w-full select-none overflow-hidden rounded-2xl bg-slate-800 shadow-2xl"
      style={{ aspectRatio: '16 / 9', maxHeight: '70vh' }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* HUD while playing */}
      {state === 'playing' && (
        <>
          {/* door-close timer bar */}
          <div className="absolute left-0 top-0 h-2 w-full bg-black/25">
            <div
              className={`h-full transition-[width] duration-100 ${
                hud.door <= 0.25 ? 'bg-red-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${hud.door * 100}%` }}
            />
          </div>

          {/* lives top-left */}
          <div className="absolute left-3 top-4 flex gap-1">
            {[0, 1, 2].map((i) => (
              <Heart key={i} filled={i < lives} />
            ))}
          </div>

          {/* score + level top-centre */}
          <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 text-center">
            <div className="text-2xl font-extrabold leading-none text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">
              {hud.score}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-emerald-200 drop-shadow">
              Level {hud.level}
            </div>
          </div>

          {/* high score top-right */}
          <div className="absolute right-3 top-3 text-right text-xs font-semibold text-white/80">
            BEST
            <div className="text-sm font-bold text-yellow-300">
              {Math.max(highScore, hud.score)}
            </div>
          </div>

          {/* ALL ABOARD banner */}
          {banner && banner.type === 'win' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="animate-bounce rounded-2xl bg-emerald-500/90 px-8 py-4 text-center shadow-xl">
                <div className="text-3xl font-extrabold text-white drop-shadow">ALL ABOARD!</div>
                <div className="text-sm font-semibold text-emerald-50">
                  Level {banner.level + 1} coming up…
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Start screen */}
      {state === 'start' && (
        <div className="absolute inset-0 flex flex-col items-center justify-between py-6 text-center">
          <div className="px-4">
            <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_3px_3px_rgba(0,0,0,0.4)] sm:text-5xl">
              <span className="text-yellow-300">Myki</span>{' '}
              <span className="text-emerald-300">Madness</span>
            </h1>
            <p className="mt-1 text-base font-semibold text-white/90">
              Don&apos;t miss your tram! 🚊
            </p>
          </div>
          <button
            onClick={startGame}
            className="pointer-events-auto mb-2 animate-pulse rounded-full bg-yellow-400 px-7 py-3 text-lg font-extrabold text-slate-900 shadow-lg active:scale-95"
          >
            Tap or press any key to start
          </button>
        </div>
      )}

      {/* Game over screen */}
      {state === 'gameover' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 px-4 text-center backdrop-blur-[2px]">
          <h2 className="text-4xl font-extrabold text-red-400 drop-shadow sm:text-5xl">
            {gameOver.reason === 'missed' ? 'MISSED IT!' : 'OUT OF LIVES!'}
          </h2>
          <div className="rounded-xl bg-white/10 px-6 py-3 text-white">
            <div className="text-lg font-bold">
              Score: <span className="text-yellow-300">{gameOver.score}</span>
            </div>
            <div className="text-sm">Level reached: {gameOver.level}</div>
            <div className="text-sm">
              High score: <span className="text-emerald-300">{highScore}</span>
            </div>
          </div>
          <button
            onClick={startGame}
            className="rounded-full bg-emerald-400 px-7 py-3 text-lg font-extrabold text-slate-900 shadow-lg active:scale-95"
          >
            Try Again
          </button>
        </div>
      )}

      {/* mute toggle */}
      <button
        onClick={() => {
          const m = !muted
          setMuted(m)
          snd.setMuted(m)
        }}
        className="absolute bottom-3 right-3 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white/90 hover:bg-black/60"
        aria-label="Toggle sound"
      >
        {muted ? '🔇 Muted' : '🔊 Sound'}
      </button>
    </div>
  )
}

function Heart({ filled }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" className="drop-shadow">
      <path
        d="M12 21s-7.5-4.6-10-9.3C.4 8.3 2.2 5 5.5 5 7.6 5 9 6.3 12 9c3-2.7 4.4-4 6.5-4C21.8 5 23.6 8.3 22 11.7 19.5 16.4 12 21 12 21z"
        fill={filled ? '#ef4444' : 'none'}
        stroke={filled ? '#b91c1c' : 'rgba(255,255,255,0.5)'}
        strokeWidth="1.6"
      />
    </svg>
  )
}
