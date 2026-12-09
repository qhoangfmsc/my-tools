/** Ảnh chụp các chỉ số máy tại một thời điểm. Chỗ nào máy không đọc được thì để null để giao diện ẩn đi. */
export interface Disk {
  name: string
  mount: string
  /** Byte. */
  size: number
  used: number
}

export interface Heat {
  /** Độ C của CPU; null khi máy không cho đọc (Mac chip Apple). */
  celsius: number | null
  /** Tốc độ CPU bị hệ thống hạ xuống còn bao nhiêu % vì nóng (100 = không bị hạ); null nếu không biết. */
  speedLimit: number | null
}

export interface Battery {
  percent: number
  charging: boolean
  cycles: number | null
  minutesLeft: number | null
  /** Dung lượng tối đa hiện tại so với lúc mới, 0–100; null nếu không biết. */
  health: number | null
  /** Vôn; null nếu không biết. */
  voltage: number | null
}

export interface Stats {
  cpu: { name: string; cores: number; load: number; perCore: number[] }
  /** Byte. */
  memory: { total: number; used: number; swapTotal: number; swapUsed: number }
  disks: Disk[]
  /** Byte mỗi giây; null ở lần đo đầu. */
  network: { down: number; up: number } | null
  battery: Battery | null
  heat: Heat
  /** % GPU cả máy; null nếu không đọc được. */
  gpu: number | null
  /** Giây. */
  uptime: number
}

/** Một nhóm tiến trình cùng tên (ví dụ nhiều "Code Helper" gộp thành một dòng). */
export interface ProcessRow {
  name: string
  count: number
  /** % của một nhân CPU. */
  cpu: number
  /** Byte. */
  memory: number
}

export interface Processes {
  total: number
  byCpu: ProcessRow[]
  byMemory: ProcessRow[]
}

export interface DiskModel {
  name: string
  /** SSD, HD… */
  kind: string
  size: number
  /** Tình trạng S.M.A.R.T; null nếu không đọc được. */
  health: string | null
}

export interface Link {
  name: string
  kind: string
  ip: string
  /** Mbit/s; null nếu không biết. */
  speed: number | null
}

export interface Wifi {
  /** 0–100. */
  quality: number
  dbm: number
  /** GHz. */
  band: number
  standard: string
  /** Mbit/s. */
  rate: number
}

/** Ổ cứng và mạng: các thứ chỉ cần đọc khi đang xem tab này. */
export interface Connections {
  disks: DiskModel[]
  /** Byte mỗi giây; null ở lần đo đầu. */
  io: { read: number; write: number } | null
  links: Link[]
  wifi: Wifi | null
  /** Tổng đã tải xuống / lên từ lúc bật máy, byte. */
  totals: { down: number; up: number }
}

export interface Machine {
  model: string
  os: string
  chip: string
  cores: number
  gpu: string | null
  memory: number
  displays: { name: string; width: number; height: number; hz: number | null }[]
}

export interface Devices {
  bluetooth: { name: string; kind: string; connected: boolean; battery: number | null }[]
  usb: { name: string; kind: string; maker: string; removable: boolean }[]
  audio: { name: string; kind: string; isDefault: boolean; online: boolean }[]
}
