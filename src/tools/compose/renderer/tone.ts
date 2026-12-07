import { PitchShifter } from 'soundtouchjs'

/**
 * Phát file nhạc đã giải mã với tone tùy chỉnh. SoundTouch đổi cao độ mà giữ nguyên tốc độ;
 * muốn tạm dừng thì ngắt node ra khỏi loa (ScriptProcessor chỉ chạy khi còn nối tới loa).
 */
export class TonePlayer {
  private playing = false
  private constructor(
    private readonly context: AudioContext,
    private readonly shifter: PitchShifter,
    readonly duration: number,
    private readonly ended: () => void
  ) {}

  static async load(bytes: Uint8Array, onEnd: () => void): Promise<TonePlayer> {
    const context = new AudioContext()
    try {
      const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
      const buffer = await context.decodeAudioData(copy)
      const self: { player?: TonePlayer } = {}
      const shifter = new PitchShifter(context, buffer, 4096, () => self.player?.finish())
      self.player = new TonePlayer(context, shifter, buffer.duration, onEnd)
      return self.player
    } catch (error) {
      void context.close()
      throw error instanceof DOMException ? new Error('Không đọc được file nhạc này (định dạng lạ hoặc file hỏng)') : error
    }
  }

  get isPlaying() {
    return this.playing
  }
  get time() {
    return Math.min(this.duration, this.shifter.timePlayed)
  }
  set semitones(value: number) {
    this.shifter.pitchSemitones = value
  }

  async play() {
    if (this.playing) return
    if (this.time >= this.duration - 0.05) this.seek(0)
    await this.context.resume()
    this.shifter.connect(this.context.destination)
    this.playing = true
  }
  pause() {
    if (!this.playing) return
    this.shifter.disconnect()
    this.playing = false
  }
  seek(seconds: number) {
    this.shifter.percentagePlayed = Math.min(1, Math.max(0, seconds / this.duration))
  }
  dispose() {
    this.pause()
    void this.context.close()
  }

  /** Hết bài: SoundTouch gọi lại mỗi khối âm thanh, nên chỉ xử lý lần đầu. */
  private finish() {
    if (!this.playing) return
    this.pause()
    this.seek(0)
    this.ended()
  }
}
