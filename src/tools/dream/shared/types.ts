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
export const BEARDS = ['khong', 'lun-phun', 'ria', 'de', 'quai-non', 'dai'] as const
export const GLASSES = ['khong', 'bo-goc', 'tron', 'vuong', 'mat-meo', 'ram'] as const
export const BLUSHES = ['co', 'khong'] as const
export const POSES = ['dung', 'ngoi', 'nam', 'chay', 'bay', 'nga', 'chi', 'vay-tay', 'nhay', 'quy', 'lan', 'om-dau', 'gio-tay', 'nhay-mua',
  'len-lut', 'chay-nhanh', 'dang-tay', 'voi-tay', 'ngoi-bet', 'nam-sap', 'suy-nghi', 'che-mat', 'chong-nanh', 'khoanh-tay', 'cui-chao', 'da', 'dam', 'om', 'tu-choi', 'nhon-chan', 'quyet-tam', 'ngoi-thien', 'guc-nga', 'that-vong', 'gong-suc', 'nghieng-dau'] as const
export const FACES = ['binh-thuong', 'vui', 'so', 'buon', 'gian', 'ngac-nhien', 'nham', 'dau', 'khoc', 'ngau', 'cuoi-lon', 'khoc-to', 'choang', 'yeu', 'xau-ho', 'buon-ngu', 'nhay-mat', 'le-luoi', 'nghi-ngo', 'do', 'long-lanh', 'gian-xao',
  'meme-dieu', 'meme-cuoi-khay', 'meme-che', 'meme-kho-hieu', 'meme-ngao', 'tuc-dien', 'cam-thu', 'khinh-bi', 'hung-huc', 'chan-nan', 'nghien-rang'] as const
/** Dáng động: từng bộ phận cử động vài nhịp rồi nghỉ, lặp lại. Tách khỏi dáng tĩnh `POSES`. */
export const ACTS = ['noi-chuyen', 'bam-dien-thoai', 'gat-dau', 'lac-dau', 'ngo-quanh', 'ngu-gat', 'vay-chao', 'vo-tay', 'nhun-vai', 'cuoi-rung', 'nhay-mung', 'giam-chan', 'dam-lien-tuc', 'lac-hong', 'tho-dai'] as const
/** Chuyển động lặp của cả người khi khung đang hiện. */
export const MOVES = ['yen', 'nhay', 'lan', 'run', 'lac', 'chay', 'bay'] as const
/** [khớp giữa, đầu chi] của bên trái và bên phải, trên nhân vật cao 200. */
export type Limbs = [[[number, number], [number, number]], [[number, number], [number, number]]]
export const BUBBLES = ['noi', 'het', 'nghi', 'thi-tham'] as const
export const EFFECTS = ['khong', 'rung', 'zoom', 'mua', 'tuyet', 'toc-do', 'chop', 'toi', 'mo'] as const
/** Không khí của khung, quyết định nhạc nền. */
export const MOODS = ['yen', 'vui', 'buon', 'so', 'gay-can', 'ky-ao'] as const
/** Tiếng động app tự tổng hợp được. "mua" và "gio" kéo dài suốt khung, còn lại kêu một lần. */
export const SOUNDS = ['mua', 'gio', 'sam', 'nuoc', 'vut', 'ram', 'tim', 'buoc', 'go-cua', 'ket', 'chuong', 'lap-lanh', 'meo', 'cho', 'chim', 'gam'] as const
export type Mood = (typeof MOODS)[number]
export type Sound = (typeof SOUNDS)[number]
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
  beard: (typeof BEARDS)[number]
  beardColor: string
  glasses: (typeof GLASSES)[number]
  /** Màu gọng. */
  glassesColor: string
  /** Má hồng. */
  blush: (typeof BLUSHES)[number]
}

export const DEFAULT_LOOK: Look = {
  gender: 'nam', height: 'vua', build: 'vua', hair: 'side-part', hairColor: '#2b2b33', skin: '#f6d3b8', eyes: '#3a2f2a',
  eyeShape: 'tron', nose: 'nho', mouth: 'nho', top: 'ao-thun', topColor: '#479fd8', bottomColor: '#3b4256', extra: 'khong',
  beard: 'khong', beardColor: '#2b2b33', glasses: 'khong', glassesColor: '#2a1c2e', blush: 'co'
}

/** Nhân vật của người kể: luôn có, không xóa được. */
export const ME = 'toi'

