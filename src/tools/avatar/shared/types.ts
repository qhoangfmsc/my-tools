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

/** Giọng vượt mốc này thì đổi sang trạng thái này. */
export interface Rule {
  id: string
  /** Vị trí trên thanh âm lượng, 0–100. */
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
  /** Rỗng: micro mặc định của máy. */
  deviceId: string
  /** 0–100, càng cao càng dễ mấp máy miệng. */
  sensitivity: number
  background: Background
  /** Cỡ nhân vật trong khung, phần trăm. */
  scale: number
  onTop: boolean
  /** Bật: tự đổi theo ngưỡng. Tắt: chỉ đổi khi tự chọn. */
  auto: boolean
  rules: Rule[]
  /** Giữ trạng thái thêm bao lâu (ms) sau khi giọng hạ xuống. */
  linger: number
  /** Im lặng quá bấy nhiêu giây thì đổi sang idleFace; 0 là không đổi. */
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
  /** Cửa sổ nhân vật đang mở. */
  open: boolean
  /** Bước đang diễn của màn xem thử; null là đang nghe micro thật. */
  demo: number | null
}
