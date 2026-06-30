// ============================================================================
// draw.js — every character and object is drawn here with Canvas 2D primitives.
// No image files, no emoji for the main actors. Each function takes a ground
// anchor (x, y) and a scale so the same art works at any size / lane.
// ============================================================================

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

// ----------------------------------------------------------------------------
// BACKGROUND & SCENERY
// ----------------------------------------------------------------------------

export function drawBackground(ctx, W, H, s) {
  // Overcast Melbourne sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#9fb0c0')
  sky.addColorStop(0.55, '#bcc7d2')
  sky.addColorStop(1, '#d6dde2')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  const platformTop = H * 0.42

  // Parallax skyline silhouettes scrolling slowly.
  drawSkyline(ctx, W, platformTop, s.skylineScroll)

  // Tram tracks + overhead wires sit just above the platform edge.
  drawTracksAndWires(ctx, W, platformTop, s.worldScroll)

  // Background distraction tram (level 5+), drawn before the platform.
  if (s.bgTram) drawBackgroundTram(ctx, s.bgTram, platformTop)

  // The concrete platform.
  drawPlatform(ctx, W, H, platformTop, s.worldScroll)

  // Target tram with its closing doors, far left.
  drawTargetTram(ctx, H, platformTop, s.doorProgress, s.time)
}

function drawSkyline(ctx, W, baseY, scroll) {
  const y = baseY
  ctx.save()
  ctx.fillStyle = '#7d8a99'
  ctx.globalAlpha = 0.55
  // Tile a repeating silhouette band that scrolls slowly for depth.
  const tileW = 520
  const offset = -(scroll * 0.15) % tileW
  for (let tx = offset - tileW; tx < W + tileW; tx += tileW) {
    // Generic block buildings.
    roundRect(ctx, tx + 20, y - 80, 50, 80, 4)
    ctx.fill()
    roundRect(ctx, tx + 90, y - 130, 40, 130, 4)
    ctx.fill()
    roundRect(ctx, tx + 300, y - 70, 60, 70, 4)
    ctx.fill()

    // Eureka Tower — tall slab with a gold crown.
    roundRect(ctx, tx + 150, y - 200, 38, 200, 3)
    ctx.fill()
    ctx.fillStyle = '#caa64b'
    ctx.fillRect(tx + 150, y - 200, 38, 26)
    ctx.fillStyle = '#7d8a99'

    // Flinders Street Station dome.
    ctx.beginPath()
    ctx.arc(tx + 410, y - 60, 26, Math.PI, 0)
    ctx.fill()
    ctx.fillRect(tx + 384, y - 60, 52, 60)
    ctx.beginPath()
    ctx.arc(tx + 410, y - 86, 4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawTracksAndWires(ctx, W, platformTop, scroll) {
  // Tracks run along a strip just above the platform.
  const trackY = platformTop - 6
  ctx.strokeStyle = '#6c6f75'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, trackY)
  ctx.lineTo(W, trackY)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, trackY + 10)
  ctx.lineTo(W, trackY + 10)
  ctx.stroke()
  // Sleepers.
  ctx.lineWidth = 2
  const off = -(scroll * 0.6) % 30
  ctx.strokeStyle = '#5a5d63'
  for (let x = off; x < W; x += 30) {
    ctx.beginPath()
    ctx.moveTo(x, trackY)
    ctx.lineTo(x, trackY + 10)
    ctx.stroke()
  }

  // Overhead wire with pantograph connectors.
  const wireY = 26
  ctx.strokeStyle = '#2a2d33'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, wireY)
  ctx.lineTo(W, wireY)
  ctx.stroke()
  const poleOff = -(scroll * 0.15) % 200
  for (let x = poleOff; x < W + 200; x += 200) {
    // vertical mast
    ctx.beginPath()
    ctx.moveTo(x, wireY)
    ctx.lineTo(x, platformTop - 30)
    ctx.stroke()
    // small geometric pantograph connector (triangle)
    ctx.beginPath()
    ctx.moveTo(x - 6, wireY)
    ctx.lineTo(x + 6, wireY)
    ctx.lineTo(x, wireY + 9)
    ctx.closePath()
    ctx.fillStyle = '#2a2d33'
    ctx.fill()
  }
}

