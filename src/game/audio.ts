import type { LevelId } from "./rules.ts"

const MELODIES: Record<LevelId, number[]> = {
  vents: [64, 67, 69, 67, 64, 62, 64, 67, 69, 72, 69, 67, 64, 62, 60, 62],
  city: [67, 71, 74, 71, 69, 67, 64, 67, 72, 74, 72, 69, 67, 64, 62, 64],
  ravine: [62, 65, 69, 65, 62, 57, 60, 62, 65, 69, 72, 69, 65, 62, 60, 57],
}

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

export class Soundboard {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private muted = false
  private music: LevelId | null = null
  private step = 0
  private nextNote = 0

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.master) this.master.gain.value = muted ? 0 : 0.9
    if (!muted && this.ctx) this.nextNote = this.ctx.currentTime + 0.05
  }

  unlock(): void {
    const ctx = this.ensure()
    if (ctx.state === "suspended") void ctx.resume()
  }

  startMusic(level: LevelId): void {
    this.unlock()
    this.music = level
    this.step = 0
    if (this.ctx) this.nextNote = this.ctx.currentTime + 0.08
  }

  stopMusic(): void {
    this.music = null
  }

  tick(): void {
    const ctx = this.ctx
    if (!ctx || !this.music || this.muted) return
    const melody = MELODIES[this.music]
    if (this.nextNote === 0) this.nextNote = ctx.currentTime + 0.05
    while (this.nextNote < ctx.currentTime + 0.22) {
      const note = melody[this.step % melody.length]
      this.tone(note, this.nextNote, 0.16, "triangle", 0.045)
      if (this.step % 4 === 0) this.tone(note - 12, this.nextNote, 0.24, "sine", 0.03)
      this.step += 1
      this.nextNote += 0.18
    }
  }

  cheese(): void {
    const now = this.now()
    if (now === null) return
    this.tone(76, now, 0.08, "square", 0.05)
    this.tone(84, now + 0.07, 0.12, "square", 0.05)
  }

  life(): void {
    const now = this.now()
    if (now === null) return
    this.tone(72, now, 0.1, "triangle", 0.06)
    this.tone(76, now + 0.09, 0.1, "triangle", 0.06)
    this.tone(79, now + 0.18, 0.18, "triangle", 0.07)
  }

  whoosh(): void {
    this.burst(0.09, 0.04, 800)
  }

  warn(): void {
    const now = this.now()
    if (now === null) return
    this.tone(67, now, 0.09, "square", 0.03)
  }

  crash(): void {
    const now = this.now()
    if (now === null || !this.ctx) return
    this.burst(0.32, 0.16, 400)
    this.tone(54, now, 0.22, "sawtooth", 0.05)
    this.tone(42, now + 0.08, 0.28, "triangle", 0.06)
  }

  win(): void {
    const now = this.now()
    if (now === null) return
    ;[72, 76, 79, 84].forEach((note, index) => {
      this.tone(note, now + index * 0.09, 0.2, "triangle", 0.06)
    })
  }

  private now(): number | null {
    if (this.muted) return null
    const ctx = this.ensure()
    if (ctx.state === "suspended") return null
    return ctx.currentTime
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.9
      this.master.connect(this.ctx.destination)
    }
    return this.ctx
  }

  private tone(
    midi: number,
    when: number,
    duration: number,
    type: OscillatorType,
    gain: number,
  ): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.value = midiToHz(midi)
    amp.gain.setValueAtTime(gain, when)
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration)
    osc.connect(amp)
    amp.connect(master)
    osc.start(when)
    osc.stop(when + duration + 0.02)
  }

  private burst(duration: number, gain: number, frequency: number): void {
    const now = this.now()
    const ctx = this.ctx
    const master = this.master
    if (now === null || !ctx || !master) return
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.value = frequency
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(gain, now)
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.connect(filter)
    filter.connect(amp)
    amp.connect(master)
    source.start(now)
    source.stop(now + duration)
  }
}

export const audio = new Soundboard()
