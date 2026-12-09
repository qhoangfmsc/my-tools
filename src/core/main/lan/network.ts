import { execFile } from 'node:child_process'
import { networkInterfaces } from 'node:os'
import { promisify } from 'node:util'
import { isLoopback, isVirtualInterface, networkId, parseArp, parseGateways, parseSsid, subnetOf } from '../../shared/lan'
import type { LanNetwork } from './hub'

const run = promisify(execFile)
const windows = process.platform === 'win32'

/** Chạy lệnh hệ thống, lỗi hay quá lâu thì coi như không có kết quả (đây chỉ là thông tin phụ). */
async function out(command: string, args: string[]): Promise<string> {
  try {
    return (await run(command, args, { timeout: 4000, windowsHide: true })).stdout
  } catch {
    return ''
  }
}

/** MAC của router không đổi nên chỉ hỏi một lần cho mỗi địa chỉ router. */
const routers = new Map<string, string>()
async function routerMac(gateway: string): Promise<string | null> {
  const known = routers.get(gateway)
  if (known) return known
  const mac = parseArp(await out('arp', windows ? ['-a', gateway] : ['-n', gateway]), gateway)
  if (mac) routers.set(gateway, mac)
  return mac
}

async function wifiName(iface: string): Promise<string | null> {
  if (process.platform === 'darwin') return parseSsid(await out('networksetup', ['-getairportnetwork', iface]))
  if (windows && /wi-?fi|wlan|wireless/i.test(iface)) return parseSsid(await out('netsh', ['wlan', 'show', 'interfaces']))
  return null
}

/** Địa chỉ MAC của một thiết bị vừa nối vào (nó vừa nói chuyện với máy này nên đã có trong bảng ARP). */
export async function clientMac(ip: string): Promise<string | null> {
  if (isLoopback(ip)) return null
  return parseArp(await out('arp', windows ? ['-a', ip] : ['-n', ip]), ip)
}

/** Các mạng máy này đang kết nối (bỏ card ảo). Mỗi mạng là một phòng. */
export async function readNetworks(): Promise<LanNetwork[]> {
  const gateways = parseGateways(await out(windows ? 'route' : 'netstat', windows ? ['print', '-4'] : ['-rn', '-f', 'inet']))
  const found: LanNetwork[] = []
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    if (isVirtualInterface(name)) continue
    for (const a of addresses ?? []) {
      if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue
      const gateway = gateways.find((g) => g.iface === name || g.address === a.address)?.gateway
      const mac = gateway ? await routerMac(gateway) : null
      found.push({ id: networkId(mac, a.address), name: (await wifiName(name)) ?? `Mạng ${subnetOf(a.address)}.x`, address: a.address })
    }
  }
  return found
}