function drawPlatform(ctx, W, H, platformTop, scroll) {
  // Concrete slab.
  const grad = ctx.createLinearGradient(0, platformTop, 0, H)
  grad.addColorStop(0, '#b9bcc0')
  grad.addColorStop(1, '#9a9da2')
  ctx.fillStyle = grad
  ctx.fillRect(0, platformTop, W, H - platformTop)

  // Subtle expansion-joint lines scrolling with the world.
  ctx.strokeStyle = 'rgba(120,123,128,0.45)'
  ctx.lineWidth = 2
  const off = -(scroll) % 120
  for (let x = off; x < W; x += 120) {
    ctx.beginPath()
    ctx.moveTo(x, platformTop + 12)
    ctx.lineTo(x, H)
    ctx.stroke()
  }

  // Yellow tactile safety line (dashed) along the platform edge.
  const lineY = platformTop + 10
  ctx.fillStyle = '#f4d000'
  const dashOff = -(scroll) % 36
  for (let x = dashOff - 36; x < W; x += 36) {
    roundRect(ctx, x, lineY, 24, 7, 2)
    ctx.fill()
  }
  // tactile bumps row
  ctx.fillStyle = 'rgba(180,150,0,0.55)'
  for (let x = dashOff; x < W; x += 12) {
    ctx.beginPath()
    ctx.arc(x, lineY + 12, 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawTargetTram(ctx, H, platformTop, doorProgress, time) {
  // The tram we're trying to catch, parked at the far left.
  const tramW = 150
  const top = platformTop - 78
  const bottom = H - 24
  const h = bottom - top
  const x = -20

  ctx.save()
  // Body — Melbourne green & yellow.
  const body = ctx.createLinearGradient(0, top, 0, bottom)
  body.addColorStop(0, '#0a7d5c')
  body.addColorStop(1, '#005a42')
  ctx.fillStyle = body
  roundRect(ctx, x, top, tramW, h, 14)
  ctx.fill()

  // Yellow lower stripe.
  ctx.fillStyle = '#f4d000'
  roundRect(ctx, x, bottom - 26, tramW, 26, 6)
  ctx.fill()

  // Roof line.
  ctx.fillStyle = '#063b2c'
  roundRect(ctx, x, top, tramW, 12, 8)
  ctx.fill()

  // Windows along the top.
  ctx.fillStyle = '#bfe8f5'
  for (let i = 0; i < 2; i++) {
    roundRect(ctx, x + 18 + i * 64, top + 22, 48, 26, 5)
    ctx.fill()
  }

  // Doorway in the middle-right of the tram, doors sliding shut.
  const doorX = x + tramW - 58
  const doorY = top + 20
  const doorW = 50
  const doorH = h - 46
  // dark interior
  ctx.fillStyle = '#0c3326'
  roundRect(ctx, doorX, doorY, doorW, doorH, 4)
  ctx.fill()
  // warm light from inside
  ctx.fillStyle = 'rgba(255,236,170,0.25)'
  roundRect(ctx, doorX + 4, doorY + 4, doorW - 8, doorH - 8, 3)
  ctx.fill()

  // Two doors sliding closed. doorProgress 0 = open, 1 = shut.
  const half = doorW / 2
  const slide = half * doorProgress
  ctx.fillStyle = '#0a7d5c'
  ctx.strokeStyle = '#063b2c'
  ctx.lineWidth = 1.5
  // left door
  roundRect(ctx, doorX - half + slide, doorY, half, doorH, 2)
  ctx.fill()
  ctx.stroke()
  // right door
  roundRect(ctx, doorX + doorW - slide, doorY, half, doorH, 2)
  ctx.fill()
  ctx.stroke()
  // door glass
  ctx.fillStyle = '#9fd6c4'
  roundRect(ctx, doorX - half + slide + 6, doorY + 8, half - 12, doorH * 0.45, 2)
  ctx.fill()
  roundRect(ctx, doorX + doorW - slide + 6, doorY + 8, half - 12, doorH * 0.45, 2)
  ctx.fill()

  // "DOOR CLOSING" flashing light above the doors.
  const blink = Math.sin(time * 0.012) > 0
  ctx.fillStyle = blink ? '#ff5a4d' : '#7a2a25'
  ctx.beginPath()
  ctx.arc(doorX + doorW / 2, top + 6, 5, 0, Math.PI * 2)
  ctx.fill()
  if (blink) {
    ctx.fillStyle = 'rgba(255,90,77,0.35)'
    ctx.beginPath()
    ctx.arc(doorX + doorW / 2, top + 6, 10, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

function drawBackgroundTram(ctx, bg, platformTop) {
  // A second tram cutting across in the background — purely visual.
  const x = bg.x
  const top = platformTop - 96
  const w = 200
  const h = 60
  ctx.save()
  ctx.globalAlpha = 0.7
  const body = ctx.createLinearGradient(0, top, 0, top + h)
  body.addColorStop(0, '#3a8f72')
  body.addColorStop(1, '#2c6f59')
  ctx.fillStyle = body
  roundRect(ctx, x, top, w, h, 10)
  ctx.fill()
  ctx.fillStyle = '#e9d36a'
  roundRect(ctx, x, top + h - 12, w, 12, 4)
  ctx.fill()
  ctx.fillStyle = '#cfe9f2'
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, x + 14 + i * 46, top + 12, 34, 22, 4)
    ctx.fill()
  }
  ctx.restore()
}

// ----------------------------------------------------------------------------
// PLAYER (Melbourne commuter)
// ----------------------------------------------------------------------------
// opts: { phase, state: 'run'|'stumble'|'win'|'tap', lean: -1..1, hasCup }
export function drawPlayer(ctx, x, y, scale, opts = {}) {
  const { phase = 0, state = 'run', lean = 0, hasCup = true } = opts
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Lane-switch lean: a quick diagonal tilt in the direction of movement.
  const tilt = lean * 0.18
  ctx.rotate(tilt)

  // Running cycle phase drives limb swing.
  const swing = state === 'run' ? Math.sin(phase) : 0
  const swing2 = state === 'run' ? Math.sin(phase + Math.PI) : 0
  const bob = state === 'run' ? Math.abs(Math.sin(phase)) * 2 : 0

  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(0, -bob)

  // --- Scarf trailing behind (drawn first so it sits behind the coat) ---
  drawScarf(ctx, phase, state)

  // --- Legs (alternate forward/back in arcs) ---
  const hipY = -34
  const legLen = 22
  drawLeg(ctx, -3, hipY, legLen, state === 'stumble' ? -0.5 : swing * 0.9)
  drawLeg(ctx, 3, hipY, legLen, state === 'stumble' ? 0.6 : swing2 * 0.9)

  // --- Coat / body (dark grey overcoat, knee-length) ---
  ctx.fillStyle = '#3b414b'
  ctx.strokeStyle = '#2b3038'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  // hunched-forward torso: top narrower, flared coat hem
  ctx.moveTo(-11, -64)
  ctx.lineTo(11, -64)
  ctx.lineTo(14, -34)
  // coat flares slightly on lane switch
  const flare = 4 + Math.abs(lean) * 6
  ctx.lineTo(13 + flare, -16)
  ctx.lineTo(-13 - flare, -16)
  ctx.lineTo(-14, -34)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // coat centre seam + buttons
  ctx.strokeStyle = '#2b3038'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, -60)
  ctx.lineTo(0, -20)
  ctx.stroke()
  ctx.fillStyle = '#20242b'
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(0, -54 + i * 12, 1.4, 0, Math.PI * 2)
    ctx.fill()
  }

  // collar
  ctx.fillStyle = '#2b3038'
  ctx.beginPath()
  ctx.moveTo(-11, -64)
  ctx.lineTo(-3, -58)
  ctx.lineTo(-6, -52)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(11, -64)
  ctx.lineTo(3, -58)
  ctx.lineTo(6, -52)
  ctx.closePath()
  ctx.fill()

  // --- Arms ---
  // Back arm (pumps opposite to legs)
  const backArmAngle =
    state === 'win' ? -2.2 : state === 'stumble' ? -2.4 : swing2 * 0.9 - 0.3
  drawArm(ctx, -9, -58, backArmAngle, '#333842', false)

  // Front arm holds the coffee cup (or extends to tap during myki bonus)
  let frontArmAngle =
    state === 'win' ? -2.0 : state === 'stumble' ? 2.3 : swing * 0.9 + 0.3
  if (state === 'tap') frontArmAngle = 0.1 // arm reaches out sideways
  const hand = drawArm(ctx, 9, -58, frontArmAngle, '#3b414b', true)
  if (hasCup) {
    drawCoffeeCup(ctx, hand.x, hand.y, state === 'win' || state === 'tap' ? 0 : 0)
  }

  // --- Head & face ---
  drawHead(ctx, 0, -64, state)

  ctx.restore()
}

function drawLeg(ctx, hipX, hipY, len, angle) {
  ctx.save()
  ctx.translate(hipX, hipY)
  ctx.rotate(angle)
  // dark trousers
  ctx.strokeStyle = '#23262d'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  // knee bend
  ctx.lineTo(0, len * 0.55)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, len * 0.55)
  ctx.lineTo(2, len)
  ctx.stroke()
  // ankle boot
  ctx.fillStyle = '#15171b'
  roundRect(ctx, -2, len - 2, 9, 6, 2)
  ctx.fill()
  ctx.restore()
}

function drawArm(ctx, shX, shY, angle, color, front) {
  ctx.save()
  ctx.translate(shX, shY)
  ctx.rotate(angle)
  ctx.strokeStyle = color
  ctx.lineWidth = 5.5
  ctx.lineCap = 'round'
  const upper = 14
  const fore = 13
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, upper)
  ctx.stroke()
  // forearm bends forward
  ctx.translate(0, upper)
  ctx.rotate(front ? -0.5 : 0.5)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, fore)
  ctx.stroke()
  ctx.restore()
  // Recompute the hand position in player space so callers can attach the cup.
  const a1 = angle
  const a2 = angle + (front ? -0.5 : 0.5)
  const hx = shX + Math.sin(a1) * upper + Math.sin(a2) * fore
  const hy = shY + Math.cos(a1) * upper + Math.cos(a2) * fore
  return { x: hx, y: hy }
}

