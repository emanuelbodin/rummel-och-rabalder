import {
  CRASH_FREEZE,
  HIT_DEPTH,
  committed,
  nextThreat,
  type BlockBeat,
  type LevelDef,
  type ObstacleKind,
  type Run,
} from "./rules.ts"

const HORIZON = 0.33
const BOTTOM = 0.98
const NEAR = 0.92
const DISPLAY = "Fredoka, Nunito, system-ui, sans-serif"

export type SceneCopy = {
  left: string
  right: string
  center: string
  hold: string
  good: string
  release: string
  go: string
  crash: readonly string[]
}

export type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  size: number
  text?: string
}

type Proj = { x: number; y: number; scale: number }

type Expression = "ride" | "wow" | "happy" | "crash"

type Theme = {
  skyTop: string
  skyBottom: string
  fog: string
  floorA: string
  floorB: string
  edge: string
  wall: string
  wallDark: string
}

const THEMES: Record<LevelDef["id"], Theme> = {
  vents: {
    skyTop: "#0e2c31",
    skyBottom: "#1d5558",
    fog: "#b7e4dc",
    floorA: "#23423d",
    floorB: "#1a3330",
    edge: "#e1b15a",
    wall: "#1a6464",
    wallDark: "#0f3336",
  },
  city: {
    skyTop: "#2a1440",
    skyBottom: "#e07a52",
    fog: "#f0c2a4",
    floorA: "#4a3340",
    floorB: "#2c1d28",
    edge: "#ffd089",
    wall: "#3a2248",
    wallDark: "#241430",
  },
  ravine: {
    skyTop: "#5a2340",
    skyBottom: "#f2a15a",
    fog: "#f6d0a4",
    floorA: "#6a4632",
    floorB: "#3e291e",
    edge: "#efd0a0",
    wall: "#7a4e36",
    wallDark: "#3a2418",
  },
}

export function project(w: number, h: number, lane: number, depth: number): Proj {
  const scale = NEAR / (Math.max(0, depth) + NEAR)
  const horizon = h * HORIZON
  const bottom = h * BOTTOM
  const y = horizon + (bottom - horizon) * scale
  const spread = Math.min(w * 0.46, h * 0.58)
  return { x: w / 2 + lane * spread * scale, y, scale }
}

function laneGapAt(w: number, h: number, depth: number): number {
  return project(w, h, 1, depth).x - project(w, h, 0, depth).x
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: LevelDef,
  run: Run,
  time: number,
  particles: Particle[],
  copy: SceneCopy,
  reduced: boolean,
): void {
  const theme = THEMES[level.id]
  const threat = nextThreat(level, run)
  const warning =
    threat && threat.depth <= level.warning && run.crashTime <= 0 && run.intro <= 0 ? threat : null

  ctx.clearRect(0, 0, w, h)
  const shaking = run.crashTime > 0 && !reduced
  if (shaking) {
    const mag = run.crashTime * 7
    ctx.save()
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag)
  }

  drawSky(ctx, w, h, theme)
  drawScenery(ctx, w, h, level, run.distance, time, theme)
  drawFloor(ctx, w, h, theme, run.distance)
  if (warning) {
    drawGuide(ctx, w, h, warning.beat.hint, warning.depth, committed(run.playerX, warning.beat.hint), time)
  }
  drawSprites(ctx, w, h, level, run, time)
  if (level.id === "ravine") drawChest(ctx, w, h, level, run, time)
  drawCarpet(ctx, w, h, run, time, expressionOf(run, warning?.beat ?? null, warning?.depth ?? 99), reduced)
  drawParticles(ctx, particles)
  if (warning) drawHint(ctx, w, h, warning.beat.hint, committed(run.playerX, warning.beat.hint), copy, time)
  if (run.intro > 0) drawBanner(ctx, w, h, String(Math.ceil(run.intro / 0.8)), 0.9)
  else if (run.goFlash > 0) drawBanner(ctx, w, h, copy.go, run.goFlash / 0.7)
  if (run.crashTime > 0) {
    const word = copy.crash[Math.abs(Math.floor(run.distance * 4)) % copy.crash.length] ?? copy.crash[0]
    drawCrashWord(ctx, w, h, word, 1 - run.crashTime / CRASH_FREEZE)
  }
  drawVignette(ctx, w, h)

  if (shaking) ctx.restore()
}

function expressionOf(run: Run, beat: BlockBeat | null, depth: number): Expression {
  if (run.crashTime > 0) return "crash"
  if (run.cheer > 0) return "happy"
  if (beat && depth < 6.5 && !committed(run.playerX, beat.hint)) return "wow"
  return "ride"
}

function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number, theme: Theme): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, theme.skyTop)
  sky.addColorStop(0.55, theme.skyBottom)
  sky.addColorStop(1, theme.floorB)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
}

