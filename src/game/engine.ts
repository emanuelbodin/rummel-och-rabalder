import { audio } from "./audio.ts"
import { project, renderFrame, type Particle, type SceneCopy } from "./draw.ts"
import {
  createRun,
  nextThreat,
  runningScore,
  stepRun,
  type LevelDef,
  type Run,
} from "./rules.ts"

export type Hud = {
  score: number
  lives: number
  cheese: number
  progress: number
  hint: -1 | 0 | 1 | null
  intro: number
  crashed: boolean
  dodged: number
}

export type RunResult = {
  lives: number
  cheese: number
  bonus: number
}

type EngineOptions = {
  level: LevelDef
  lives: number
  cheese: number
  bonus: number
  demo: boolean
  reduced: boolean
  getInput: () => { left: boolean; right: boolean }
  isPaused: () => boolean
  getCopy: () => SceneCopy
  onHud: (hud: Hud) => void
  onClear: (result: RunResult) => void
  onDead: (result: RunResult) => void
}

export function startEngine(canvas: HTMLCanvasElement, options: EngineOptions): () => void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return () => {}

  let run = createRun(
    options.lives,
    options.cheese,
    options.bonus,
    options.level.beats.length,
    options.demo ? 0 : 2.4,
  )
  const particles: Particle[] = []
  const view = { w: 1, h: 1, dpr: 1 }
  let raf = 0
  let stopped = false
  let last = performance.now()
  let clock = 0
  let warned = -1
  let reported = false
  let hudKey = ""

  if (!options.demo) audio.startMusic(options.level.id)

  const resize = () => {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    view.w = Math.max(1, rect.width)
    view.h = Math.max(1, rect.height)
    view.dpr = dpr
    const width = Math.floor(view.w * dpr)
    const height = Math.floor(view.h * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
  }

  const frame = (now: number) => {
    if (stopped) return
    const dt = Math.min(0.034, (now - last) / 1000)
    last = now
    const paused = options.isPaused()
    if (!paused) {
      clock += dt
      const before = run.target
      stepRun(run, options.level, dt, options.getInput(), options.demo)
      if (!options.demo && run.target !== before) audio.whoosh()
      react(run, options, particles, view)
      warned = noteWarning(run, options, warned)
      ageParticles(particles, dt)
      if (!options.demo) audio.tick()
      finishOrLoop()
    }
    publishHud()
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    renderFrame(ctx, view.w, view.h, options.level, run, clock, particles, options.getCopy(), options.reduced)
    raf = requestAnimationFrame(frame)
  }

  const finishOrLoop = () => {
    if (options.demo) {
      if (run.over !== "playing") {
        run = createRun(options.lives, 0, 0, options.level.beats.length, 0)
        warned = -1
      }
      return
    }
    if (reported) return
    if (run.over === "cleared") {
      reported = true
      audio.win()
      options.onClear(resultOf(run))
    } else if (run.over === "dead" && run.crashTime <= 0) {
      reported = true
      audio.stopMusic()
      options.onDead(resultOf(run))
    }
  }

  const publishHud = () => {
    const threat = nextThreat(options.level, run)
    const hint =
      threat && threat.depth <= options.level.warning && run.crashTime <= 0 && run.intro <= 0
        ? threat.beat.hint
        : null
    const hud: Hud = {
      score: runningScore(run.cheese, run.bonus),
      lives: run.lives,
      cheese: run.cheese,
      progress: Math.max(0, Math.min(1, run.distance / options.level.length)),
      hint,
      intro: Math.ceil(run.intro),
      crashed: run.crashTime > 0,
      dodged: run.dodged,
    }
    const key = `${hud.score}|${hud.lives}|${hud.cheese}|${hud.hint}|${hud.intro}|${hud.crashed}|${hud.dodged}|${Math.round(hud.progress * 100)}`
    if (key === hudKey) return
    hudKey = key
    options.onHud(hud)
  }

  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  raf = requestAnimationFrame(frame)

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    observer.disconnect()
    audio.stopMusic()
  }
}

function resultOf(run: Run): RunResult {
  return { lives: run.lives, cheese: run.cheese, bonus: run.bonus }
}

function noteWarning(run: Run, options: EngineOptions, warned: number): number {
  const threat = nextThreat(options.level, run)
  if (!threat || threat.depth > options.level.warning || run.intro > 0) return run.intro > 0 ? warned : -1
  if (threat.index !== warned && !options.demo) audio.warn()
  return threat.index
}

function react(
  run: Run,
  options: EngineOptions,
  particles: Particle[],
  view: { w: number; h: number },
): void {
  if (run.event === "cheese" || run.event === "life") {
    const at = project(view.w, view.h, run.playerX, 0.4)
    burst(
      particles,
      at.x,
      at.y - 30,
      run.event === "cheese" ? "#ffd15a" : "#d8f3c8",
      run.event === "cheese" ? "+100" : "+1",
    )
    if (!options.demo) {
      if (run.event === "cheese") audio.cheese()
      else audio.life()
    }
  } else if (run.event === "crash" && !options.demo) {
    audio.crash()
  }
}

function burst(particles: Particle[], x: number, y: number, color: string, text: string): void {
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12
    const speed = 50 + (i % 4) * 24
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0.55,
      max: 0.55,
      color,
      size: 3 + (i % 3),
    })
  }
  particles.push({
    x,
    y: y - 8,
    vx: 0,
    vy: -36,
    life: 0.7,
    max: 0.7,
    color,
    size: 0,
    text,
  })
}

function ageParticles(particles: Particle[], dt: number): void {
  let write = 0
  for (const particle of particles) {
    particle.life -= dt
    if (particle.life <= 0) continue
    particle.x += particle.vx * dt
    particle.y += particle.vy * dt
    particle.vy += 30 * dt
    particles[write] = particle
    write += 1
  }
  particles.length = write
}
