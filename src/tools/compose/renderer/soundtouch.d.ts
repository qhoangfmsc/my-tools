declare module 'soundtouchjs' {
  /** Phát AudioBuffer qua SoundTouch: đổi tone mà không đổi tốc độ. Chỉ khai báo phần đang dùng. */
  export class PitchShifter {
    constructor(context: BaseAudioContext, buffer: AudioBuffer, bufferSize: number, onEnd?: () => void)
    readonly duration: number
    /** Giây đã phát. */
    readonly timePlayed: number
    /** Chỉ ghi: đặt vị trí phát, 0..1 (đọc ra thì lại là 0..100). */
    percentagePlayed: number
    pitchSemitones: number
    connect(to: AudioNode): void
    disconnect(): void
  }
}
