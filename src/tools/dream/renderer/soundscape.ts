/** Background music and sound effects synthesised with Web Audio: no audio files needed, nothing downloaded. */
import { fileId } from '../shared/sound'
import type { Line, Mood, Sound } from '../shared/types'

/** A music staff: chords (MIDI notes) looping, 8 beats per chord. -1 is a rest. */
interface Tune {
  beat: number
  chords: number[][]
  /** Order of notes within a chord for the melody. */
  melody: number[]
  wave: OscillatorType
  /** Sustain of a melody note, in beats. */
  hold: number
  bass: number[]
  pad: number
  volume: number
}

const TUNES: Record<Mood, Tune> = {
  calm: { beat: 0.42, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]], melody: [0, 2, 3, -1, 1, 2, -1, -1], wave: 'sine', hold: 3, bass: [0], pad: 0.05, volume: 0.8 },
  happy: { beat: 0.24, chords: [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 72]], melody: [0, 2, 1, 3, 2, -1, 3, 1], wave: 'triangle', hold: 1.2, bass: [0, 4], pad: 0.02, volume: 0.8 },
  sad: { beat: 0.55, chords: [[57, 60, 64, 69], [53, 57, 60, 65], [50, 53, 57, 62], [52, 56, 59, 64]], melody: [3, -1, 2, -1, 1, -1, 0, -1], wave: 'sine', hold: 3.5, bass: [0], pad: 0.07, volume: 0.9 },
  scared: { beat: 0.6, chords: [[45, 46, 52, 58], [44, 50, 51, 56]], melody: [-1, -1, 3, -1, -1, 2, -1, -1], wave: 'sine', hold: 2.5, bass: [0, 1], pad: 0.1, volume: 0.9 },
  'tense': { beat: 0.17, chords: [[52, 55, 59, 64], [52, 55, 59, 64], [53, 57, 60, 65], [51, 54, 57, 63]], melody: [0, -1, 2, -1, 0, 3, -1, 2], wave: 'square', hold: 0.8, bass: [0, 2, 3, 4, 6, 7], pad: 0.03, volume: 0.55 },
  'mystic': { beat: 0.36, chords: [[62, 66, 69, 76], [64, 68, 71, 78], [60, 64, 67, 74]], melody: [0, 1, 2, 3, -1, 3, 2, -1], wave: 'sine', hold: 4, bass: [0], pad: 0.05, volume: 0.75 }
}

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
/** Overall music volume, lower than sound effects so it does not drown them. */
const MUSIC = 0.5
/** Music files are usually recorded loud already so turn them down. */
const MUSIC_FILE = 0.35
/** Seconds the old music fades down, and only then the new music fades up: the two tracks never overlap. */
const FADE_OUT = 1
const FADE_IN = 1.5

export class Soundscape {
  private readonly out: GainNode
  private readonly noise: AudioBuffer
  private bus: GainNode | null = null
  private music: string | null = null
  /** The moment the previous track is fully off. */
  private quietAt = 0
  private readonly files = new Map<string, Promise<AudioBuffer>>()
  private timer: ReturnType<typeof setInterval> | null = null
  private ambient: GainNode[] = []
  /** Sources still looping or sounding on one audio path, so they stop completely when that path is turned off. */
  private readonly looping = new Map<GainNode, AudioBufferSourceNode>()

