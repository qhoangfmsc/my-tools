/**
 * Pure rules of the local network (chat room, devices): touches neither Electron nor the DOM so the server, the web page
 * on a phone and the tests all share them.
 */
import { shareHeadline } from './share-cards'

/** Default server port; if busy, try the next one. */
export const LAN_PORT = 47321

/** Settings key of the room server. Starts with the Chat room mini app id (`chat-room`) so it counts toward that app's storage. */
export const LAN_SETTINGS_KEY = 'chat-room-host'

export const LAN_LIMITS = {
  name: 24,
  text: 1000,
  /** Number of messages kept in each room. */
  history: 500,
  /** Number of messages sent to a device that just joined the room. */
  replay: 100,
  /** Sending more than this many messages within `burstMs` gets a temporary block. */
  burst: 6,
  burstMs: 5000
} as const

/** Room: each network (router) is one room. */
export interface LanRoom {
  id: string
  name: string
}

export interface LanMember {
  /** Public id (not the device's secret id). */
  id: string
  name: string
  host: boolean
}

/** One item a mini app shares into the room; `kind` picks the handler (server) and the UI (web page). */
export interface LanShareInfo {
  id: string
  kind: string
  title: string
}

export interface LanMessage {
  id: number
  roomId: string
  /** Public id of the sender. */
  from: string
  name: string
  host: boolean
  text: string
  at: number
  /** If present, this is an invite card that opens a shared item. */
  share?: LanShareInfo
}

/** Public id of the room host (the machine running Our World). */
export const HOST_ID = 'host'

/** A member as the host sees them: also knows the address of the joining machine. */
interface LanMemberView extends LanMember {
  address: string
  /** MAC address (no separators, lowercase); empty if the host cannot read it. */
  mac: string
}

export interface LanRoomView extends LanRoom {
  /** This network is connected (the host is on that network) so it can be joined. */
  online: boolean
  /** Address for others to open (put into the QR code); null if the network is not connected. */
  url: string | null
  members: LanMemberView[]
}

/** Data for a mini app's "share to room" window: whether the server is open, which rooms can be chosen, and where it has been shared. */
export interface LanShareChoices {
  running: boolean
  rooms: { id: string; name: string }[]
  shares: { id: string; roomId: string; roomName: string }[]
}

/** A shared item as the host sees it. */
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
  /** Why it cannot run (port busy, blocked…), null if fine. */
  error: string | null
  hostName: string
  rooms: LanRoomView[]
  blocked: LanBlockedView[]
  shares: LanShareView[]
}

/** What the host needs to know right away: the list changed, there is a new message, or a room's history was wiped. */
export type LanHostEvent = { type: 'status'; status: LanStatus } | { type: 'message'; message: LanMessage } | { type: 'cleared'; roomId: string }

const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g

/** Display name: trims whitespace, drops control characters, cut to fit; empty uses `fallback`. */
export function cleanName(raw: unknown, fallback = ''): string {
  const text = typeof raw === 'string' ? raw.replace(CONTROL, '').replace(/\s+/g, ' ').trim() : ''
  return [...text].slice(0, LAN_LIMITS.name).join('').trim() || fallback
}

/** Message content: keeps line breaks, drops control characters; empty returns an empty string. */
export function cleanText(raw: unknown): string {
  const text = typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').replace(CONTROL, '').trim() : ''
  return [...text].slice(0, LAN_LIMITS.text).join('')
}

/** `::ffff:192.168.1.5` → `192.168.1.5`. */
export const plainAddress = (address: string): string => address.replace(/^::ffff:/i, '')

export const isLoopback = (address: string): boolean => /^(127\.|::1$)/.test(plainAddress(address))

/** `aa-bb-cc-dd-ee-ff`, `a:b:c:d:e:f` → `aabbccddeeff`; null if it is not a MAC address. */
export function normalizeMac(raw: string): string | null {
  const parts = raw.trim().toLowerCase().split(/[:-]/)
  if (parts.length !== 6 || parts.some((p) => !/^[0-9a-f]{1,2}$/.test(p))) return null
  const mac = parts.map((p) => p.padStart(2, '0')).join('')
  return /^(00)+$|^(ff)+$/.test(mac) ? null : mac
}

