import { useEffect, useLayoutEffect, useRef } from "react"
import type { SceneCopy } from "../game/draw.ts"
import { startEngine, type Hud, type RunResult } from "../game/engine.ts"
import type { LevelDef } from "../game/rules.ts"

type GameCanvasProps = {
  level: LevelDef
  lives: number
  cheese: number
  bonus: number
  demo: boolean
  paused: boolean
  label: string
  getInput: () => { left: boolean; right: boolean }
  getCopy: () => SceneCopy
  onHud: (hud: Hud) => void
  onClear: (result: RunResult) => void
  onDead: (result: RunResult) => void
}

export function GameCanvas({
  level,
  lives,
  cheese,
  bonus,
  demo,
  paused,
  label,
  getInput,
  getCopy,
  onHud,
  onClear,
  onDead,
}: GameCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ paused, getInput, getCopy, onHud, onClear, onDead })
  useLayoutEffect(() => {
    live.current = { paused, getInput, getCopy, onHud, onClear, onDead }
  })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    return startEngine(canvas, {
      level,
      lives,
      cheese,
      bonus,
      demo,
      reduced,
      getInput: () => live.current.getInput(),
      isPaused: () => live.current.paused,
      getCopy: () => live.current.getCopy(),
      onHud: (hud) => live.current.onHud(hud),
      onClear: (result) => live.current.onClear(result),
      onDead: (result) => live.current.onDead(result),
    })
  }, [level, lives, cheese, bonus, demo])

  return <canvas ref={ref} className="game-canvas" aria-label={label} />
}