  constructor(
    private readonly context: BaseAudioContext,
    private readonly read: (id: string) => Promise<Uint8Array> = () => Promise.reject(new Error('Không có file')),
    private readonly failed: (error: unknown) => void = console.error
  ) {
    const limiter = context.createDynamicsCompressor()
    this.out = context.createGain()
    this.out.connect(limiter).connect(context.destination)
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  /** A frame just appeared: plays the frame's sound and a "pop" for each speech bubble. */
  show(sounds: string[], lines: Line[] = []) {
    this.hush()
    const now = this.context.currentTime
    sounds.forEach((ref, i) => this.effect(ref, now + 0.1 + i * 0.35))
    // Matches the moment the bubble pops out in ComicPage.
    lines.forEach((line, i) => this.blip(line.kind ?? 'say', now + 0.35 + i * 0.6))
  }

  /** Previews one sound, cutting any sound still playing. A user's file may be a whole song so the background music is turned off first. */
  preview(ref: string) {
    if (fileId(ref)) this.setMusic('off')
    this.hush()
    this.effect(ref, this.context.currentTime + 0.05)
  }

  /** Fades out the rain, wind and file playing from the previous frame. */
  private hush() {
    for (const gain of this.ambient) this.fade(gain, 0.6)
    this.ambient = []
  }

  private effect(ref: string, at: number) {
    const id = fileId(ref)
    if (!id) return this.play(ref as Sound, at)
    const gain = this.channel()
    this.buffer(id).then((buffer) => {
      if (this.ambient.includes(gain)) this.looping.set(gain, this.start(buffer, gain, Math.max(at, this.context.currentTime)))
    }, this.failed)
  }

  /** The current frame's own audio path, turned off when moving to another frame. */
  private channel() {
    const gain = this.context.createGain()
    gain.connect(this.out)
    this.ambient.push(gain)
    return gain
  }

  private buffer(id: string) {
    let buffer = this.files.get(id)
    if (!buffer) this.files.set(id, (buffer = this.read(id).then((bytes) => this.context.decodeAudioData(bytes.slice().buffer))))
    return buffer
  }

  private start(buffer: AudioBuffer, to: AudioNode, at: number, loop = false) {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = loop
    source.connect(to)
    source.start(at)
    return source
  }

  pause(paused: boolean) {
    const context = this.context as AudioContext
    void (paused ? context.suspend() : context.resume())
  }

  /** Closing the story or muting: fade down then cut, not abruptly. */
  close(fade = 0.8) {
    if (this.timer) clearInterval(this.timer)
    const now = this.context.currentTime
    this.out.gain.setValueAtTime(this.out.gain.value, now)
    this.out.gain.linearRampToValueAtTime(0, now + fade)
    setTimeout(() => void (this.context as AudioContext).close?.(), fade * 1000 + 100)
  }

  /**
   * `ref` is an ambience, "off", or "file:<id>". The same track already playing is left alone.
   * `quick`: changes almost at once, used for previews.
   */
  setMusic(ref: string, quick = false) {
    const [fadeOut, fadeIn] = quick ? [0.08, 0.15] : [FADE_OUT, FADE_IN]
    if (ref === this.music) return
    this.music = ref
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    const now = this.context.currentTime
    if (this.bus) {
      this.fade(this.bus, fadeOut)
      this.quietAt = now + fadeOut
    }
    this.bus = null
    if (ref === 'off') return
    const id = fileId(ref)
    const tune = id ? null : TUNES[ref as Mood]
    const begin = Math.max(now, this.quietAt)
    const bus = this.context.createGain()
    bus.gain.setValueAtTime(0, now)
    bus.gain.setValueAtTime(0, begin)
    bus.gain.linearRampToValueAtTime(tune ? MUSIC * tune.volume : MUSIC_FILE, begin + fadeIn)
    bus.connect(this.out)
    this.bus = bus
    if (!tune) {
      this.buffer(id!).then((buffer) => {
        if (this.bus !== bus) return
        // A track shorter than the segment loops.
        const source = this.start(buffer, bus, Math.max(begin, this.context.currentTime), true)
        this.looping.set(bus, source)
      }, this.failed)
      return
    }
    let step = 0
    let at = begin + 0.05
    // Schedules a short stretch ahead so the beat stays even even when the UI is busy.
    const schedule = () => {
      while (at < this.context.currentTime + 0.5) {
        this.beat(tune, bus, step++, at)
        at += tune.beat
      }
    }
    schedule()
    this.timer = setInterval(schedule, 120)
  }

  private beat(tune: Tune, bus: GainNode, step: number, at: number) {
    const chord = tune.chords[Math.floor(step / 8) % tune.chords.length]!
    const i = step % 8
    if (i === 0) for (const note of chord.slice(0, 3)) this.tone(bus, at, { type: 'triangle', from: hz(note - 12), length: tune.beat * 8, peak: tune.pad, attack: tune.beat * 2 })
    if (tune.bass.includes(i)) this.tone(bus, at, { type: 'sine', from: hz(chord[0]! - 24), length: tune.beat * 1.8, peak: 0.22 })
    const pick = tune.melody[i]!
    if (pick >= 0) this.tone(bus, at, { type: tune.wave, from: hz(chord[pick]! + 12), length: tune.beat * tune.hold, peak: tune.wave === 'square' ? 0.05 : 0.12 })
  }

  private fade(gain: GainNode, seconds: number) {
    const now = this.context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + seconds)
    this.looping.get(gain)?.stop(now + seconds)
    this.looping.delete(gain)
    setTimeout(() => gain.disconnect(), (seconds + 0.2) * 1000)
  }

