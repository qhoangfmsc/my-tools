import { execFile } from 'node:child_process'
import { networkInterfaces } from 'node:os'
import { promisify } from 'node:util'
import { isLoopback, isVirtualInterface, networkId, parseArp, parseGateways, parseSsid, subnetOf } from '../../shared/lan'
import type { LanNetwork } from './hub'

const run = promisify(execFile)
const windows = process.platform === 'win32'

/** Runs a system command; an error or a long wait counts as no result (this is only auxiliary information). */
async function out(command: string, args: string[]): Promise<string> {
  try {
    return (await run(command, args, { timeout: 4000, windowsHide: true })).stdout
  } catch {
    return ''
  }
}

/** The router's MAC does not change, so ask only once per router address. */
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

/** MAC address of a device that just connected (it just talked to this machine so it is already in the ARP table). */
export async function clientMac(ip: string): Promise<string | null> {
  if (isLoopback(ip)) return null
  return parseArp(await out('arp', windows ? ['-a', ip] : ['-n', ip]), ip)
}

/** Networks this machine is connected to (virtual cards skipped). Each network is one room. */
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
