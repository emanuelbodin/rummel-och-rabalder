import { describe, expect, it } from "vitest"
import { LEVELS } from "./levels.ts"
import {
  START_LIVES,
  bankScore,
  collectsPickup,
  createRun,
  hitsObstacle,
  nextThreat,
  stepRun,
  type Lane,
  type LevelDef,
  type Run,
} from "./rules.ts"

function play(level: LevelDef, auto: boolean): Run {
  const run = createRun(START_LIVES, 0, 0, level.beats.length, 0)
  for (let frame = 0; frame < 40000 && run.over === "playing"; frame++) {
    stepRun(run, level, 1 / 60, { left: false, right: false }, auto)
  }
  return run
}

describe("carpet rules", () => {
  it("treats a committed lane as safe and the blocked lane as a hit", () => {
    expect(hitsObstacle(0, [-1, 0])).toBe(true)
    expect(hitsObstacle(1, [-1, 0])).toBe(false)
    expect(hitsObstacle(-1, [0, 1])).toBe(false)
    expect(hitsObstacle(0, [-1, 1])).toBe(false)
    expect(hitsObstacle(0.9, [-1, 1])).toBe(true)
    expect(collectsPickup(0.2, 0)).toBe(true)
    expect(collectsPickup(1, -1)).toBe(false)
  })

  it("scores cheese during the run and lives only when the gold is home", () => {
    expect(bankScore(4, 0, 2, false)).toBe(400)
    expect(bankScore(4, 300, 2, true)).toBe(400 + 300 + 400)
  })

  it("gives every hint a clear lane", () => {
    for (const level of LEVELS) {
      for (const beat of level.beats) {
        if (beat.kind !== "block") continue
        expect(beat.lanes.includes(beat.hint)).toBe(false)
        expect(hitsObstacle(beat.hint, beat.lanes)).toBe(false)
        for (const lane of beat.lanes) expect(hitsObstacle(lane, beat.lanes)).toBe(true)
      }
    }
  })

  it("lets a careful pilot finish every stage with every ostbåge", () => {
    for (const level of LEVELS) {
      const cheeses = level.beats.filter((beat) => beat.kind === "cheese").length
      const lives = level.beats.filter((beat) => beat.kind === "life").length
      const run = play(level, true)
      expect(run.over, level.id).toBe("cleared")
      expect(run.cheese, level.id).toBe(cheeses)
      expect(run.lives, level.id).toBe(START_LIVES + lives)
    }
  })

  it("crashes a carpet that never leaves the middle", () => {
    const run = play(LEVELS[0], false)
    expect(run.over).toBe("dead")
    expect(run.lives).toBe(0)
  })

  it("gives the vents a long gap and keeps the ravine tighter", () => {
    const gap = (level: LevelDef) => {
      const zs = level.beats.filter((beat) => beat.kind === "block").map((beat) => beat.z)
      let min = Number.POSITIVE_INFINITY
      for (let i = 1; i < zs.length; i++) min = Math.min(min, zs[i] - zs[i - 1])
      return min / level.speed
    }
    expect(gap(LEVELS[0])).toBeGreaterThan(2.3)
    expect(LEVELS[0].reach).toBeLessThan(LEVELS[1].reach)
    expect(LEVELS[0].slide).toBeGreaterThan(LEVELS[1].slide)
    expect(gap(LEVELS[2])).toBeGreaterThan(1)
    expect(gap(LEVELS[2])).toBeLessThan(gap(LEVELS[0]))
  })

  it("lets a slightly late pilot finish the vents with most lives left", () => {
    const run = playDelayed(LEVELS[0], 0.85)
    expect(run.over).toBe("cleared")
    expect(run.lives).toBeGreaterThanOrEqual(START_LIVES - 1)
  })

  it("lets a careful pilot finish the city and the ravine", () => {
    for (const level of [LEVELS[1], LEVELS[2]]) {
      const run = playDelayed(level, 0.4)
      expect(run.over, level.id).toBe("cleared")
      expect(run.lives, level.id).toBeGreaterThanOrEqual(2)
    }
  })
})

function playDelayed(level: LevelDef, delay: number): Run {
  const run = createRun(START_LIVES, 0, 0, level.beats.length, 0)
  let held: Lane = 0
  let pending: Lane = 0
  let timer = 0
  for (let frame = 0; frame < 40000 && run.over === "playing"; frame++) {
    const threat = nextThreat(level, run)
    const hint: Lane =
      threat && threat.depth <= level.warning && run.crashTime <= 0 && run.intro <= 0 ? threat.beat.hint : 0
    if (hint !== pending) {
      pending = hint
      timer = delay
    }
    if (timer > 0) timer = Math.max(0, timer - 1 / 60)
    else held = pending
    stepRun(run, level, 1 / 60, { left: held === -1, right: held === 1 }, false)
  }
  return run
}
