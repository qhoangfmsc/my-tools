/** A snapshot of the machine's metrics at one moment. Where the machine cannot read, leave null so the UI hides it. */
export interface Disk {
  name: string
  mount: string
  /** Byte. */
  size: number
  used: number
}

export interface Heat {
  /** CPU degrees C; null when the machine does not allow reading (Apple-silicon Macs). */
  celsius: number | null
  /** What % the CPU speed is throttled down to by the system for heat (100 = not throttled); null if unknown. */
  speedLimit: number | null
}

export interface Battery {
  percent: number
  charging: boolean
  cycles: number | null
  minutesLeft: number | null
  /** Current maximum capacity compared with when new, 0–100; null if unknown. */
  health: number | null
  /** Volts; null if unknown. */
  voltage: number | null
}

export interface Stats {
  cpu: { name: string; cores: number; load: number; perCore: number[] }
  /** Byte. */
  memory: { total: number; used: number; swapTotal: number; swapUsed: number }
  disks: Disk[]
  /** Bytes per second; null on the first measurement. */
  network: { down: number; up: number } | null
  battery: Battery | null
  heat: Heat
  /** % GPU of the whole machine; null if unreadable. */
  gpu: number | null
  /** Seconds. */
  uptime: number
}

/** A group of processes with the same name (e.g. many "Code Helper" merged into one row). */
export interface ProcessRow {
  name: string
  count: number
  /** % of one CPU core. */
  cpu: number
  /** Byte. */
  memory: number
}

export interface Processes {
  total: number
  byCpu: ProcessRow[]
  byMemory: ProcessRow[]
}

interface DiskModel {
  name: string
  /** SSD, HD… */
  kind: string
  size: number
  /** S.M.A.R.T. status; null if unreadable. */
  health: string | null
}

interface Link {
  name: string
  kind: string
  ip: string
  /** Mbit/s; null if unknown. */
  speed: number | null
}

interface Wifi {
  /** 0–100. */
  quality: number
  dbm: number
  /** GHz. */
  band: number
  standard: string
  /** Mbit/s. */
  rate: number
}

/** Disks and network: things that only need reading while this tab is being viewed. */
export interface Connections {
  disks: DiskModel[]
  /** Bytes per second; null on the first measurement. */
  io: { read: number; write: number } | null
  links: Link[]
  wifi: Wifi | null
  /** Total downloaded / uploaded since power-on, bytes. */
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
