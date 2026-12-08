export const GENDERS = ['nam', 'nu'] as const
export const HEIGHTS = ['thap', 'vua', 'cao'] as const
export const BUILDS = ['manh', 'vua', 'dam'] as const
/** Kiểu tóc theo giới, để màn chỉnh nhân vật chỉ gợi ý kiểu phù hợp. */
export const HAIR_BY_GENDER = {
  nam: ['ivy-league', 'side-part', 'two-block', 'undercut', 'mullet', 'xoan', 'ngan', 'dung', 'troc'],
  nu: ['layer', 'hime', 'wolf', 'uon-song', 'dai', 'bob', 'pixie', 'duoi-ngua', 'hai-bim', 'bui']
} as const
export const HAIRS = [...HAIR_BY_GENDER.nam, ...HAIR_BY_GENDER.nu] as const
export const TOPS_BY_GENDER = {
  nam: ['ao-thun', 'so-mi', 'khoac', 'hoodie', 'hiphop', 'han-quoc', 'vest', 'the-thao'],
  nu: ['ao-thun', 'vay', 'chan-vay', 'cardigan', 'croptop', 'han-quoc', 'hiphop', 'hoodie', 'vest', 'the-thao']
} as const
/** "ao-choang" chỉ dành cho nhân vật AI tạo trong giấc mơ. */
export const TOPS = ['ao-thun', 'so-mi', 'khoac', 'hoodie', 'hiphop', 'han-quoc', 'vest', 'the-thao', 'vay', 'chan-vay', 'cardigan', 'croptop', 'ao-choang'] as const
export const EYE_SHAPES = ['tron', 'hanh-nhan', 'mot-mi', 'xech', 'cup'] as const
export const NOSES = ['nho', 'cao', 'tron'] as const
export const LIPS = ['nho', 'rong', 'day', 'meo'] as const
export const EXTRAS = ['khong', 'kinh', 'non', 'sung', 'tai-meo', 'canh'] as const
export const POSES = ['dung', 'ngoi', 'nam', 'chay', 'bay', 'nga', 'chi', 'vay-tay'] as const
export const FACES = ['binh-thuong', 'vui', 'so', 'buon', 'gian', 'ngac-nhien', 'nham', 'dau', 'khoc', 'ngau'] as const
export const BUBBLES = ['noi', 'het', 'nghi', 'thi-tham'] as const
export const EFFECTS = ['khong', 'rung', 'zoom', 'mua', 'tuyet', 'toc-do', 'chop', 'toi', 'mo'] as const
export const MODELS = ['haiku', 'sonnet', 'opus'] as const

export interface Look {
  gender: (typeof GENDERS)[number]
  height: (typeof HEIGHTS)[number]
  build: (typeof BUILDS)[number]
  hair: (typeof HAIRS)[number]
  hairColor: string
  skin: string
  eyes: string
  eyeShape: (typeof EYE_SHAPES)[number]
  nose: (typeof NOSES)[number]
  mouth: (typeof LIPS)[number]
  top: (typeof TOPS)[number]
  topColor: string
  bottomColor: string
  /** Sừng, cánh… chỉ AI dùng cho nhân vật trong mơ; nhân vật tự tạo luôn là "khong". */
  extra: (typeof EXTRAS)[number]
}

export const DEFAULT_LOOK: Look = {
  gender: 'nam', height: 'vua', build: 'vua', hair: 'side-part', hairColor: '#2b2b33', skin: '#f6d3b8', eyes: '#3a2f2a',
  eyeShape: 'tron', nose: 'nho', mouth: 'nho', top: 'ao-thun', topColor: '#479fd8', bottomColor: '#3b4256', extra: 'khong'
}

/** Nhân vật của người kể: luôn có, không xóa được. */
export const ME = 'toi'

export interface Role { id: string; name: string; look: Look }
export interface Actor { who: string; x: number; y: number; h: number; pose: (typeof POSES)[number]; face: (typeof FACES)[number]; flip: boolean; out?: boolean }
export interface Line { who: string; text: string; x: number; y: number; kind?: (typeof BUBBLES)[number] }
/** Chữ tượng thanh to, kiểu "RẦM!", "THÌNH THỊCH". */
export interface Sfx { text: string; x: number; y: number; size: number; angle: number; color: string }
export interface Panel {
  back: string
  actors: Actor[]
  front: string
  caption: string
  lines: Line[]
  effect: (typeof EFFECTS)[number]
  /** Hình tràn ra ngoài khung (sinh vật, đồ vật lao ra). Truyện vẽ trước đây không có. */
  out?: string
  sfx?: Sfx[]
}
export interface Page { layout: string; panels: Panel[] }

export interface DreamImage { id: string; note: string }
export interface Cost {
  input: number
  output: number
  /** Phần trăm phiên 5 giờ tăng thêm trong lúc vẽ; null nếu không đọc được. */
  percent: number | null
}
export interface Part {
  id: string
  text: string
  images: DreamImage[]
  pages: Page[]
  /** Ngoại hình lúc vẽ, để sửa nhân vật sau này không làm đổi truyện cũ. */
  looks?: Role[]
  cost: Cost | null
  /** Lời kể hoặc ảnh đã đổi sau lần vẽ gần nhất. */
  stale: boolean
}
export interface Dream {
  id: string
  title: string
  pinned: boolean
  parts: Part[]
  cast: Role[]
  createdAt: string
}

export interface Settings {
  me: Look
  /** Các nhân vật khác người dùng tự tạo (vợ, bạn…). */
  others: Role[]
  model: (typeof MODELS)[number]
}
export const DEFAULT_SETTINGS: Settings = { me: DEFAULT_LOOK, others: [], model: 'sonnet' }

export const LIMITS = { title: 120, text: 6000, parts: 40, images: 4, note: 200, imageChars: 2_000_000, fix: 500, characters: 30, name: 40 }