/** The MAC address of `ip` in the output of the `arp` command (both macOS and Windows). */
export function parseArp(output: string, ip: string): string | null {
  for (const line of output.split('\n')) {
    if (!line.includes(ip)) continue
    const found = line.match(/(?:[0-9a-f]{1,2}[:-]){5}[0-9a-f]{1,2}/i)
    const at = line.indexOf(ip)
    // Avoids wrongly matching 192.168.1.1 with 192.168.1.10.
    if (found && !/\d/.test(line.charAt(at + ip.length))) return normalizeMac(found[0])
  }
  return null
}

export interface Gateway {
  gateway: string
  /** macOS reports by network card name. */
  iface?: string
  /** Windows reports by the machine's address on that card. */
  address?: string
}

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

/** Default gateways (routers) in the output of `netstat -rn -f inet` (macOS) or `route print -4` (Windows). */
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
 * The Wi‑Fi name in the output of `networksetup -getairportnetwork` (macOS) or `netsh wlan show interfaces` (Windows);
 * null if it cannot be read (permission not granted, wired network).
 */
export function parseSsid(output: string): string | null {
  const name = output.match(/Current Wi-?Fi Network:\s*(.+)/i)?.[1] ?? output.match(/^\s*SSID\s*:\s*(.+)$/m)?.[1]
  const clean = name?.trim()
  return clean && !/redacted/i.test(clean) ? clean : null
}

/** Network prefix of a /24 address (enough for home networks): `192.168.1.23` → `192.168.1`. */
export const subnetOf = (address: string): string => address.split('.').slice(0, 3).join('.')

/** Room id: prefers the router's MAC address so two homes on the same 192.168.1.x range do not get mixed up. */
export const networkId = (routerMac: string | null, address: string): string => (routerMac ? `r-${routerMac}` : `s-${subnetOf(address)}`)

/** Virtual cards (Docker, virtual machines, VPN, AirDrop…) are not a "network" to enter a room. */
export const isVirtualInterface = (name: string): boolean =>
  /^(lo|utun|awdl|llw|bridge|vmnet|vboxnet|docker|veth|br-|tun|tap|anpi|ap\d|gif|stf)/i.test(name) || /virtual|vethernet|vmware|vbox|hyper-v|wsl|loopback|tailscale|zerotier/i.test(name)

/**
 * The signs that identify a device: an id in the browser (lost if page data is cleared) and the machine's MAC address
 * (much harder to change), using the IP address if the MAC cannot be read. Two devices sharing **any** sign are one
 * machine, used for the cooldown so neither rejoining nor clearing page data can get around it.
 */
export function deviceKeys(device: { id: string; mac: string; address: string }): string[] {
  return [`d-${device.id}`, device.mac ? `m-${device.mac}` : `i-${device.address}`]
}

/** Card shown when pasting the room link into a messaging app: title follows the room name (each mini app's card is in `share-cards.ts`). */
export const roomCardTitle = (room: string): string => shareHeadline('room', `Vào phòng “${room}” trên Our World`)

/** Default message when sharing the room link; the sharer can edit it. */
export const defaultInvite = (_room: string): string => shareHeadline('room', 'Vào phòng Our World cùng mình nha! 🌏 Bấm link lúc bạn đang dùng chung Wi‑Fi với mình là vào được liền, có truyện và vườn cây đang chờ nè ✨')

/** Id of a shared item in the `/s/<id>` path; null if it is not a share path. */
export const shareIdOf = (pathname: string): string | null => pathname.match(/^\/s\/([A-Za-z0-9_-]{6,40})\/?$/)?.[1] ?? null

/** Paths in the web page: the room chat and each shared item. */
export const lanPaths = { chat: '/', share: (id: string) => `/s/${encodeURIComponent(id)}` } as const