function drawScarf(ctx, phase, state) {
  // Navy scarf flowing behind with sine-wave motion offset from the body.
  ctx.save()
  ctx.fillStyle = '#26345e'
  ctx.strokeStyle = '#1a2444'
  ctx.lineWidth = 1
  const segs = 8
  const baseX = -8
  const baseY = -56
  ctx.beginPath()
  ctx.moveTo(baseX, baseY)
  const pts = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const wave = Math.sin(phase * 1.3 - t * 4) * (6 * t)
    const px = baseX - t * 34
    const py = baseY + 4 + wave + t * 6
    pts.push({ x: px, y: py })
  }
  // top edge
  pts.forEach((p) => ctx.lineTo(p.x, p.y))
  // bottom edge back
  for (let i = pts.length - 1; i >= 0; i--) {
    ctx.lineTo(pts[i].x, pts[i].y + 6)
  }
  ctx.closePath()
  ctx.fill()
  // little knot at the neck
  ctx.fillStyle = '#2e3d6b'
  roundRect(ctx, -7, -60, 12, 9, 3)
  ctx.fill()
  ctx.restore()
}

function drawCoffeeCup(ctx, x, y, raised) {
  ctx.save()
  ctx.translate(x, y - raised)
  // white cup tapering down
  ctx.fillStyle = '#f7f5f0'
  ctx.beginPath()
  ctx.moveTo(-5, 0)
  ctx.lineTo(5, 0)
  ctx.lineTo(4, 9)
  ctx.lineTo(-4, 9)
  ctx.closePath()
  ctx.fill()
  // to-go sleeve band
  ctx.fillStyle = '#b07a45'
  ctx.fillRect(-5, 3, 10, 3)
  // brown lid
  ctx.fillStyle = '#5a3a22'
  roundRect(ctx, -6, -3, 12, 4, 1.5)
  ctx.fill()
  // sip spout
  ctx.fillStyle = '#4a2f1c'
  ctx.fillRect(-1.5, -5, 3, 2)
  ctx.restore()
}

