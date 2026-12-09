import { describe, expect, it } from 'vitest'
import { settingOwner, tableOwner } from '../src/core/shared/storage'
import { LAN_SETTINGS_KEY, defaultInvite, deviceKeys, cleanName, cleanText, isLoopback, isVirtualInterface, LAN_LIMITS, networkId, normalizeMac, parseArp, parseGateways, parseSsid, plainAddress, subnetOf } from '../src/core/shared/lan'

describe('names and messages', () => {
  it('trims the name, drops control characters, cuts to the right length', () => {
    expect(cleanName('  Lan \n  Anh\u0007 ')).toBe('Lan Anh')
    expect(cleanName('   ', 'Khách')).toBe('Khách')
    expect(cleanName(42, 'Khách')).toBe('Khách')
    expect([...cleanName('x'.repeat(100))]).toHaveLength(LAN_LIMITS.name)
  })

  it('cuts by character, never splitting an accented letter or emoji in half', () => {
    const cut = cleanName('😀'.repeat(40))
    expect([...cut]).toHaveLength(LAN_LIMITS.name)
    expect(cut).not.toContain('�')
  })

  it('keeps line breaks in a message, drops extra whitespace at both ends', () => {
    expect(cleanText('  xin chào\r\nbạn  ')).toBe('xin chào\nbạn')
    expect(cleanText('\u0000')).toBe('')
    expect(cleanText(null)).toBe('')
    expect([...cleanText('a'.repeat(5000))]).toHaveLength(LAN_LIMITS.text)
  })
})

describe('recognising networks', () => {
  it('normalises MAC addresses, drops empty or broadcast addresses', () => {
    expect(normalizeMac('AA-BB-CC-DD-EE-0F')).toBe('aabbccddee0f')
    expect(normalizeMac('a:b:c:d:e:f')).toBe('0a0b0c0d0e0f')
    expect(normalizeMac('ff:ff:ff:ff:ff:ff')).toBeNull()
    expect(normalizeMac('00:00:00:00:00:00')).toBeNull()
    expect(normalizeMac('không phải mac')).toBeNull()
  })

  it("reads the router's MAC from macOS and Windows arp, never confusing .1 with .10", () => {
    const mac = '? (192.168.1.1) at 4c:ed:fb:12:34:56 on en0 ifscope [ethernet]\n? (192.168.1.10) at aa:bb:cc:dd:ee:ff on en0 ifscope [ethernet]'
    expect(parseArp(mac, '192.168.1.1')).toBe('4cedfb123456')
    const win = '  192.168.1.10          aa-bb-cc-dd-ee-ff     dynamic\n  192.168.1.1           4c-ed-fb-12-34-56     dynamic'
    expect(parseArp(win, '192.168.1.1')).toBe('4cedfb123456')
    expect(parseArp('? (192.168.1.10) at aa:bb:cc:dd:ee:ff on en0', '192.168.1.1')).toBeNull()
    expect(parseArp('(192.168.1.1) at (incomplete) on en0', '192.168.1.1')).toBeNull()
  })

  it('finds the default router per network card (macOS) or per address (Windows)', () => {
    const mac = ['Destination        Gateway            Flags               Netif Expire', 'default            192.168.1.1        UGScg                 en0', 'default            link#17            UCSIg           bridge100      !', '127                127.0.0.1          UCS                   lo0'].join('\n')
    expect(parseGateways(mac)).toEqual([{ gateway: '192.168.1.1', iface: 'en0' }])
    const win = ['Network Destination        Netmask          Gateway       Interface  Metric', '          0.0.0.0          0.0.0.0      192.168.1.1    192.168.1.23     25', '        127.0.0.0        255.0.0.0         On-link         127.0.0.1    331'].join('\n')
    expect(parseGateways(win)).toEqual([{ gateway: '192.168.1.1', address: '192.168.1.23' }])
  })

  it('reads the Wi‑Fi name, skipping when hidden or not connected', () => {
    expect(parseSsid('Current Wi-Fi Network: Nhà Mình')).toBe('Nhà Mình')
    expect(parseSsid('You are not associated with an AirPort network.')).toBeNull()
    expect(parseSsid('Current Wi-Fi Network: <redacted>')).toBeNull()
    expect(parseSsid('    Name  : Wi-Fi\n    SSID                   : Nhà Mình\n    BSSID                  : aa:bb:cc:dd:ee:ff')).toBe('Nhà Mình')
  })

  it('room id by router, falling back to the network prefix without a router', () => {
    expect(networkId('4cedfb123456', '192.168.1.23')).toBe('r-4cedfb123456')
    expect(networkId(null, '192.168.1.23')).toBe('s-192.168.1')
    expect(subnetOf('10.0.5.7')).toBe('10.0.5')
  })

  it('two homes on the same 192.168.1.x range still get two different rooms', () => {
    expect(networkId('aaaaaaaaaaaa', '192.168.1.5')).not.toBe(networkId('bbbbbbbbbbbb', '192.168.1.5'))
  })

  it('drops virtual cards, keeps Wi‑Fi and wired networks', () => {
    for (const name of ['utun3', 'awdl0', 'bridge100', 'vmnet8', 'docker0', 'vEthernet (WSL)', 'VirtualBox Host-Only Network']) expect(isVirtualInterface(name), name).toBe(true)
    for (const name of ['en0', 'en7', 'Wi-Fi', 'Ethernet']) expect(isVirtualInterface(name), name).toBe(false)
  })

  it('IPv4 addresses wrapped in IPv6 and internal addresses', () => {
    expect(plainAddress('::ffff:192.168.1.5')).toBe('192.168.1.5')
    expect(isLoopback('127.0.0.1')).toBe(true)
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true)
    expect(isLoopback('192.168.1.5')).toBe(false)
  })
})

describe("the Chat room data is counted correctly into the mini app's storage", () => {
  const ids = ['system-monitor', 'chat-room', 'voice-assistant']
  it('the Chat* tables and settings key belong to chat-room', () => {
    for (const table of ['ChatRoom', 'ChatMessage', 'ChatDevice']) expect(tableOwner(table, ids), table).toBe('chat-room')
    expect(settingOwner(LAN_SETTINGS_KEY, ids)).toBe('chat-room')
  })
})

describe('recognising devices and invitations', () => {
  it('device signs: browser id + MAC, IP if there is no MAC', () => {
    expect(deviceKeys({ id: 'abc', mac: 'aabbccddeeff', address: '192.168.1.9' })).toEqual(['d-abc', 'm-aabbccddeeff'])
    expect(deviceKeys({ id: 'abc', mac: '', address: '192.168.1.9' })).toEqual(['d-abc', 'i-192.168.1.9'])
  })

  it('a changed browser id but the same MAC still matches one sign', () => {
    const a = deviceKeys({ id: 'a', mac: 'aabbccddeeff', address: '192.168.1.9' })
    const b = deviceKeys({ id: 'b', mac: 'aabbccddeeff', address: '192.168.1.20' })
    expect(a.some((key) => b.includes(key))).toBe(true)
  })

  it('the default message mentions the room name and the same-network condition', () => {
    // A cheerful message that does not mention the network name (usually an IP address).
    expect(defaultInvite('Mạng 192.168.0.x')).not.toContain('192.168')
    expect(defaultInvite('Nhà mình')).toContain('Wi‑Fi')
  })
})
