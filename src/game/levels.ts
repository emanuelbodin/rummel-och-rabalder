import { HIT_REACH, SLIDE_SPEED, type Beat, type Lane, type LevelDef, type ObstacleKind } from "./rules.ts"

function force(z: number, hint: -1 | 1, obstacle: ObstacleKind): Beat {
  return {
    kind: "block",
    z,
    hint,
    obstacle,
    lanes: hint === 1 ? [-1, 0] : [0, 1],
  }
}

function centerGate(z: number, obstacle: ObstacleKind): Beat {
  return { kind: "block", z, hint: 0, obstacle, lanes: [-1, 1] }
}

function fromPattern(options: {
  start: number
  pattern: string
  gap: number
  kinds: ObstacleKind[]
  lifeAt: number[]
}): { beats: Beat[]; end: number } {
  const beats: Beat[] = []
  let z = options.start
  for (let i = 0; i < options.pattern.length; i++) {
    const ch = options.pattern[i]
    const hint: Lane = ch === "R" ? 1 : ch === "L" ? -1 : 0
    if (options.lifeAt.includes(i)) beats.push({ kind: "life", z: z - 6.2, lane: hint })
    else beats.push({ kind: "cheese", z: z - 6.2, lane: hint })
    beats.push(hint === 0 ? centerGate(z, options.kinds[i % options.kinds.length]) : force(z, hint === 1 ? 1 : -1, options.kinds[i % options.kinds.length]))
    z += options.gap
  }
  return { beats, end: z }
}

const vents = fromPattern({
  start: 30,
  pattern: "RLRLRCLRRLCLRLRL",
  gap: 20,
  kinds: ["fan", "wire", "pipe", "fan", "wire", "pipe"],
  lifeAt: [4, 11],
})

const city = fromPattern({
  start: 24,
  pattern: "RLRRLCLRLRRLCLRR",
  gap: 15.5,
  kinds: ["sign", "laundry", "bird", "heli", "sign", "bird"],
  lifeAt: [6, 13],
})

const ravine = fromPattern({
  start: 22,
  pattern: "RLRLRRRLLLCRLRLRLL",
  gap: 14,
  kinds: ["rock", "branch", "bat", "rock", "branch", "bat"],
  lifeAt: [3, 10, 16],
})

export const LEVELS: LevelDef[] = [
  {
    id: "vents",
    speed: 7.8,
    warning: 22,
    slide: 7.4,
    reach: 0.48,
    length: vents.end + 18,
    beats: vents.beats,
  },
  {
    id: "city",
    speed: 11,
    warning: 16,
    slide: SLIDE_SPEED,
    reach: HIT_REACH,
    length: city.end + 16,
    beats: city.beats,
  },
  {
    id: "ravine",
    speed: 12.2,
    warning: 16.2,
    slide: SLIDE_SPEED,
    reach: HIT_REACH,
    length: ravine.end + 20,
    beats: ravine.beats,
  },
]
