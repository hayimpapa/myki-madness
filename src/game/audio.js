// All sound is synthesised at runtime with the Web Audio API — no audio files.
// A single shared AudioContext is created lazily on the first user gesture so
// browsers don't block it with autoplay policies.

let ctx = null
let muted = false

function getCtx() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  // Browsers can leave the context "suspended" until a gesture resumes it.
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

export function unlockAudio() {
  getCtx()
}

export function setMuted(value) {
  muted = value
}

export function isMuted() {
  return muted
}

// Core helper: a single oscillator tone with an envelope.
function tone({
  freq = 440,
  type = 'sine',
  start = 0,
  duration = 0.2,
  gain = 0.2,
  freqEnd = null,
  attack = 0.01,
}) {
  const ac = getCtx()
  if (!ac || muted) return
  const t0 = ac.currentTime + start
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (freqEnd != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration)
  }
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(g)
  g.connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

// Short filtered noise burst — used for footsteps and the door whoosh.
function noise({ start = 0, duration = 0.2, gain = 0.2, filterFreq = 1000, type = 'lowpass' }) {
  const ac = getCtx()
  if (!ac || muted) return
  const t0 = ac.currentTime + start
  const frames = Math.floor(ac.sampleRate * duration)
  const buffer = ac.createBuffer(1, frames, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = type
  filter.frequency.value = filterFreq
  const g = ac.createGain()
  g.gain.setValueAtTime(gain, t0)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  src.connect(filter)
  filter.connect(g)
  g.connect(ac.destination)
  src.start(t0)
  src.stop(t0 + duration + 0.02)
}

// --- Game sound effects -------------------------------------------------

export function playStep() {
  // Soft footstep tap.
  noise({ duration: 0.08, gain: 0.12, filterFreq: 600, type: 'lowpass' })
  tone({ freq: 180, type: 'sine', duration: 0.07, gain: 0.08 })
}

export function playHit() {
  // Comedic low "boing" plus a descending tone.
  tone({ freq: 320, freqEnd: 90, type: 'square', duration: 0.32, gain: 0.18 })
  tone({ freq: 220, freqEnd: 70, type: 'sine', start: 0.04, duration: 0.4, gain: 0.16 })
}

export function playBonus() {
  // Cheerful two-note "beep-boop" rising.
  tone({ freq: 660, type: 'square', duration: 0.1, gain: 0.16 })
  tone({ freq: 990, type: 'square', start: 0.1, duration: 0.14, gain: 0.16 })
}

export function playWin() {
  // Triumphant ascending three-note chime.
  const notes = [523.25, 659.25, 783.99] // C5 E5 G5
  notes.forEach((f, i) => {
    tone({ freq: f, type: 'triangle', start: i * 0.13, duration: 0.28, gain: 0.18 })
  })
}

export function playGameOver() {
  // Slow descending tone + tram door whoosh-clunk.
  tone({ freq: 440, freqEnd: 110, type: 'sawtooth', duration: 0.9, gain: 0.16 })
  noise({ start: 0.2, duration: 0.5, gain: 0.14, filterFreq: 900, type: 'bandpass' }) // whoosh
  tone({ freq: 90, type: 'square', start: 0.7, duration: 0.12, gain: 0.22 }) // clunk
}

export function playStart() {
  tone({ freq: 392, type: 'triangle', duration: 0.1, gain: 0.14 })
  tone({ freq: 587.33, type: 'triangle', start: 0.1, duration: 0.16, gain: 0.14 })
}
