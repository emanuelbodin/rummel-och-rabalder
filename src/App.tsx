import { ArrowLeft, ArrowRight, Pause, Volume2, VolumeX } from "lucide-react"
import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Button } from "./components/ui/button.tsx"
import { GameCanvas } from "./components/GameCanvas.tsx"
import { BeaterMark, CheeseMark } from "./components/Marks.tsx"
import { audio } from "./game/audio.ts"
import type { Hud, RunResult } from "./game/engine.ts"
import { LEVELS } from "./game/levels.ts"
import { START_LIVES, bankScore, type LevelId } from "./game/rules.ts"
import { COPY, readLang, storeLang, type Copy, type Lang } from "./i18n.ts"

type Screen =
  | { name: "title" }
  | { name: "howto" }
  | { name: "story"; level: number }
  | { name: "play"; level: number; lives: number; cheese: number; bonus: number }
  | { name: "won" | "lost"; lives: number; cheese: number; bonus: number; best: boolean }

type Campaign = { lives: number; cheese: number; bonus: number }

const BEST_KEY = "rummel-rabalder-best"
const MUTE_KEY = "rummel-rabalder-muted"

const emptyHud: Hud = {
  score: 0,
  lives: START_LIVES,
  cheese: 0,
  progress: 0,
  hint: null,
  intro: 0,
  crashed: false,
  dodged: 0,
}

function readNumber(key: string): number {
  try {
    const value = Number(localStorage.getItem(key) ?? "0")
    return Number.isFinite(value) ? value : 0
  } catch {
    return 0
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1"
  } catch {
    return false
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readLang)
  const [screen, setScreen] = useState<Screen>({ name: "title" })
  const [muted, setMuted] = useState(readMuted)
  const [best, setBest] = useState(() => readNumber(BEST_KEY))
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState<Hud>(emptyHud)
  const [status, setStatus] = useState("")
  const held = useRef({ left: false, right: false })
  const campaign = useRef<Campaign>({ lives: START_LIVES, cheese: 0, bonus: 0 })
  const copy = COPY[lang]
  const playing = screen.name === "play"

  useEffect(() => {
    audio.setMuted(muted)
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0")
    } catch {
      // Ignore blocked storage.
    }
  }, [muted])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        held.current.left = true
        event.preventDefault()
      } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        held.current.right = true
        event.preventDefault()
      } else if ((event.key === "Escape" || event.key === "p" || event.key === "P") && playing) {
        setPaused((value) => !value)
        held.current.left = false
        held.current.right = false
      } else if (event.key === "Enter" && screen.name === "title") {
        startCampaign()
      }
    }
    const up = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") held.current.left = false
      if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") held.current.right = false
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [playing, screen.name])

  useEffect(() => {
    if (!playing) return
    const onHide = () => {
      if (document.hidden) {
        held.current.left = false
        held.current.right = false
        setPaused(true)
      }
    }
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [playing])

  function startCampaign() {
    audio.unlock()
    campaign.current = { lives: START_LIVES, cheese: 0, bonus: 0 }
    held.current = { left: false, right: false }
    setPaused(false)
    setHud(emptyHud)
    setScreen({ name: "story", level: 0 })
  }

  function launch(level: number) {
    audio.unlock()
    held.current = { left: false, right: false }
    setPaused(false)
    setHud({ ...emptyHud, lives: campaign.current.lives, cheese: campaign.current.cheese, score: campaign.current.cheese * 100 + campaign.current.bonus })
    setScreen({ name: "play", level, ...campaign.current })
  }

  function remember(score: number): boolean {
    if (score <= best) return false
    setBest(score)
    try {
      localStorage.setItem(BEST_KEY, String(score))
    } catch {
      // The number still shows for this visit.
    }
    return true
  }

  function onClear(result: RunResult) {
    if (screen.name !== "play") return
    campaign.current = result
    const next = screen.level + 1
    if (next < LEVELS.length) {
      setScreen({ name: "story", level: next })
      return
    }
    const score = bankScore(result.cheese, result.bonus, result.lives, true)
    setScreen({ name: "won", ...result, best: remember(score) })
  }

  function onDead(result: RunResult) {
    const score = bankScore(result.cheese, result.bonus, 0, false)
    setScreen({ name: "lost", ...result, best: remember(score) })
  }

  const livesSeen = useRef(START_LIVES)
  function onHud(next: Hud) {
    if (next.lives < livesSeen.current) setStatus(`${copy.scene.crash[0]} ${copy.lives}: ${next.lives}`)
    livesSeen.current = next.lives
    setHud(next)
  }

  function hold(side: "left" | "right") {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        held.current[side] = true
      },
      onPointerUp: () => {
        held.current[side] = false
      },
      onPointerCancel: () => {
        held.current[side] = false
      },
    }
  }

  function toggleLang() {
    const next = lang === "sv" ? "en" : "sv"
    setLang(next)
    storeLang(next)
  }

  const backdrop = backdropIndex(screen)
  const showFlight = screen.name !== "won" && screen.name !== "lost"
  const levelId: LevelId = LEVELS[playing ? screen.level : backdrop].id

  return (
    <main className="cabinet">
      <div className="stage">
        {showFlight ? (
          <GameCanvas
            level={LEVELS[backdrop]}
            lives={playing ? screen.lives : START_LIVES}
            cheese={playing ? screen.cheese : 0}
            bonus={playing ? screen.bonus : 0}
            demo={!playing}
            paused={playing && paused}
            label={copy.canvas}
            getInput={() => (playing && !paused ? held.current : { left: false, right: false })}
            getCopy={() => COPY[lang].scene}
            onHud={onHud}
            onClear={onClear}
            onDead={onDead}
          />
        ) : (
          <div className={`result-sky result-${levelId}`} />
        )}

        {playing && !paused ? (
          <PlayChrome
            copy={copy}
            hud={hud}
            levelName={copy.levels[levelId]}
            hold={hold}
            onPause={() => {
              held.current = { left: false, right: false }
              setPaused(true)
            }}
            muted={muted}
            onMute={() => setMuted((value) => !value)}
          />
        ) : null}

        {playing && paused ? (
          <div className="overlay dim">
            <section className="panel">
              <h2>{copy.paused}</h2>
              <p>{copy.coach}</p>
              <div className="row">
                <Button size="lg" onClick={() => setPaused(false)}>
                  {copy.resume}
                </Button>
                <Button
                  size="lg"
                  variant="wood"
                  onClick={() => {
                    setPaused(false)
                    setScreen({ name: "title" })
                  }}
                >
                  {copy.quit}
                </Button>
              </div>
            </section>
          </div>
        ) : null}

        {screen.name === "title" ? (
          <TitleScreen
            copy={copy}
            best={best}
            muted={muted}
            lang={lang}
            onPlay={startCampaign}
            onHow={() => setScreen({ name: "howto" })}
            onLang={toggleLang}
            onMute={() => setMuted((value) => !value)}
          />
        ) : null}

        {screen.name === "howto" ? (
          <div className="overlay dim">
            <section className="panel">
              <h2>{copy.howTitle}</h2>
              <ol className="steps">
                {copy.howSteps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong>
                    <span>{step.body}</span>
                  </li>
                ))}
              </ol>
              <p className="keys">{copy.keys}</p>
              <Button size="lg" onClick={() => setScreen({ name: "title" })}>
                {copy.back}
              </Button>
            </section>
          </div>
        ) : null}

        {screen.name === "story" ? (
          <div className="overlay dim">
            <section className="panel">
              <p className="eyebrow">{copy.levels[LEVELS[screen.level].id]}</p>
              <h2>{copy.stories[screen.level]?.title}</h2>
              <p>{copy.stories[screen.level]?.body}</p>
              <Button size="lg" onClick={() => launch(screen.level)}>
                {copy.stories[screen.level]?.action ?? copy.goStory}
              </Button>
            </section>
          </div>
        ) : null}

        {screen.name === "won" || screen.name === "lost" ? (
          <ResultScreen
            copy={copy}
            screen={screen}
            onAgain={startCampaign}
            onTitle={() => setScreen({ name: "title" })}
          />
        ) : null}

        <p className="sr-only" aria-live="polite">
          {status}
        </p>
      </div>
    </main>
  )
}