export interface Role {
  id: string
  name: string
  look: Look
  /** Nhân vật vẽ từ ảnh: hình SVG vẽ sẵn thay cho `look`, không chỉnh được. */
  art?: string
  /** Mô tả ngắn của nhân vật vẽ từ ảnh, để người vẽ truyện biết nó là gì. */
  about?: string
}
/** Hình một nhân vật Claude vừa vẽ từ ảnh. */
export interface Portrait { art: string; about: string }
export interface Actor { who: string; x: number; y: number; h: number; pose: (typeof POSES)[number]; face: (typeof FACES)[number]; flip: boolean; out?: boolean
  /** Đặt tay chân tùy ý thay cho dáng có sẵn: [khuỷu, bàn tay] và [đầu gối, cổ chân]. */
  arms?: Limbs
  legs?: Limbs
  /** Xoay cả người, độ. */
  spin?: number
  move?: (typeof MOVES)[number]
  /** Dáng động; có thì thay cho tay chân của `pose`. */
  act?: (typeof ACTS)[number]
  /** Chỉ cho nhân vật vẽ từ ảnh: hình vẽ lại theo đúng dáng và nét mặt của khung này. */
  art?: string
}
export interface Line { who: string; text: string; x: number; y: number; kind?: (typeof BUBBLES)[number] }
/** Chữ của một khung do người dùng tự sửa. */
export interface PanelText { caption: string; lines: Line[]; sfx: Sfx[] }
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
  /** Truyện vẽ trước đây không có hai trường này: app tự đoán từ nét mặt, hiệu ứng, chữ tượng thanh. */
  mood?: Mood
  sounds?: Sound[]
  /** Người dùng tự chỉnh; bỏ trống mục nào thì mục đó tự động. */
  audio?: PanelAudio
  /** Đổi màu nền trang từ khung này ("#rrggbb"), kéo dài tới khung đổi màu kế tiếp. */
  paper?: string
}
/**
 * `music`: bắt đầu một đoạn nhạc từ khung này, kéo dài tới đoạn kế ("tat", "tu-dong", một không khí hoặc "file:<id>").
 * `sounds`: tên tiếng có sẵn hoặc "file:<id>". `hold`: số giây dừng ở khung khi tự chạy.
 */
export interface PanelAudio { music?: string; sounds?: string[]; hold?: number }
/** File âm thanh người dùng đưa vào, dùng được cho cả nhạc nền lẫn tiếng động. */
export interface SoundFile { id: string; name: string }
export interface Page { layout: string; panels: Panel[] }

export interface DreamImage { id: string; note: string }
export interface Cost {
  input: number
  output: number
  /**
   * Phần trăm phiên 5 giờ tăng thêm trong lúc vẽ; null nếu không đọc được. Bản ghi cũ có trường `percent`
   * đo sai (luôn 0) nên không dùng nữa.
   */
  session?: number | null
}
export interface Part {
  id: string
  text: string
  images: DreamImage[]
  pages: Page[]
  /** Ngoại hình lúc vẽ, để sửa nhân vật sau này không làm đổi truyện cũ. */
  looks?: Role[]
  cost: Cost | null
  /** Nhân vật của tôi được gắn thẻ cho phần này; bỏ trống là chỉ có "Tôi". */
  who?: string[]
  /** Lời kể hoặc ảnh đã đổi sau lần vẽ gần nhất. */
  stale: boolean
}
export interface Dream {
  id: string
  title: string
  /** Ghi chú riêng của người dùng, không gửi cho người vẽ. */
  note?: string
  pinned: boolean
  /** Lời giới thiệu hiện cho khách trên trang web khi chia sẻ (khác ghi chú riêng). */
  blurb?: string
  /** Mã ảnh bìa (ảnh JPEG đã thu nhỏ); bỏ trống thì dùng logo app. */
  cover?: string
  parts: Part[]
  cast: Role[]
  /** Nhạc của đoạn đầu truyện; bỏ trống thì đổi theo cảnh. */
  music?: string
  createdAt: string
}

export interface Settings {
  me: Look
  /** Các nhân vật khác người dùng tự tạo (vợ, bạn…). */
  others: Role[]
  model: (typeof MODELS)[number]
  /** Nhạc nền và tiếng động khi đọc truyện. */
  sound: boolean
  files: SoundFile[]
}
export const DEFAULT_SETTINGS: Settings = { me: DEFAULT_LOOK, others: [], model: 'sonnet', sound: true, files: [] }

export const LIMITS = { title: 120, text: 6000, parts: 40, images: 4, note: 200, imageChars: 2_000_000, fix: 500, characters: 30, name: 40, files: 40, fileBytes: 20 * 1024 * 1024, panelSounds: 4, description: 2000, art: 30_000, about: 200, redraw: 24, holdMin: 1, holdMax: 60 }