function drawScenery(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: LevelDef,
  distance: number,
  time: number,
  theme: Theme,
): void {
  if (level.id === "vents") drawVents(ctx, w, h, distance, time, theme)
  else if (level.id === "city") drawCity(ctx, w, h, distance)
  else drawRavine(ctx, w, h, distance, theme)
  drawMotes(ctx, w, h, distance)
}

function drawVents(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  distance: number,
  time: number,
  theme: Theme,
): void {
  const spacing = 4.2
  const offset = distance % spacing
  for (let i = 10; i >= 1; i--) {
    const depth = i * spacing - offset
    if (depth < 0.4) continue
    const p = project(w, h, 0, depth)
    const rx = Math.min(w, h) * 0.72 * p.scale * 2.4
    const ry = rx * 0.62
    ctx.beginPath()
    ctx.ellipse(w / 2, h * HORIZON + ry * 0.15, rx, ry, 0, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(196, 236, 226, ${0.08 + p.scale * 0.35})`
    ctx.lineWidth = 8 * p.scale + 1
    ctx.stroke()
    ctx.fillStyle = `rgba(255, 196, 110, ${0.15 + 0.4 * Math.sin(time * 3 + i)})`
    ctx.beginPath()
    ctx.arc(w / 2 - rx * 0.72, h * HORIZON, 4 + 10 * p.scale, 0, Math.PI * 2)
    ctx.arc(w / 2 + rx * 0.72, h * HORIZON, 4 + 10 * p.scale, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = theme.wallDark
  ctx.fillRect(0, h * 0.72, w, h)
}

function drawCity(ctx: CanvasRenderingContext2D, w: number, h: number, distance: number): void {
  drawCrescent(ctx, w * 0.78, h * 0.15, Math.min(w, h) * 0.055)

  const specs = [
    { side: -1, lane: 1.85, span: 16, offset: 0, width: 1.05, tall: 210, color: "#321848", glow: "#ffd089" },
    { side: -1, lane: 2.55, span: 21, offset: 7, width: 0.85, tall: 260, color: "#241232", glow: "#ffbb70" },
    { side: 1, lane: 1.9, span: 15, offset: 3, width: 1.15, tall: 230, color: "#3a2048", glow: "#ffe1a8" },
    { side: 1, lane: 2.6, span: 19, offset: 11, width: 0.95, tall: 180, color: "#2a1838", glow: "#ffc978" },
  ]
  const pieces: { depth: number; draw: () => void }[] = []
  for (const spec of specs) {
    const loop = spec.span * 3
    for (let k = 0; k < 3; k++) {
      const depth = ((spec.offset + k * spec.span - distance) % loop + loop) % loop
      if (depth < 0.8 || depth > 32) continue
      pieces.push({
        depth,
        draw: () => {
          const p = project(w, h, spec.side * spec.lane, depth)
          const bw = laneGapAt(w, h, depth) * spec.width
          const bh = spec.tall * p.scale * 1.7
          ctx.fillStyle = spec.color
          ctx.fillRect(p.x - bw / 2, p.y - bh, bw, bh)
          ctx.fillStyle = spec.glow
          const cols = Math.max(1, Math.floor(bw / 14))
          const rows = Math.max(1, Math.floor(bh / 18))
          for (let col = 0; col < cols; col++) {
            for (let row = 0; row < rows; row++) {
              if ((col * 3 + row * 5 + k) % 4 === 0) continue
              ctx.globalAlpha = 0.75
              ctx.fillRect(p.x - bw / 2 + 4 + col * (bw / cols), p.y - bh + 6 + row * (bh / rows), Math.max(2, bw / cols - 6), Math.max(2, bh / rows - 10))
              ctx.globalAlpha = 1
            }
          }
        },
      })
    }
  }
  pieces.sort((a, b) => b.depth - a.depth)
  for (const piece of pieces) piece.draw()
}

function drawRavine(ctx: CanvasRenderingContext2D, w: number, h: number, distance: number, theme: Theme): void {
  ctx.fillStyle = "#ffe1b0"
  ctx.beginPath()
  ctx.arc(w * 0.5, h * HORIZON + 8, Math.min(w, h) * 0.08, 0, Math.PI * 2)
  ctx.fill()

  const drawWall = (side: -1 | 1) => {
    ctx.beginPath()
    ctx.moveTo(side < 0 ? 0 : w, h)
    for (let i = 0; i <= 16; i++) {
      const depth = 0.3 + i * 1.9
      const jag = Math.sin(distance * 0.18 + i * 1.4) * 0.18
      const p = project(w, h, side * (1.45 + jag), depth)
      ctx.lineTo(p.x, p.y - Math.min(h * 0.34, 180 * p.scale))
    }
    ctx.lineTo(side < 0 ? 0 : w, h * 0.2)
    ctx.closePath()
    ctx.fillStyle = theme.wall
    ctx.fill()
    ctx.fillStyle = theme.wallDark
    ctx.globalAlpha = 0.35
    ctx.fill()
    ctx.globalAlpha = 1
  }
  drawWall(-1)
  drawWall(1)

  for (let i = 0; i < 8; i++) {
    const depth = ((i * 7.5 - distance * 0.35) % 30 + 30) % 30
    if (depth < 1.2) continue
    const side = i % 2 === 0 ? -1 : 1
    const p = project(w, h, side * 1.7, depth)
    const s = p.scale * 70
    ctx.fillStyle = "#1d3328"
    ctx.beginPath()
    ctx.moveTo(p.x, p.y - s * 1.6)
    ctx.lineTo(p.x + s * 0.55, p.y)
    ctx.lineTo(p.x - s * 0.55, p.y)
    ctx.fill()
  }
}

function drawMotes(ctx: CanvasRenderingContext2D, w: number, h: number, distance: number): void {
  for (let i = 0; i < 16; i++) {
    const depth = ((i * 3.1 - distance * 0.55) % 26 + 26) % 26
    const lane = Math.sin(i * 9.2) * 1.3
    const p = project(w, h, lane, depth)
    ctx.fillStyle = `rgba(255, 244, 220, ${0.05 + p.scale * 0.25})`
    ctx.beginPath()
    ctx.arc(p.x, p.y - 30 * p.scale, 1.5 + p.scale * 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawFloor(ctx: CanvasRenderingContext2D, w: number, h: number, theme: Theme, distance: number): void {
  const farL = project(w, h, -1.75, 26)
  const farR = project(w, h, 1.75, 26)
  const nearL = project(w, h, -1.75, 0)
  const nearR = project(w, h, 1.75, 0)
  ctx.beginPath()
  ctx.moveTo(farL.x, farL.y)
  ctx.lineTo(farR.x, farR.y)
  ctx.lineTo(nearR.x, nearR.y)
  ctx.lineTo(nearL.x, nearL.y)
  ctx.closePath()
  const floor = ctx.createLinearGradient(0, farL.y, 0, h)
  floor.addColorStop(0, theme.floorA)
  floor.addColorStop(1, theme.floorB)
  ctx.fillStyle = floor
  ctx.fill()

  const spacing = 2.5
  const offset = distance % spacing
  for (let i = 0; i < 14; i++) {
    const d0 = i * spacing - offset
    if (d0 < 0.15) continue
    const d1 = d0 + 0.42
    stripe(ctx, w, h, -1.35, 1.35, d0, d1, i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)")
  }
  edgeLine(ctx, w, h, -1.55, theme.edge)
  edgeLine(ctx, w, h, 1.55, theme.edge)
}

function stripe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  laneL: number,
  laneR: number,
  d0: number,
  d1: number,
  color: string,
): void {
  const a = project(w, h, laneL, d0)
  const b = project(w, h, laneR, d0)
  const c = project(w, h, laneR, d1)
  const d = project(w, h, laneL, d1)
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.lineTo(d.x, d.y)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function edgeLine(ctx: CanvasRenderingContext2D, w: number, h: number, lane: number, color: string): void {
  ctx.beginPath()
  for (let i = 0; i <= 12; i++) {
    const p = project(w, h, lane, i * 2)
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  ctx.strokeStyle = color
  ctx.globalAlpha = 0.7
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.globalAlpha = 1
}

function drawCrescent(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = "#fff1cf"
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0.55, Math.PI * 1.72)
  ctx.arc(radius * 0.46, -radius * 0.1, radius * 0.8, Math.PI * 1.58, 0.72, true)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawGuide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lane: number,
  depthFar: number,
  safe: boolean,
  time: number,
): void {
  const depthNear = 0.5
  drawRibbon(ctx, w, h, lane, depthNear, Math.min(depthFar, 16), safe)
  drawLanding(ctx, w, h, lane, safe, time)
  const far = Math.min(depthFar - 0.8, 9)
  const slots = 5
  for (let i = 0; i < slots; i++) {
    const depth = 1.15 + i * 1.35
    if (depth >= far) break
    const p = project(w, h, lane, depth)
    const gap = laneGapAt(w, h, depth)
    const size = Math.max(7, gap * 0.28)
    drawChevron(ctx, p.x, p.y - size * 0.2, size, safe, time * 2.4 - i * 0.55)
  }
}

function drawLanding(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lane: number,
  safe: boolean,
  time: number,
): void {
  const p = project(w, h, lane, 0.9)
  const gap = laneGapAt(w, h, 0.9)
  const pulse = 0.55 + Math.sin(time * 6) * 0.45
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(1, 0.36)
  ctx.strokeStyle = safe ? "#d8f3c8" : "#ffe08a"
  ctx.globalAlpha = 0.45 + pulse * 0.4
  ctx.lineWidth = Math.max(3, gap * 0.035)
  ctx.beginPath()
  ctx.ellipse(0, 0, gap * 0.38, gap * 0.38, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = 0.12 + pulse * 0.1
  ctx.fillStyle = safe ? "#d8f3c8" : "#ffe08a"
  ctx.fill()
  ctx.restore()
}

function drawChevron(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  safe: boolean,
  phase: number,
): void {
  const wave = 0.45 + Math.sin(phase) * 0.4
  ctx.save()
  ctx.translate(x, y + Math.sin(phase) * size * 0.12)
  ctx.globalAlpha = 0.35 + wave * 0.55
  ctx.fillStyle = safe ? "#e7ffd4" : "#fff1c2"
  ctx.strokeStyle = safe ? "#2f6a32" : "#6b3a12"
  ctx.lineWidth = Math.max(2, size * 0.08)
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.moveTo(0, size * 0.42)
  ctx.lineTo(-size * 0.48, -size * 0.18)
  ctx.lineTo(-size * 0.16, -size * 0.18)
  ctx.lineTo(0, size * 0.08)
  ctx.lineTo(size * 0.16, -size * 0.18)
  ctx.lineTo(size * 0.48, -size * 0.18)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lane: number,
  depthNear: number,
  depthFar: number,
  safe: boolean,
): void {
  if (depthFar <= depthNear + 0.2) return
  const samples = 8
  ctx.beginPath()
  for (let i = 0; i <= samples; i++) {
    const depth = depthNear + ((depthFar - depthNear) * i) / samples
    const p = project(w, h, lane - 0.36, depth)
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  for (let i = samples; i >= 0; i--) {
    const depth = depthNear + ((depthFar - depthNear) * i) / samples
    const p = project(w, h, lane + 0.36, depth)
    ctx.lineTo(p.x, p.y)
  }
  ctx.closePath()
  ctx.fillStyle = safe ? "rgba(168, 214, 140, 0.34)" : "rgba(255, 208, 84, 0.42)"
  ctx.fill()
}

function drawSprites(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: LevelDef,
  run: Run,
  time: number,
): void {
  const sprites: { depth: number; paint: () => void }[] = []
  for (let i = 0; i < level.beats.length; i++) {
    const beat = level.beats[i]
    const depth = beat.z - run.distance
    if (depth < -0.15 || depth > 32) continue
    if (beat.kind === "block") {
      for (const lane of beat.lanes) {
        sprites.push({
          depth,
          paint: () => paintObstacle(ctx, w, h, beat.obstacle, lane, depth, time),
        })
      }
    } else {
      sprites.push({
        depth,
        paint: () => paintPickup(ctx, w, h, beat.kind, beat.lane, depth, time + beat.z),
      })
    }
  }
  sprites.sort((a, b) => b.depth - a.depth)
  for (const sprite of sprites) sprite.paint()
}

function paintObstacle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: ObstacleKind,
  lane: number,
  depth: number,
  time: number,
): void {
  const p = project(w, h, lane, depth)
  const gap = laneGapAt(w, h, depth)
  const footprint = Math.min(gap * 0.62, Math.min(w, h) * 0.26)
  const scale = Math.max(0.04, footprint / 72)
  const lift = footprint * 0.95
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(scale, scale * 0.38)
  ctx.fillStyle = "rgba(12, 8, 6, 0.3)"
  ctx.beginPath()
  ctx.ellipse(0, 0, 24, 10, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.translate(p.x, p.y - lift)
  ctx.scale(scale, scale)
  ctx.shadowColor = "rgba(8, 6, 4, 0.4)"
  ctx.shadowBlur = 10
  OBSTACLES[kind](ctx, time)
  ctx.restore()
}

function paintPickup(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: "cheese" | "life",
  lane: number,
  depth: number,
  time: number,
): void {
  const p = project(w, h, lane, depth)
  const gap = laneGapAt(w, h, depth)
  const bob = Math.sin(time * 4) * 8 * p.scale
  const scale = (gap * (kind === "cheese" ? 0.46 : 0.4)) / 48
  ctx.save()
  ctx.translate(p.x, p.y + bob)
  ctx.scale(scale, scale)
  ctx.fillStyle = "rgba(20, 10, 8, 0.25)"
  ctx.beginPath()
  ctx.ellipse(0, 8, 18, 6, 0, 0, Math.PI * 2)
  ctx.fill()
  if (kind === "cheese") drawCheese(ctx, time)
  else drawBeater(ctx, time)
  ctx.restore()
}

const OBSTACLES: Record<ObstacleKind, (ctx: CanvasRenderingContext2D, time: number) => void> = {
  fan: drawFan,
  wire: drawWire,
  pipe: drawPipe,
  sign: drawSign,
  laundry: drawLaundry,
  bird: drawBird,
  heli: drawHeli,
  rock: drawRock,
  branch: drawBranch,
  bat: drawBat,
}

function drawFan(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.fillStyle = "#143e3a"
  ctx.beginPath()
  ctx.arc(0, 0, 32, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = "#e7fff6"
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.fillStyle = "#7dcec0"
  const angle = time * 8
  for (let i = 0; i < 3; i++) {
    ctx.save()
    ctx.rotate(angle + (i * Math.PI * 2) / 3)
    ctx.beginPath()
    ctx.ellipse(15, 0, 16, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = "#f2d48a"
  ctx.beginPath()
  ctx.arc(0, 0, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = "#2a160e"
  ctx.lineWidth = 2
  ctx.stroke()
}

function drawWire(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.strokeStyle = "#c9d4cf"
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-36, -28)
  ctx.lineTo(36, -28)
  ctx.stroke()
  ctx.strokeStyle = "#ffe38a"
  ctx.lineWidth = 4
  ctx.beginPath()
  const flick = Math.sin(time * 36) * 5
  ctx.moveTo(0, -28)
  ctx.lineTo(-10, -8)
  ctx.lineTo(10 + flick, 8)
  ctx.lineTo(-6, 24)
  ctx.lineTo(flick, 40)
  ctx.stroke()
  ctx.fillStyle = "#fff6c2"
  ctx.beginPath()
  ctx.arc(flick, 40, 6, 0, Math.PI * 2)
  ctx.fill()
}

function drawPipe(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#1f6e5c"
  round(ctx, -15, -52, 30, 62, 12)
  ctx.fill()
  ctx.strokeStyle = "#0c2e28"
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = "#8fd0b4"
  ctx.fillRect(-15, -44, 30, 6)
  ctx.fillStyle = "#0c2e28"
  ctx.fillRect(-15, -24, 30, 5)
  ctx.fillRect(-15, -6, 30, 5)
  ctx.fillStyle = "#2f8f78"
  ctx.beginPath()
  ctx.ellipse(0, 12, 18, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = "#0c2e28"
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = "#0c2e28"
  ctx.beginPath()
  ctx.ellipse(0, 12, 9, 3.4, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawSign(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#5c4632"
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(0, 42)
  ctx.lineTo(0, -8)
  ctx.stroke()
  ctx.fillStyle = "#f4e2c0"
  round(ctx, -32, -40, 64, 36, 6)
  ctx.fill()
  ctx.strokeStyle = "#6b3a22"
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = "#f0a202"
  ctx.beginPath()
  ctx.moveTo(-8, -30)
  ctx.lineTo(10, -22)
  ctx.lineTo(-4, -14)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = "#fff3d0"
  ctx.beginPath()
  ctx.arc(-2, -24, 3, 0, Math.PI * 2)
  ctx.arc(4, -20, 2.2, 0, Math.PI * 2)
  ctx.fill()
}

function drawLaundry(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.strokeStyle = "#efe6d6"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-40, -30)
  ctx.quadraticCurveTo(0, -18 + Math.sin(time * 3) * 3, 40, -30)
  ctx.stroke()
  const swing = Math.sin(time * 4) * 4
  ctx.fillStyle = "#f25c54"
  round(ctx, -28, -28 + swing, 22, 26, 4)
  ctx.fill()
  ctx.fillStyle = "#4ea0c8"
  round(ctx, 6, -24 + swing, 12, 22, 6)
  ctx.fill()
}

function drawBird(ctx: CanvasRenderingContext2D, time: number): void {
  const flap = Math.sin(time * 11) * 14
  ctx.fillStyle = "#f7f3ea"
  ctx.strokeStyle = "#2a160e"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-34, flap * 0.3)
  ctx.quadraticCurveTo(-16, -22 - flap, 0, -2)
  ctx.quadraticCurveTo(16, -22 - flap, 34, flap * 0.3)
  ctx.quadraticCurveTo(12, 8, 0, -2)
  ctx.quadraticCurveTo(-12, 8, -34, flap * 0.3)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = "#f0a202"
  ctx.beginPath()
  ctx.moveTo(0, -6)
  ctx.lineTo(10, -1)
  ctx.lineTo(0, 4)
  ctx.fill()
}

function drawHeli(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.strokeStyle = "#2a160e"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-34, -18)
  ctx.lineTo(34, -18 + Math.sin(time * 40) * 2)
  ctx.stroke()
  ctx.fillStyle = "#f25c54"
  ctx.beginPath()
  ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-20, 0)
  ctx.lineTo(-38, 8)
  ctx.lineTo(-20, 6)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = "#9fd8ef"
  ctx.fillRect(4, -8, 12, 8)
}

function drawRock(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#8d7568"
  ctx.strokeStyle = "#2a160e"
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-36, 18)
  ctx.lineTo(-28, -20)
  ctx.lineTo(-6, -36)
  ctx.lineTo(22, -18)
  ctx.lineTo(38, 16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = "#efe6dc"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-10, -8)
  ctx.lineTo(4, 10)
  ctx.moveTo(12, -16)
  ctx.lineTo(18, -2)
  ctx.stroke()
}

function drawBranch(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.strokeStyle = "#6b3e24"
  ctx.lineWidth = 8
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(-42, 10)
  ctx.quadraticCurveTo(-10, -30, 36, -6 + Math.sin(time * 2) * 3)
  ctx.stroke()
  ctx.fillStyle = "#2f6b45"
  for (const [x, y] of [
    [-20, -8],
    [0, -18],
    [22, -8],
    [8, 0],
  ] as const) {
    ctx.beginPath()
    ctx.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawBat(ctx: CanvasRenderingContext2D, time: number): void {
  const flap = Math.sin(time * 12) * 0.4
  ctx.fillStyle = "#2a2140"
  ctx.strokeStyle = "#120c18"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(-20, -28 - flap * 20, -40, 8 * flap)
  ctx.quadraticCurveTo(-18, 6, 0, 4)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(20, -28 - flap * 20, 40, 8 * flap)
  ctx.quadraticCurveTo(18, 6, 0, 4)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = "#f0a202"
  ctx.beginPath()
  ctx.arc(-4, -2, 2, 0, Math.PI * 2)
  ctx.arc(4, -2, 2, 0, Math.PI * 2)
  ctx.fill()
}

function drawCheese(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save()
  ctx.rotate(Math.sin(time) * 0.15)
  ctx.strokeStyle = "#f08a14"
  ctx.lineWidth = 14
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.arc(0, 4, 16, 0.35, Math.PI * 1.65)
  ctx.stroke()
  ctx.strokeStyle = "#ffe08a"
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 2, 16, 0.55, 1.3)
  ctx.stroke()
  ctx.restore()
}

function drawBeater(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save()
  ctx.rotate(-0.35 + Math.sin(time * 2) * 0.06)
  ctx.strokeStyle = "#6b3a22"
  ctx.lineWidth = 6
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(0, 30)
  ctx.lineTo(0, 2)
  ctx.stroke()
  ctx.strokeStyle = "#e2b56a"
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, 28)
  ctx.lineTo(0, 6)
  ctx.stroke()
  ctx.fillStyle = "#f3d7a4"
  ctx.strokeStyle = "#6b3a22"
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.ellipse(0, -16, 16, 20, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = "#a8743a"
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.ellipse(0, -16, 9, 12, 0, 0, Math.PI * 2)
  ctx.moveTo(-12, -16)
  ctx.lineTo(12, -16)
  ctx.moveTo(0, -34)
  ctx.lineTo(0, 2)
  ctx.stroke()
  ctx.restore()
}

function drawChest(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: LevelDef,
  run: Run,
  time: number,
): void {
  const depth = level.length - 9 - run.distance
  if (depth > 30 || depth < -0.4) return
  const p = project(w, h, 0, Math.max(0.15, depth))
  const scale = Math.max(0.15, p.scale * 2.4)
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(scale, scale)
  ctx.fillStyle = `rgba(255, 210, 120, ${0.25 + Math.sin(time * 4) * 0.08})`
  ctx.beginPath()
  ctx.arc(0, -10, 46, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#e0a22a"
  round(ctx, -28, -24, 56, 36, 6)
  ctx.fill()
  ctx.fillStyle = "#f6d56a"
  round(ctx, -28, -32, 56, 16, 8)
  ctx.fill()
  ctx.fillStyle = "#6b3a22"
  ctx.fillRect(-4, -18, 8, 14)
  ctx.restore()
}

function drawCarpet(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  run: Run,
  time: number,
  expression: Expression,
  reduced: boolean,
): void {
  const meet = project(w, h, run.playerX, HIT_DEPTH)
  const gap = laneGapAt(w, h, HIT_DEPTH)
  const scale = (gap * 0.96) / 210
  const bob = reduced ? 0 : Math.sin(time * 7) * 5
  const blink = run.invincible > 0 && Math.sin(time * 28) > 0
  ctx.save()
  ctx.translate(meet.x, meet.y - h * 0.02 + bob)
  ctx.rotate(Math.max(-0.28, Math.min(0.28, -run.lean * 0.9)))
  if (run.crashTime > 0) {
    const spin = (1 - run.crashTime / CRASH_FREEZE) * 7
    ctx.rotate(spin)
    ctx.translate(0, Math.sin(spin) * 16)
  }
  ctx.scale(scale, scale)
  if (blink) ctx.globalAlpha = 0.45

  ctx.fillStyle = "rgba(20, 10, 8, 0.28)"
  ctx.beginPath()
  ctx.ellipse(0, 36, 90, 16, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = "#f0d7a2"
  for (let i = -6; i <= 6; i++) {
    const x = i * 16
    ctx.beginPath()
    ctx.moveTo(x - 6, 22)
    ctx.lineTo(x + 6, 22)
    ctx.lineTo(x + Math.sin(time * 9 + i) * 2, 40)
    ctx.fill()
  }

  ctx.fillStyle = "#9d2c2c"
  round(ctx, -102, -18, 204, 46, 18)
  ctx.fill()
  ctx.strokeStyle = "#f2d48a"
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = "#f2d48a"
  for (let i = -2; i <= 2; i++) {
    ctx.save()
    ctx.translate(i * 34, 4)
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-7, -7, 14, 14)
    ctx.restore()
  }

  drawMouse(ctx, "rummel", expression, time, -38, -8)
  drawMouse(ctx, "rabalder", expression, time, 36, -14)
  ctx.restore()
}

function drawMouse(
  ctx: CanvasRenderingContext2D,
  kind: "rummel" | "rabalder",
  expression: Expression,
  time: number,
  x: number,
  y: number,
): void {
  const rummel = kind === "rummel"
  ctx.save()
  ctx.translate(x, y)
  const fur = rummel ? "#e7b56a" : "#c48a5a"
  const tail = rummel ? "#c4924e" : "#8d6244"
  ctx.strokeStyle = tail
  ctx.lineWidth = 4
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.moveTo(-6, 12)
  ctx.quadraticCurveTo(-28, 18 + Math.sin(time * 5 + x) * 3, -24, 0)
  ctx.stroke()

  ctx.fillStyle = fur
  ellipse(ctx, 0, 10, rummel ? 16 : 18, rummel ? 13 : 15)
  ctx.fill()
  ctx.fillStyle = "#ffe7c2"
  ellipse(ctx, 2, 14, 8, 7)
  ctx.fill()

  ctx.fillStyle = fur
  ellipse(ctx, -12, -16, 7, 8)
  ctx.fill()
  ellipse(ctx, 12, -16, 7, 8)
  ctx.fill()
  ctx.fillStyle = "#f3b7b0"
  ellipse(ctx, -12, -16, 3.6, 4.2)
  ctx.fill()
  ellipse(ctx, 12, -16, 3.6, 4.2)
  ctx.fill()

  ctx.fillStyle = fur
  ellipse(ctx, 0, -6, 15, 13)
  ctx.fill()

  if (rummel) {
    ctx.fillStyle = "#1f7a78"
    ctx.beginPath()
    ctx.ellipse(0, -14, 16, 8, 0, Math.PI, 0)
    ctx.fill()
    ctx.fillRect(-16, -16, 32, 5)
    ctx.fillStyle = "#f2d48a"
    ctx.beginPath()
    ctx.arc(0, -15, 3, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.fillStyle = "#8d5a3a"
    ctx.beginPath()
    ctx.moveTo(-4, -16)
    ctx.quadraticCurveTo(2, -32, 8, -14)
    ctx.fill()
    ctx.fillStyle = "#d23a2e"
    ctx.fillRect(-14, 0, 26, 6)
    ctx.beginPath()
    const wave = Math.sin(time * 8) * 5
    ctx.moveTo(10, 4)
    ctx.quadraticCurveTo(26, 12 + wave, 18, 24 + wave)
    ctx.lineTo(12, 16)
    ctx.fill()
  }

  ctx.strokeStyle = "#6b3a32"
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-16, -4)
  ctx.lineTo(-24, -6)
  ctx.moveTo(-16, -1)
  ctx.lineTo(-24, -1)
  ctx.moveTo(16, -4)
  ctx.lineTo(24, -6)
  ctx.moveTo(16, -1)
  ctx.lineTo(24, -1)
  ctx.stroke()

  if (expression === "crash") {
    ctx.strokeStyle = "#2a160e"
    ctx.lineWidth = 2
    for (const ex of [-6, 6]) {
      ctx.beginPath()
      ctx.moveTo(ex - 3, -8)
      ctx.lineTo(ex + 3, -2)
      ctx.moveTo(ex + 3, -8)
      ctx.lineTo(ex - 3, -2)
      ctx.stroke()
    }
  } else if (expression === "happy") {
    ctx.strokeStyle = "#2a160e"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(-6, -6, 3.2, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(6, -6, 3.2, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  } else {
    const wide = expression === "wow" ? 4.4 : 3.1
    ctx.fillStyle = "#2a160e"
    ellipse(ctx, -6, -6, wide, wide + (expression === "wow" ? 0.8 : 0))
    ctx.fill()
    ellipse(ctx, 6, -6, wide, wide + (expression === "wow" ? 0.8 : 0))
    ctx.fill()
    ctx.fillStyle = "#fff"
    ellipse(ctx, -5, -7, 1.2, 1.2)
    ctx.fill()
    ellipse(ctx, 7, -7, 1.2, 1.2)
    ctx.fill()
  }

  ctx.fillStyle = "#c45b6a"
  ellipse(ctx, 0, -1, 3.3, 2.4)
  ctx.fill()

  ctx.strokeStyle = "#6b3a32"
  ctx.lineWidth = 1.6
  ctx.beginPath()
  if (expression === "wow") ctx.ellipse(0, 4, 3, 3.5, 0, 0, Math.PI * 2)
  else if (expression === "happy") ctx.arc(0, 2, 6, 0.15 * Math.PI, 0.85 * Math.PI)
  else if (expression === "crash") ctx.arc(0, 7, 5, 1.15 * Math.PI, 1.85 * Math.PI)
  else ctx.arc(0, 2, 5, 0.2 * Math.PI, 0.8 * Math.PI)
  ctx.stroke()

  ctx.fillStyle = rummel ? "#f0c48a" : "#d7a27a"
  ellipse(ctx, -10, 22, 5, 3.4)
  ctx.fill()
  ellipse(ctx, 9, 22, 5, 3.4)
  ctx.fill()
  ctx.restore()
}

function drawHint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hint: -1 | 0 | 1,
  safe: boolean,
  copy: SceneCopy,
  time: number,
): void {
  const pulse = 0.55 + Math.sin(time * 8) * 0.45
  const compact = h < 520 || w < 640
  if (hint === 0) {
    drawBanner(ctx, w, h * 0.72, safe ? copy.good : copy.release, 0.85, safe ? "#d8f3c8" : "#ffe08a")
    return
  }
  const panelW = compact ? 84 : 108
  const panelH = compact ? 100 : 136
  const x = hint < 0 ? 12 : w - panelW - 12
  const reservedBottom = compact ? 168 : 210
  const y = Math.min(Math.max(68, h * (compact ? 0.2 : 0.28)), h - reservedBottom - panelH)
  ctx.save()
  ctx.globalAlpha = 0.82 + pulse * 0.18
  ctx.fillStyle = safe ? "#d8f3c8" : "#ffd15a"
  round(ctx, x, y, panelW, panelH, 18)
  ctx.fill()
  ctx.fillStyle = "#3a2208"
  ctx.beginPath()
  const mid = x + panelW / 2
  const tip = hint < 0 ? x + 16 : x + panelW - 16
  const back = hint < 0 ? x + panelW - 18 : x + 18
  ctx.moveTo(tip, y + (compact ? 36 : 48))
  ctx.lineTo(back, y + (compact ? 18 : 24))
  ctx.lineTo(back, y + (compact ? 54 : 72))
  ctx.closePath()
  ctx.fill()
  ctx.font = `700 ${compact ? 13 : 16}px ${DISPLAY}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(hint < 0 ? copy.left : copy.right, mid, y + panelH - (compact ? 36 : 46))
  ctx.font = `700 ${compact ? 11 : 13}px ${DISPLAY}`
  ctx.fillText(safe ? copy.good : copy.hold, mid, y + panelH - (compact ? 18 : 24))
  ctx.restore()
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  alpha: number,
  color = "#fff6ea",
): void {
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  ctx.fillStyle = color
  ctx.strokeStyle = "#2a160e"
  ctx.lineWidth = 8
  ctx.lineJoin = "round"
  ctx.font = `700 ${Math.min(w * 0.16, 92)}px ${DISPLAY}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.strokeText(text, w / 2, h * 0.42)
  ctx.fillText(text, w / 2, h * 0.42)
  ctx.restore()
}

function drawCrashWord(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, progress: number): void {
  ctx.save()
  ctx.translate(w / 2, h * 0.4)
  ctx.rotate(-0.08 + progress * 0.16)
  const scale = 0.7 + Math.min(1, progress * 2) * 0.4
  ctx.scale(scale, scale)
  ctx.font = `700 84px ${DISPLAY}`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.lineWidth = 10
  ctx.strokeStyle = "#2a160e"
  ctx.fillStyle = "#ffe08a"
  ctx.strokeText(text, 0, 0)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const particle of particles) {
    const alpha = Math.max(0, particle.life / particle.max)
    ctx.save()
    ctx.globalAlpha = alpha
    if (particle.text) {
      ctx.fillStyle = particle.color
      ctx.font = `700 28px ${DISPLAY}`
      ctx.textAlign = "center"
      ctx.fillText(particle.text, particle.x, particle.y)
    } else {
      ctx.fillStyle = particle.color
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72)
  vignette.addColorStop(0, "rgba(0,0,0,0)")
  vignette.addColorStop(1, "rgba(0,0,0,0.28)")
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath()
  ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), 0, 0, Math.PI * 2)
}

function round(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}
