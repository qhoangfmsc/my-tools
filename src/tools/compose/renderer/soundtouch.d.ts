declare module 'soundtouchjs' {
  /** Plays an AudioBuffer through SoundTouch: changes the key without changing the speed. Declares only the parts in use. */
  export class PitchShifter {
    constructor(context: BaseAudioContext, buffer: AudioBuffer, bufferSize: number, onEnd?: () => void)
    readonly duration: number
    /** Seconds played. */
    readonly timePlayed: number
    /** Write only: sets the play position, 0..1 (reading it back gives 0..100). */
    percentagePlayed: number
    pitchSemitones: number
    connect(to: AudioNode): void
    disconnect(): void
  }
}