  /** One note: pitch slides from `from` to `to`, fading in over `attack` then fading out. */
  private tone(to: AudioNode, at: number, o: { type?: OscillatorType; from: number; to?: number; length: number; peak: number; attack?: number }) {
    const osc = this.context.createOscillator()
    const gain = this.context.createGain()
    osc.type = o.type ?? 'sine'
    osc.frequency.setValueAtTime(o.from, at)
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.length)
    this.envelope(gain, at, o.length, o.peak, o.attack)
    osc.connect(gain).connect(to)
    osc.start(at)
    osc.stop(at + o.length + 0.05)
  }

  /** Rustling noise through a filter: the base of rain, wind, water, impacts. */
  private hiss(to: AudioNode, at: number, o: { filter: BiquadFilterType; from: number; to?: number; length: number; peak: number; attack?: number; q?: number }) {
    const source = this.context.createBufferSource()
    const filter = this.context.createBiquadFilter()
    const gain = this.context.createGain()
    source.buffer = this.noise
    source.loop = true
    filter.type = o.filter
    filter.Q.value = o.q ?? 1
    filter.frequency.setValueAtTime(o.from, at)
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, at + o.length)
    this.envelope(gain, at, o.length, o.peak, o.attack)
    source.connect(filter).connect(gain).connect(to)
    source.start(at)
    source.stop(at + o.length + 0.05)
  }

  private envelope(gain: GainNode, at: number, length: number, peak: number, attack = 0.01) {
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(attack, length / 2))
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  }

  private blip(kind: NonNullable<Line['kind']>, at: number) {
    if (kind === 'shout') this.tone(this.out, at, { type: 'sawtooth', from: 280, to: 620, length: 0.18, peak: 0.16 })
    else if (kind === 'whisper') this.hiss(this.out, at, { filter: 'bandpass', from: 2600, length: 0.22, peak: 0.12, q: 2 })
    else if (kind === 'think') for (const i of [0, 1, 2]) this.tone(this.out, at + i * 0.09, { from: 500 + i * 180, length: 0.1, peak: 0.1 })
    else this.tone(this.out, at, { from: 380, to: 760, length: 0.09, peak: 0.18 })
  }

  play(name: Sound, at: number) {
    const out = this.out
    const times = (count: number, gap: number, draw: (t: number, i: number) => void) => Array.from({ length: count }, (_, i) => draw(at + i * gap, i))
    switch (name) {
      /* Rain and wind last until moving to another frame. */
      case 'rain': return this.hiss(this.channel(), at, { filter: 'highpass', from: 1800, length: 30, peak: 0.12, attack: 0.8 })
      case 'wind': {
        const bus = this.channel()
        return times(8, 2.6, (t) => this.hiss(bus, t, { filter: 'bandpass', from: 300, to: 800, length: 3.4, peak: 0.7, attack: 1.4, q: 4 }))
      }
      case 'thunder': return (this.hiss(out, at, { filter: 'highpass', from: 3000, length: 0.15, peak: 0.35 }), this.hiss(out, at + 0.08, { filter: 'lowpass', from: 600, to: 60, length: 2.2, peak: 0.9 }))
      case 'water': return (this.hiss(out, at, { filter: 'lowpass', from: 3500, to: 300, length: 0.9, peak: 0.45, attack: 0.05 }), times(5, 0.11, (t, i) => this.tone(out, t + 0.2, { from: 300 + i * 90, to: 700 + i * 90, length: 0.09, peak: 0.12 })))
      case 'whoosh': return this.hiss(out, at, { filter: 'bandpass', from: 300, to: 4000, length: 0.55, peak: 0.6, attack: 0.25, q: 3 })
      case 'thud': return (this.tone(out, at, { from: 150, to: 35, length: 0.7, peak: 0.8 }), this.hiss(out, at, { filter: 'lowpass', from: 1500, to: 100, length: 0.6, peak: 0.6 }))
      case 'heartbeat': return times(4, 0.8, (t) => [0, 0.22].forEach((d) => this.tone(out, t + d, { from: 90, to: 45, length: 0.2, peak: 0.7 })))
      case 'footsteps': return times(5, 0.36, (t) => this.hiss(out, t, { filter: 'lowpass', from: 700, length: 0.11, peak: 0.45 }))
      case 'knock': return times(3, 0.24, (t) => this.tone(out, t, { type: 'triangle', from: 220, to: 110, length: 0.12, peak: 0.6 }))
      case 'creak': return this.tone(out, at, { type: 'sawtooth', from: 190, to: 430, length: 1.1, peak: 0.16, attack: 0.3 })
      case 'bell': return [660, 1320, 1990].forEach((f, i) => this.tone(out, at, { from: f, length: 1.8, peak: 0.2 / (i + 1) }))
      case 'sparkle': return times(6, 0.08, (t, i) => this.tone(out, t, { from: hz(84 + [0, 4, 7, 12, 16, 19][i]!), length: 0.5, peak: 0.08 }))
      case 'meow': return (this.tone(out, at, { type: 'triangle', from: 520, to: 880, length: 0.25, peak: 0.25, attack: 0.08 }), this.tone(out, at + 0.22, { type: 'triangle', from: 880, to: 480, length: 0.4, peak: 0.25, attack: 0.05 }))
      case 'dog': return times(2, 0.3, (t) => (this.tone(out, t, { type: 'sawtooth', from: 420, to: 180, length: 0.16, peak: 0.25 }), this.hiss(out, t, { filter: 'bandpass', from: 900, length: 0.12, peak: 0.25 })))
      case 'bird': return times(4, 0.17, (t, i) => this.tone(out, t, { from: 2200 + (i % 2) * 500, to: 3400, length: 0.1, peak: 0.12 }))
      case 'growl': return (this.tone(out, at, { type: 'sawtooth', from: 95, to: 55, length: 1.3, peak: 0.35, attack: 0.2 }), this.hiss(out, at, { filter: 'lowpass', from: 500, to: 200, length: 1.3, peak: 0.5, attack: 0.2 }))
    }
  }
}