function drawHead(ctx, x, y, state) {
  ctx.save()
  ctx.translate(x, y)
  // round head, light tan skin
  ctx.fillStyle = '#e8c19a'
  ctx.beginPath()
  ctx.arc(0, 0, 11, 0, Math.PI * 2)
  ctx.fill()
  // short dark tousled hair
  ctx.fillStyle = '#2a2118'
  ctx.beginPath()
  ctx.arc(0, -2, 11, Math.PI * 1.05, Math.PI * 2.0)
  ctx.fill()
  // tousled tufts
  ctx.beginPath()
  ctx.moveTo(-9, -4)
  ctx.lineTo(-12, -9)
  ctx.lineTo(-6, -7)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(7, -6)
  ctx.lineTo(11, -11)
  ctx.lineTo(5, -8)
  ctx.closePath()
  ctx.fill()

  // ear
  ctx.fillStyle = '#dcb087'
  ctx.beginPath()
  ctx.arc(-9, 1, 2.4, 0, Math.PI * 2)
  ctx.fill()

  // face — player faces left (running direction)
  if (state === 'win') {
    // big relieved open-mouth smile + eyes happy
    ctx.fillStyle = '#3a2c20'
    ctx.beginPath()
    ctx.arc(-6, -1, 1.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(1, -1, 1.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#7a2a25'
    ctx.beginPath()
    ctx.ellipse(-3, 5, 4, 3, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (state === 'stumble') {
    // dazed — X eyes-ish, wobbly mouth
    ctx.strokeStyle = '#3a2c20'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-8, -3); ctx.lineTo(-4, 1)
    ctx.moveTo(-4, -3); ctx.lineTo(-8, 1)
    ctx.moveTo(-1, -3); ctx.lineTo(3, 1)
    ctx.moveTo(3, -3); ctx.lineTo(-1, 1)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(-3, 6, 2.4, Math.PI, Math.PI * 2)
    ctx.stroke()
  } else {
    // determined: eyebrows angled down, tense straight mouth
    ctx.strokeStyle = '#2a2118'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-9, -4); ctx.lineTo(-4, -2.5)
    ctx.moveTo(-2, -2.5); ctx.lineTo(3, -4)
    ctx.stroke()
    ctx.fillStyle = '#3a2c20'
    ctx.beginPath()
    ctx.arc(-6, 0, 1.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2)
    ctx.fill()
    // tense straight mouth
    ctx.strokeStyle = '#7a4a3a'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-7, 5)
    ctx.lineTo(0, 5)
    ctx.stroke()
  }
  ctx.restore()
}

// Speed lines behind the player during the myki boost.
export function drawSpeedLines(ctx, x, y, t) {
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const yy = y - 50 + i * 16
    const len = 18 + ((t * 0.4 + i * 30) % 18)
    ctx.beginPath()
    ctx.moveTo(x + 20, yy)
    ctx.lineTo(x + 20 + len, yy)
    ctx.stroke()
  }
  ctx.restore()
}

