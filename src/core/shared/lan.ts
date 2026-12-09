/**
 * Luật thuần của mạng nội bộ (phòng chat, thiết bị): không đụng Electron hay DOM nên máy chủ, trang web
 * trên điện thoại và test đều dùng chung.
 */

/** Cổng mặc định của máy chủ; bận thì thử cổng kế tiếp. */
export const LAN_PORT = 47321

/** Khoá cài đặt của máy chủ phòng. Bắt đầu bằng mã mini app Kết nối để được tính vào dung lượng của app đó. */
export const LAN_SETTINGS_KEY = 'ket-noi-host'

export const LAN_LIMITS = {
  name: 24,
  text: 1000,
  /** Số tin giữ lại trong mỗi phòng. */
  history: 500,
  /** Số tin gửi cho thiết bị vừa vào phòng. */
  replay: 100,
  /** Gửi quá chừng này tin trong khoảng `burstMs` thì bị chặn tạm. */
  burst: 6,
  burstMs: 5000
} as const

/** Phòng: mỗi mạng (router) là một phòng. */
export interface LanRoom {
  id: string
  name: string
}

export interface LanMember {
  /** Mã công khai (không phải mã bí mật của thiết bị). */
  id: string
  name: string
  host: boolean
}

/** Một mục mini app chia sẻ vào phòng; `kind` chọn bộ xử lý (máy chủ) và giao diện (trang web). */
export interface LanShareInfo {
  id: string
  kind: string
  title: string
}

export interface LanMessage {
  id: number
  roomId: string
  /** Mã công khai của người gửi. */
  from: string
  name: string
  host: boolean
  text: string
  at: number
  /** Có thì đây là thẻ mời mở một mục chia sẻ. */
  share?: LanShareInfo
}

/** Mã công khai của chủ phòng (máy đang chạy Our Globe). */
export const HOST_ID = 'host'

/** Thành viên như host nhìn thấy: biết thêm địa chỉ máy đang vào. */
export interface LanMemberView extends LanMember {
  address: string
  /** Địa chỉ MAC (viết liền, chữ thường); rỗng nếu host không đọc được. */
  mac: string
}

export interface LanRoomView extends LanRoom {
  /** Mạng này đang kết nối (host đang ở trong mạng đó) nên vào được. */
  online: boolean
  /** Địa chỉ cho người khác mở (đưa vào mã QR); null nếu mạng đang không kết nối. */
  url: string | null
  members: LanMemberView[]
}

/** Dữ liệu cho cửa sổ "chia sẻ vào phòng" của mini app: máy chủ có mở không, phòng nào chọn được, đã chia sẻ vào đâu. */
export interface LanShareChoices {
  running: boolean
  rooms: { id: string; name: string }[]
  shares: { id: string; roomId: string; roomName: string }[]
}

/** Mục đang chia sẻ như host nhìn thấy. */
export interface LanShareView extends LanShareInfo {
  key: string
  roomId: string
  roomName: string
  createdAt: number
}

export interface LanBlockedView {
  id: string
  name: string
  address: string
  mac: string
}

export interface LanStatus {
  running: boolean
  port: number | null
  /** Lý do chưa chạy được (cổng bận, bị chặn…), null nếu ổn. */
  error: string | null
  hostName: string
  rooms: LanRoomView[]
  blocked: LanBlockedView[]
  shares: LanShareView[]
}

/** Việc host cần biết ngay: danh sách đổi, hoặc có tin mới. */
export type LanHostEvent = { type: 'status'; status: LanStatus } | { type: 'message'; message: LanMessage }

const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g

/** Tên hiển thị: gọn khoảng trắng, bỏ ký tự điều khiển, cắt cho vừa; rỗng thì dùng `fallback`. */
export function cleanName(raw: unknown, fallback = ''): string {
  const text = typeof raw === 'string' ? raw.replace(CONTROL, '').replace(/\s+/g, ' ').trim() : ''
  return [...text].slice(0, LAN_LIMITS.name).join('').trim() || fallback
}

/** Nội dung tin: giữ xuống dòng, bỏ ký tự điều khiển; rỗng thì trả chuỗi rỗng. */
export function cleanText(raw: unknown): string {
  const text = typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').replace(CONTROL, '').trim() : ''
  return [...text].slice(0, LAN_LIMITS.text).join('')
}

/** `::ffff:192.168.1.5` → `192.168.1.5`. */
export const plainAddress = (address: string): string => address.replace(/^::ffff:/i, '')

export const isLoopback = (address: string): boolean => /^(127\.|::1$)/.test(plainAddress(address))

/** `aa-bb-cc-dd-ee-ff`, `a:b:c:d:e:f` → `aabbccddeeff`; không phải địa chỉ MAC thì null. */
export function normalizeMac(raw: string): string | null {
  const parts = raw.trim().toLowerCase().split(/[:-]/)
  if (parts.length !== 6 || parts.some((p) => !/^[0-9a-f]{1,2}$/.test(p))) return null
  const mac = parts.map((p) => p.padStart(2, '0')).join('')
  return /^(00)+$|^(ff)+$/.test(mac) ? null : mac
}

