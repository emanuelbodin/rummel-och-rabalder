export const HIT_DEPTH = 0.34
export const PICKUP_DEPTH = 0.62
export const SLIDE_SPEED = 5.2
export const PLAYER_HALF = 0.26
export const OBSTACLE_HALF = 0.4
export const PICKUP_REACH = 0.72
export const CHEESE_POINTS = 100
export const LIFE_BONUS = 200
export const SPARE_LIFE_POINTS = 300
export const START_LIVES = 3
export const MAX_LIVES = 6
export const CRASH_FREEZE = 1.05
export const INVINCIBLE_TIME = 1.35

export type Lane = -1 | 0 | 1

export type ObstacleKind =
  | "fan"
  | "wire"
  | "pipe"
  | "sign"
  | "laundry"
  | "bird"
  | "heli"
  | "rock"
  | "branch"
  | "bat"

export type BlockBeat = {
  kind: "block"
  z: number
  lanes: Lane[]
  obstacle: ObstacleKind
  hint: Lane
}

export type PickupBeat = {
  kind: "cheese" | "life"
  z: number
  lane: Lane
}

export type Beat = BlockBeat | PickupBeat

export type LevelId = "vents" | "city" | "ravine"

export type LevelDef = {
  id: LevelId
  speed: number
  warning: number
  /** How fast the carpet slides between lanes. The first stage is quicker to catch. */
  slide: number
  /** Distance at which a blocked lane still counts as a hit. Smaller means a wider safe lane. */
  reach: number
  length: number
  beats: Beat[]
}

export type RunEvent = "cheese" | "life" | "crash" | "clear" | null

export type Run = {
  distance: number
  playerX: number
  prevX: number
  target: Lane
  lean: number
  lives: number
  cheese: number
  bonus: number
  resolved: boolean[]
  crashTime: number
  invincible: number
  intro: number
  goFlash: number
  cheer: number
  dodged: number
  over: "playing" | "dead" | "cleared"
  event: RunEvent
}

export type SteerInput = {
  left: boolean
  right: boolean
}

export const HIT_REACH = PLAYER_HALF + OBSTACLE_HALF

export function hitsObstacle(playerX: number, lanes: readonly Lane[], reach = HIT_REACH): boolean {
  return lanes.some((lane) => Math.abs(playerX - lane) < reach)
}

export function collectsPickup(playerX: number, lane: Lane): boolean {
  return Math.abs(playerX - lane) < PICKUP_REACH
}

export function committed(playerX: number, hint: Lane): boolean {
  return Math.abs(playerX - hint) < 0.32
}

export function runningScore(cheese: number, bonus: number): number {
  return cheese * CHEESE_POINTS + bonus
}

export function bankScore(cheese: number, bonus: number, lives: number, finished: boolean): number {
  return runningScore(cheese, bonus) + (finished ? Math.max(0, lives) * LIFE_BONUS : 0)
}

export function createRun(
  lives: number,
  cheese: number,
  bonus: number,
  beatCount: number,
  intro: number,
): Run {
  return {
    distance: 0,
    playerX: 0,
    prevX: 0,
    target: 0,
    lean: 0,
    lives,
    cheese,
    bonus,
    resolved: Array.from({ length: beatCount }, () => false),
    crashTime: 0,
    invincible: 0,
    intro,
    goFlash: 0,
    cheer: 0,
    dodged: 0,
    over: "playing",
    event: null,
  }
}

export function nextThreat(
  level: LevelDef,
  run: Run,
): { index: number; beat: BlockBeat; depth: number } | null {
  let best: { index: number; beat: BlockBeat; depth: number } | null = null
  for (let i = 0; i < level.beats.length; i++) {
    if (run.resolved[i]) continue
    const beat = level.beats[i]
    if (beat.kind !== "block") continue
    const depth = beat.z - run.distance
    if (depth <= HIT_DEPTH) continue
    if (!best || depth < best.depth) best = { index: i, beat, depth }
  }
  return best
}

export function desiredLane(level: LevelDef, run: Run): Lane {
  const threat = nextThreat(level, run)
  if (!threat || threat.depth > level.warning) return 0
  return threat.beat.hint
}

function steerLane(auto: boolean, level: LevelDef, run: Run, input: SteerInput): Lane {
  if (auto) return desiredLane(level, run)
  if (input.left === input.right) return 0
  return input.left ? -1 : 1
}

export function stepRun(
  run: Run,
  level: LevelDef,
  dt: number,
  input: SteerInput,
  auto: boolean,
): void {
  run.event = null
  if (run.over !== "playing") {
    if (run.crashTime > 0) run.crashTime = Math.max(0, run.crashTime - dt)
    return
  }

  if (run.crashTime > 0) {
    run.crashTime = Math.max(0, run.crashTime - dt)
    if (run.crashTime === 0) run.invincible = INVINCIBLE_TIME
    return
  }

  const steer = steerLane(auto, level, run, input)
  run.target = steer
  const delta = steer - run.playerX
  const maxStep = level.slide * dt
  if (Math.abs(delta) <= maxStep) run.playerX = steer
  else run.playerX += Math.sign(delta) * maxStep

  run.lean = run.lean * 0.78 + (run.playerX - run.prevX) * 10
  run.prevX = run.playerX
  if (run.cheer > 0) run.cheer = Math.max(0, run.cheer - dt)

  if (run.intro > 0) {
    run.intro = Math.max(0, run.intro - dt)
    if (run.intro === 0) run.goFlash = 0.7
    return
  }

  if (run.goFlash > 0) run.goFlash = Math.max(0, run.goFlash - dt)
  if (run.invincible > 0) run.invincible = Math.max(0, run.invincible - dt)

  run.distance += level.speed * dt

  for (let i = 0; i < level.beats.length; i++) {
    if (run.resolved[i]) continue
    const beat = level.beats[i]
    const depth = beat.z - run.distance
    if (beat.kind === "block") {
      if (depth > HIT_DEPTH) continue
      run.resolved[i] = true
      if (run.invincible <= 0 && hitsObstacle(run.playerX, beat.lanes, level.reach)) {
        run.lives -= 1
        run.crashTime = CRASH_FREEZE
        run.cheer = 0
        run.event = "crash"
        if (run.lives <= 0) run.over = "dead"
        break
      }
      run.dodged += 1
      continue
    }

    if (depth > PICKUP_DEPTH) continue
    run.resolved[i] = true
    if (!collectsPickup(run.playerX, beat.lane)) continue
    run.cheer = beat.kind === "life" ? 0.7 : 0.5
    if (beat.kind === "cheese") {
      run.cheese += 1
      run.event = "cheese"
    } else if (run.lives >= MAX_LIVES) {
      run.bonus += SPARE_LIFE_POINTS
      run.event = "life"
    } else {
      run.lives += 1
      run.event = "life"
    }
  }

  if (run.over === "playing" && run.crashTime <= 0 && run.distance >= level.length) {
    run.over = "cleared"
    run.event = "clear"
  }
}