// Flying coffee cup + droplets when the player is hit.
export function drawFlyingCup(ctx, p) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.rot)
  ctx.fillStyle = '#f7f5f0'
  roundRect(ctx, -5, -6, 10, 12, 2)
  ctx.fill()
  ctx.fillStyle = '#5a3a22'
  roundRect(ctx, -6, -7, 12, 4, 1.5)
  ctx.fill()
  ctx.fillStyle = '#b07a45'
  ctx.fillRect(-5, -1, 10, 3)
  ctx.restore()
  // droplets trailing
  ctx.fillStyle = '#6b4423'
  p.drops.forEach((d) => {
    ctx.beginPath()
    ctx.arc(p.x + d.dx, p.y + d.dy, d.r, 0, Math.PI * 2)
    ctx.fill()
  })
}

// ----------------------------------------------------------------------------
// OBSTACLES
// ----------------------------------------------------------------------------

export function drawTourist(ctx, x, y, scale, o) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  const wob = Math.sin((o.t || 0) * 0.05) * 1.5

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 20, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // wheelie suitcase trailing behind on a diagonal handle
  ctx.save()
  ctx.strokeStyle = '#555'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(6, -34)
  ctx.lineTo(26, -22)
  ctx.stroke()
  ctx.fillStyle = o.bag || '#4a6fa5'
  roundRect(ctx, 24, -22, 18, 24, 3)
  ctx.fill()
  ctx.strokeStyle = '#33507a'
  ctx.strokeRect(24, -22, 18, 24)
  // wheels
  ctx.fillStyle = '#222'
  ctx.beginPath(); ctx.arc(28, 3, 2.5, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(38, 3, 2.5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  // rounded body in a bright rain jacket
  ctx.fillStyle = o.jacket || '#e23b34'
  ctx.beginPath()
  ctx.ellipse(0, -22 + wob, 16, 22, 0, 0, Math.PI * 2)
  ctx.fill()
  // jacket zip
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(0, -38 + wob); ctx.lineTo(0, -6 + wob); ctx.stroke()

  // camera strap across chest
  ctx.strokeStyle = '#2a2a2a'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(-12, -34 + wob); ctx.lineTo(10, -16 + wob); ctx.stroke()
  ctx.fillStyle = '#111'
  roundRect(ctx, 5, -20 + wob, 10, 7, 1.5)
  ctx.fill()
  ctx.fillStyle = '#5fa8c8'
  ctx.beginPath(); ctx.arc(10, -16.5 + wob, 2.2, 0, Math.PI * 2); ctx.fill()

  // little legs
  ctx.strokeStyle = '#3a3a3a'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(-6, 2); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(5, -2); ctx.lineTo(6, 2); ctx.stroke()

  // head + sunhat
  ctx.fillStyle = '#e8c19a'
  ctx.beginPath(); ctx.arc(0, -46 + wob, 9, 0, Math.PI * 2); ctx.fill()
  // simple face
  ctx.fillStyle = '#3a2c20'
  ctx.beginPath(); ctx.arc(-3, -47 + wob, 1.2, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(3, -47 + wob, 1.2, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#7a4a3a'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.arc(0, -44 + wob, 2.5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke()
  // sunhat
  ctx.fillStyle = o.hat || '#f0c14b'
  ctx.beginPath()
  ctx.ellipse(0, -52 + wob, 15, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, -55 + wob, 8, 6, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d89a2e'
  ctx.fillRect(-8, -53 + wob, 16, 2)

  ctx.restore()
}

export function drawPigeon(ctx, x, y, scale, o) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  const flying = o.flying
  const flap = Math.sin((o.t || 0) * 0.4) * 0.6

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.15)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 10, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  const bodyY = flying ? -10 : -4
  const headBob = flying ? 0 : Math.sin((o.t || 0) * 0.25) * 2

  // grey rounded body
  ctx.fillStyle = '#8c9197'
  ctx.beginPath()
  ctx.ellipse(0, bodyY, 11, 8, 0, 0, Math.PI * 2)
  ctx.fill()
  // wing shading
  ctx.fillStyle = '#6f757c'
  ctx.beginPath()
  ctx.ellipse(2, bodyY, 7, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // wings — two curved triangles flapping when airborne
  ctx.fillStyle = '#7b8087'
  const wingUp = flying ? 0.8 + flap : 0.1
  ctx.save()
  ctx.translate(-2, bodyY - 2)
  ctx.rotate(-wingUp)
  ctx.beginPath()
  ctx.moveTo(0, 0); ctx.lineTo(-14, -4); ctx.lineTo(-2, 5); ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.translate(4, bodyY - 2)
  ctx.rotate(wingUp * 0.5)
  ctx.beginPath()
  ctx.moveTo(0, 0); ctx.lineTo(14, -4); ctx.lineTo(2, 5); ctx.closePath()
  ctx.fill()
  ctx.restore()

  // head
  ctx.fillStyle = '#9aa0a6'
  ctx.beginPath()
  ctx.arc(-9, bodyY - 5 + headBob, 5, 0, Math.PI * 2)
  ctx.fill()
  // green neck sheen
  ctx.fillStyle = 'rgba(80,160,120,0.5)'
  ctx.beginPath()
  ctx.arc(-7, bodyY - 2 + headBob, 3, 0, Math.PI * 2)
  ctx.fill()
  // eye
  ctx.fillStyle = '#e2a200'
  ctx.beginPath()
  ctx.arc(-10, bodyY - 6 + headBob, 1.3, 0, Math.PI * 2)
  ctx.fill()
  // triangular beak
  ctx.fillStyle = '#5a4a3a'
  ctx.beginPath()
  ctx.moveTo(-14, bodyY - 5 + headBob)
  ctx.lineTo(-19, bodyY - 4 + headBob)
  ctx.lineTo(-14, bodyY - 3 + headBob)
  ctx.closePath()
  ctx.fill()

  // little orange legs (only when on the ground)
  if (!flying) {
    ctx.strokeStyle = '#e08a2a'
    ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.moveTo(-2, bodyY + 7); ctx.lineTo(-2, bodyY + 12); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(3, bodyY + 7); ctx.lineTo(3, bodyY + 12); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-2, bodyY + 12); ctx.lineTo(-5, bodyY + 13); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(3, bodyY + 12); ctx.lineTo(6, bodyY + 13); ctx.stroke()
  }
  ctx.restore()
}

export function drawBusker(ctx, x, y, scale, o) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  const strum = Math.sin((o.t || 0) * 0.18) * 0.25

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  // open guitar case with a few coins
  ctx.fillStyle = '#5a3b22'
  roundRect(ctx, 14, -8, 28, 12, 3)
  ctx.fill()
  ctx.fillStyle = '#7a5230'
  roundRect(ctx, 16, -6, 24, 8, 2)
  ctx.fill()
  ctx.fillStyle = '#e2b53a'
  ;[20, 27, 33].forEach((cx) => {
    ctx.beginPath(); ctx.arc(cx, -1, 2, 0, Math.PI * 2); ctx.fill()
  })

  // legs
  ctx.strokeStyle = '#2e2a26'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(-7, 0); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(4, -28); ctx.lineTo(6, 0); ctx.stroke()

  // body — flanno + jeans vibe
  ctx.fillStyle = '#9b4a3a'
  roundRect(ctx, -12, -52, 22, 28, 6)
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(-1, -52); ctx.lineTo(-1, -24); ctx.stroke()

  // head + beanie + beard
  ctx.fillStyle = '#e8c19a'
  ctx.beginPath(); ctx.arc(-1, -60, 9, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#3a4a6a'
  ctx.beginPath(); ctx.arc(-1, -62, 9, Math.PI, Math.PI * 2); ctx.fill()
  ctx.fillRect(-10, -63, 18, 4)
  ctx.fillStyle = '#6a4a32'
  ctx.beginPath(); ctx.arc(-1, -55, 7, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fill()
  ctx.fillStyle = '#3a2c20'
  ctx.beginPath(); ctx.arc(-4, -61, 1.2, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(2, -61, 1.2, 0, Math.PI * 2); ctx.fill()

  // guitar — rounded body, neck up-left, strings
  ctx.save()
  ctx.translate(-4, -36)
  ctx.rotate(-0.5)
  ctx.fillStyle = '#caa05a'
  ctx.beginPath()
  ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#8a6a32'
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill()
  // neck
  ctx.fillStyle = '#7a5230'
  ctx.fillRect(-3, -34, 6, 22)
  ctx.fillStyle = '#3a2a1a'
  ctx.fillRect(-4, -38, 8, 5)
  // strings
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 0.5
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 1.5, -32); ctx.lineTo(i * 1.5, 10); ctx.stroke()
  }
  ctx.restore()

  // strumming arm
  ctx.save()
  ctx.translate(6, -44)
  ctx.rotate(strum)
  ctx.strokeStyle = '#9b4a3a'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, 10); ctx.stroke()
  ctx.fillStyle = '#e8c19a'
  ctx.beginPath(); ctx.arc(-12, 10, 2.5, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  ctx.restore()
}

export function drawMykiReader(ctx, x, y, scale, o) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  const pulse = (Math.sin((o.t || 0) * 0.12) + 1) / 2

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)'
  ctx.beginPath()
  ctx.ellipse(0, 2, 14, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // yellow podium post
  ctx.fillStyle = '#e8b800'
  roundRect(ctx, -6, -34, 12, 36, 4)
  ctx.fill()
  ctx.fillStyle = '#f4d000'
  roundRect(ctx, -6, -34, 8, 36, 4)
  ctx.fill()

  // rounded top head with dark screen
  ctx.fillStyle = '#f4d000'
  roundRect(ctx, -16, -54, 32, 24, 8)
  ctx.fill()
  ctx.strokeStyle = '#c9a800'
  ctx.lineWidth = 1.5
  roundRect(ctx, -16, -54, 32, 24, 8)
  ctx.stroke()

  // dark screen
  ctx.fillStyle = '#1f2630'
  roundRect(ctx, -11, -50, 22, 16, 3)
  ctx.fill()

  // pulsing "touch here" arrow icon
  ctx.fillStyle = `rgba(120,220,160,${0.4 + pulse * 0.6})`
  ctx.beginPath()
  ctx.arc(0, -42, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = `rgba(120,220,160,${0.3 + pulse * 0.5})`
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, -42, 6 + pulse * 3, 0, Math.PI * 2)
  ctx.stroke()
  // little down-arrow above pointing to reader
  ctx.fillStyle = '#f4d000'
  ctx.beginPath()
  ctx.moveTo(-4, -64 + pulse * 2)
  ctx.lineTo(4, -64 + pulse * 2)
  ctx.lineTo(0, -58 + pulse * 2)
  ctx.closePath()
  ctx.fill()

  // green checkmark pop when tapped
  if (o.tapped > 0) {
    ctx.strokeStyle = '#3ad06a'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    const fy = -70 - (1 - o.tapped) * 10
    ctx.beginPath()
    ctx.moveTo(-5, fy)
    ctx.lineTo(-1, fy + 5)
    ctx.lineTo(6, fy - 4)
    ctx.stroke()
  }
  ctx.restore()
}