function backdropIndex(screen: Screen): number {
  if (screen.name === "story" || screen.name === "play") return screen.level
  if (screen.name === "won" || screen.name === "lost") return 2
  return 1
}

function TitleScreen({
  copy,
  best,
  muted,
  lang,
  onPlay,
  onHow,
  onLang,
  onMute,
}: {
  copy: Copy
  best: number
  muted: boolean
  lang: Lang
  onPlay: () => void
  onHow: () => void
  onLang: () => void
  onMute: () => void
}) {
  const format = new Intl.NumberFormat(lang === "sv" ? "sv-SE" : "en-GB")
  return (
    <div className="overlay title-overlay">
      <div className="title-top">
        <div className="title-block">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1>
            Rummel <span>&</span> Rabalder
          </h1>
          <p className="subtitle">{copy.subtitle}</p>
          <p className="blurb">{copy.blurb}</p>
          <div className="row">
            <Button size="lg" data-testid="play" onClick={onPlay}>
              {copy.play}
            </Button>
            <Button size="lg" variant="wood" onClick={onHow}>
              {copy.howto}
            </Button>
          </div>
          <p className="best-line">
            {copy.best}: {format.format(best)}
          </p>
          <p className="footer">{copy.footer}</p>
        </div>
        <div className="title-tools">
          <Button variant="ghost" size="icon" aria-label={muted ? copy.soundOff : copy.soundOn} onClick={onMute}>
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
          <Button variant="ghost" onClick={onLang} aria-label={copy.langLabel}>
            {lang === "sv" ? "EN" : "SV"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function PlayChrome({
  copy,
  hud,
  levelName,
  hold,
  onPause,
  muted,
  onMute,
}: {
  copy: Copy
  hud: Hud
  levelName: string
  hold: (side: "left" | "right") => {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: () => void
    onPointerCancel: () => void
  }
  onPause: () => void
  muted: boolean
  onMute: () => void
}) {
  const format = new Intl.NumberFormat("sv-SE")
  return (
    <>
      <header className="hud" data-testid="hud" data-score={hud.score} data-lives={hud.lives} data-cheese={hud.cheese}>
        <div className="hud-score">
          <span className="hud-level">{levelName}</span>
          <span className="hud-score-readout">
            <span className="hud-kicker">{copy.score}</span>
            <strong>{format.format(hud.score)}</strong>
          </span>
        </div>
        <div className="hud-card cheese-count" aria-label={`${copy.cheese}: ${hud.cheese}`}>
          <CheeseMark />
          <strong>{hud.cheese}</strong>
        </div>
        <div className="hud-card lives" aria-label={`${copy.lives}: ${hud.lives}`}>
          <span className="hud-kicker lives-label">{copy.lives}</span>
          <span className="beater-row">
            {hud.lives > 0 ? (
              Array.from({ length: hud.lives }, (_, index) => <BeaterMark key={index} />)
            ) : (
              <span className="lives-zero">0</span>
            )}
          </span>
        </div>
        <div className="hud-actions">
          <Button variant="ghost" size="icon" aria-label={muted ? copy.soundOff : copy.soundOn} onClick={onMute}>
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
          <Button variant="ghost" size="icon" aria-label={copy.pause} onClick={onPause}>
            <Pause />
          </Button>
        </div>
      </header>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${hud.progress * 100}%` }} />
      </div>
      {hud.dodged === 0 && hud.intro === 0 ? <p className="coach">{copy.coach}</p> : null}
      <div className="touch-left" {...hold("left")} aria-hidden="true" />
      <div className="touch-right" {...hold("right")} aria-hidden="true" />
      <div className="steers">
        <Button
          variant="steer"
          size="steer"
          className={hud.hint === -1 ? "bg-[#ffe08a] ring-4 ring-[#ffb703]" : undefined}
          aria-label={copy.left}
          data-testid="steer-left"
          data-hot={hud.hint === -1 ? "1" : "0"}
          {...hold("left")}
        >
          <ArrowLeft />
          {copy.left}
        </Button>
        <Button
          variant="steer"
          size="steer"
          className={hud.hint === 1 ? "bg-[#ffe08a] ring-4 ring-[#ffb703]" : undefined}
          aria-label={copy.right}
          data-testid="steer-right"
          data-hot={hud.hint === 1 ? "1" : "0"}
          {...hold("right")}
        >
          {copy.right}
          <ArrowRight />
        </Button>
      </div>
    </>
  )
}

function ResultScreen({
  copy,
  screen,
  onAgain,
  onTitle,
}: {
  copy: Copy
  screen: Extract<Screen, { name: "won" | "lost" }>
  onAgain: () => void
  onTitle: () => void
}) {
  const won = screen.name === "won"
  const cheesePoints = screen.cheese * 100
  const lifeBonus = won ? screen.lives * 200 : 0
  const total = cheesePoints + screen.bonus + lifeBonus
  const format = new Intl.NumberFormat("sv-SE")
  return (
    <div className="overlay dim">
      <section className="panel">
        <p className="eyebrow">{won ? copy.subtitle : copy.score}</p>
        <h2>{won ? copy.wonTitle : copy.lostTitle}</h2>
        <p>{won ? copy.wonBody : copy.lostBody}</p>
        <dl className="scorecard">
          <div>
            <dt>{copy.cheese}</dt>
            <dd>
              {screen.cheese} × 100 = {format.format(cheesePoints)}
            </dd>
          </div>
          {screen.bonus > 0 ? (
            <div>
              <dt>{copy.spare}</dt>
              <dd>{format.format(screen.bonus)}</dd>
            </div>
          ) : null}
          {won ? (
            <div>
              <dt>{copy.lifeBonus}</dt>
              <dd>
                {screen.lives} × 200 = {format.format(lifeBonus)}
              </dd>
            </div>
          ) : null}
          <div className="total">
            <dt>{copy.total}</dt>
            <dd>{format.format(total)}</dd>
          </div>
        </dl>
        {screen.best ? <p className="new-best">{copy.newBest}</p> : null}
        <div className="row">
          <Button size="lg" onClick={onAgain}>
            {copy.again}
          </Button>
          <Button size="lg" variant="wood" onClick={onTitle}>
            {copy.back}
          </Button>
        </div>
      </section>
    </div>
  )
}
