import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { buildDemo, type DemoStep } from '../shared/demo'
import { DEFAULT_SETTINGS, type AvatarSettings, type AvatarState, type Expression } from '../shared/types'
import { api } from './api'

interface State extends AvatarState {
  init(): Promise<void>
  update(patch: Partial<AvatarSettings>): void
  express(expression: Expression): void
  setOpen(open: boolean): void
  /** Chạy màn xem thử, hoặc dừng nếu đang chạy. */
  toggleDemo(): void
}

/** Đọc một câu, xong khi đọc hết; không có giọng đọc thì chờ theo độ dài câu. */
function read(step: DemoStep, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout>
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    signal.addEventListener('abort', done)
    if (!step.say) return void (timer = setTimeout(done, 2500))
    const voice = speechSynthesis.getVoices().find((v) => v.lang === 'vi-VN' && v.localService)
    timer = setTimeout(done, voice ? 8000 : 800 + step.say.length * 80)
    if (!voice) return
    const utterance = new SpeechSynthesisUtterance(step.say)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.volume = typeof step.voice === 'object' ? 1 : 0.7
    utterance.onend = utterance.onerror = done
    speechSynthesis.speak(utterance)
  })
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
let demoRun: AbortController | null = null

export const useAvatar = create<State>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  expression: 'normal',
  open: false,
  demo: null,
  toggleDemo() {
    if (demoRun) {
      demoRun.abort()
      speechSynthesis.cancel()
      return
    }
    const run = (demoRun = new AbortController())
    void (async () => {
      try {
        speechSynthesis.getVoices()
        for (const [index, step] of buildDemo(get().settings).entries()) {
          if (run.signal.aborted) break
          await api.demo(index)
          await read(step, run.signal)
          // Nghỉ giữa hai câu: miệng ngậm lại và biểu cảm kịp lắng xuống.
          if (step.say && !run.signal.aborted) {
            await api.demo(0)
            await pause(get().settings.linger + 300)
          }
        }
      } catch (error) {
        reportError(error)
      } finally {
        demoRun = null
        await api.demo(null).catch(reportError)
      }
    })()
  },
  async init() {
    api.onState((state) => set(state))
    set(await api.get())
    if (!(await api.requestMic())) reportError('Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.')
  },
  update(patch) {
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    void api.update(patch).catch(reportError)
  },
  express: (expression) => void api.express(expression).catch(reportError),
  setOpen: (open) => void api.setOpen(open).catch(reportError)
}))