/** Địa chỉ MAC của `ip` trong kết quả lệnh `arp` (cả macOS lẫn Windows). */
export function parseArp(output: string, ip: string): string | null {
  for (const line of output.split('\n')) {
    if (!line.includes(ip)) continue
    const found = line.match(/(?:[0-9a-f]{1,2}[:-]){5}[0-9a-f]{1,2}/i)
    const at = line.indexOf(ip)
    // Tránh khớp nhầm 192.168.1.1 với 192.168.1.10.
    if (found && !/\d/.test(line.charAt(at + ip.length))) return normalizeMac(found[0])
  }
  return null
}

export interface Gateway {
  gateway: string
  /** macOS cho biết theo tên card mạng. */
  iface?: string
  /** Windows cho biết theo địa chỉ của máy trên card đó. */
  address?: string
}

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

/** Các cổng mặc định (router) trong kết quả `netstat -rn -f inet` (macOS) hoặc `route print -4` (Windows). */
export function parseGateways(output: string): Gateway[] {
  const found: Gateway[] = []
  for (const line of output.split('\n')) {
    const cols = line.trim().split(/\s+/)
    // macOS: default <gateway> <flags> <netif> [expire]
    if (cols[0] === 'default' && IPV4.test(cols[1] ?? '') && cols[3]) found.push({ gateway: cols[1]!, iface: cols[3] })
    // Windows: 0.0.0.0 0.0.0.0 <gateway> <interface> <metric>
    else if (cols[0] === '0.0.0.0' && cols[1] === '0.0.0.0' && IPV4.test(cols[2] ?? '') && IPV4.test(cols[3] ?? '')) found.push({ gateway: cols[2]!, address: cols[3] })
  }
  return found
}

/**
 * Tên Wi‑Fi trong kết quả `networksetup -getairportnetwork` (macOS) hoặc `netsh wlan show interfaces` (Windows);
 * không đọc được (chưa cấp quyền, mạng dây) thì null.
 */
export function parseSsid(output: string): string | null {
  const name = output.match(/Current Wi-?Fi Network:\s*(.+)/i)?.[1] ?? output.match(/^\s*SSID\s*:\s*(.+)$/m)?.[1]
  const clean = name?.trim()
  return clean && !/redacted/i.test(clean) ? clean : null
}

/** Dải mạng của một địa chỉ /24 (đủ dùng cho mạng gia đình): `192.168.1.23` → `192.168.1`. */
export const subnetOf = (address: string): string => address.split('.').slice(0, 3).join('.')

/** Mã phòng: ưu tiên địa chỉ MAC của router để hai nhà cùng dải 192.168.1.x không bị lẫn. */
export const networkId = (routerMac: string | null, address: string): string => (routerMac ? `r-${routerMac}` : `s-${subnetOf(address)}`)

/** Card ảo (Docker, máy ảo, VPN, AirDrop…) không phải một "mạng" để vào phòng. */
export const isVirtualInterface = (name: string): boolean =>
  /^(lo|utun|awdl|llw|bridge|vmnet|vboxnet|docker|veth|br-|tun|tap|anpi|ap\d|gif|stf)/i.test(name) || /virtual|vethernet|vmware|vbox|hyper-v|wsl|loopback|tailscale|zerotier/i.test(name)

/**
 * Những dấu hiệu nhận ra một thiết bị: mã trong trình duyệt (xoá dữ liệu trang là mất) và địa chỉ MAC của máy
 * (khó đổi hơn nhiều), không đọc được MAC thì dùng địa chỉ IP. Hai thiết bị trùng **bất kỳ** dấu hiệu nào là một
 * máy, dùng cho thời gian chờ (cooldown) để thoát vào phòng lại hay xoá dữ liệu trang đều không lách được.
 */
export function deviceKeys(device: { id: string; mac: string; address: string }): string[] {
  return [`d-${device.id}`, device.mac ? `m-${device.mac}` : `i-${device.address}`]
}

/** Thiệp mời hiện ra khi dán link vào ứng dụng nhắn tin (thẻ Open Graph) và lời nhắn mặc định kèm theo. */
export const LAN_CARD = {
  /** Ảnh thiệp, nằm trong `src/core/renderer/public/`. */
  image: '/og-card.jpg',
  title: (room: string) => `Vào phòng “${room}” trên Our Globe`,
  description: 'Chat cùng nhau, đọc truyện cùng nhau, chăm sóc vườn cây. Chỉ vào được khi bạn dùng chung mạng với máy chủ.'
} as const

/** Lời nhắn mặc định khi chia sẻ link phòng; người chia sẻ sửa lại được. */
export const defaultInvite = (_room: string): string => 'Vào phòng chat Our Globe cùng mình nha! 🌏 Bấm link lúc bạn đang dùng chung Wi‑Fi với mình là vào được liền, có truyện và vườn cây đang chờ nè ✨'

/** Mã mục chia sẻ trong đường dẫn `/s/<id>`; không phải đường dẫn chia sẻ thì null. */
export const shareIdOf = (pathname: string): string | null => pathname.match(/^\/s\/([A-Za-z0-9_-]{6,40})\/?$/)?.[1] ?? null

/** Đường dẫn trong trang web: chat của phòng và từng mục được chia sẻ. */
export const lanPaths = { chat: '/', share: (id: string) => `/s/${encodeURIComponent(id)}` } as const
