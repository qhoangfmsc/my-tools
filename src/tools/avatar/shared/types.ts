export const EXPRESSIONS = [
  { id: 'normal', label: 'Bình thường', key: '1' },
  { id: 'happy', label: 'Vui', key: '2' },
  { id: 'angry', label: 'Giận', key: '3' },
  { id: 'surprised', label: 'Ngạc nhiên', key: '4' },
  { id: 'sad', label: 'Buồn', key: '5' },
  { id: 'wink', label: 'Nháy mắt', key: '6' },
  { id: 'love', label: 'Mắt tim', key: '7' },
  { id: 'sleepy', label: 'Buồn ngủ', key: '8' }
] as const
export type Expression = (typeof EXPRESSIONS)[number]['id']

export const EFFECTS = [
  { id: 'hop', label: 'Nhún nhẹ' },
  { id: 'jump', label: 'Nhảy mạnh' },
  { id: 'shake', label: 'Rung lắc' },
  { id: 'calm', label: 'Đứng yên' }
] as const
export type Effect = (typeof EFFECTS)[number]['id']

export const CHARACTERS = [
  { id: 'globe', name: 'Globe' },
  { id: 'clove', name: 'Clove' }
] as const
export type CharacterId = (typeof CHARACTERS)[number]['id']
export const characterName = (id: CharacterId) => CHARACTERS.find((c) => c.id === id)!.name

export const BACKGROUNDS = [
  { id: 'none', label: 'Không nền (trong suốt)', color: 'transparent' },
  { id: 'blue', label: 'Xanh nhạt', color: '#dcebfb' },
  { id: 'pink', label: 'Hồng nhạt', color: '#fbe3ec' },
  { id: 'dark', label: 'Tối', color: '#222a39' },
  { id: 'green', label: 'Xanh lá (tách nền)', color: '#00ff00' }
] as const
export type Background = (typeof BACKGROUNDS)[number]['id']

/** When the voice crosses this mark, switch to this state. */
export interface Rule {
  id: string
  /** Position on the volume bar, 0–100. */
  at: number
  face: Expression
  effect: Effect
}

export const MAX_RULES = 6
const key = (digit: string) => `Control+Alt+${digit}`
export const faceKey = (face: Expression) => key(EXPRESSIONS.find((e) => e.id === face)!.key)
export const AUTO_KEY = key('0')

export interface AvatarSettings {
  character: CharacterId
  /** Empty: the machine's default microphone. */
  deviceId: string
  /** 0–100, the higher the easier for the mouth to move. */
  sensitivity: number
  background: Background
  /** Character size in the frame, percent. */
  scale: number
  onTop: boolean
  /** On: switches by threshold automatically. Off: changes only when picked by hand. */
  auto: boolean
  rules: Rule[]
  /** How long (ms) to keep the state after the voice drops. */
  linger: number
  /** Silent longer than this many seconds switches to idleFace; 0 means no change. */
  idleAfter: number
  idleFace: Expression
}

export const DEFAULT_SETTINGS: AvatarSettings = {
  character: 'globe',
  deviceId: '', sensitivity: 60, background: 'blue', scale: 100, onTop: false,
  auto: true,
  rules: [
    { id: 'loud', at: 62, face: 'happy', effect: 'hop' },
    { id: 'shout', at: 82, face: 'surprised', effect: 'jump' }
  ],
  linger: 1200,
  idleAfter: 0,
  idleFace: 'sleepy'
}

export interface AvatarState {
  settings: AvatarSettings
  expression: Expression
  /** The character window is open. */
  open: boolean
  /** The step the preview is performing; null means listening to the real microphone. */
  demo: number | null
}
