import { describe, expect, it } from 'vitest'
import { settingOwner, tableOwner } from '../src/core/shared/storage'
import { LAN_SETTINGS_KEY, defaultInvite, deviceKeys, cleanName, cleanText, isLoopback, isVirtualInterface, LAN_LIMITS, networkId, normalizeMac, parseArp, parseGateways, parseSsid, plainAddress, subnetOf } from '../src/core/shared/lan'

describe('tên và tin nhắn', () => {
  it('gọn tên, bỏ ký tự điều khiển, cắt đúng độ dài', () => {
    expect(cleanName('  Lan \n  Anh\u0007 ')).toBe('Lan Anh')
    expect(cleanName('   ', 'Khách')).toBe('Khách')
    expect(cleanName(42, 'Khách')).toBe('Khách')
    expect([...cleanName('x'.repeat(100))]).toHaveLength(LAN_LIMITS.name)
  })

  it('cắt theo ký tự chứ không cắt đôi chữ có dấu hay emoji', () => {
    const cut = cleanName('😀'.repeat(40))
    expect([...cut]).toHaveLength(LAN_LIMITS.name)
    expect(cut).not.toContain('�')
  })

  it('giữ xuống dòng trong tin, bỏ khoảng trắng thừa hai đầu', () => {
    expect(cleanText('  xin chào\r\nbạn  ')).toBe('xin chào\nbạn')
    expect(cleanText('\u0000')).toBe('')
    expect(cleanText(null)).toBe('')
    expect([...cleanText('a'.repeat(5000))]).toHaveLength(LAN_LIMITS.text)
  })
})

describe('nhận ra mạng', () => {
  it('chuẩn hoá địa chỉ MAC, bỏ địa chỉ rỗng hay quảng bá', () => {
    expect(normalizeMac('AA-BB-CC-DD-EE-0F')).toBe('aabbccddee0f')
    expect(normalizeMac('a:b:c:d:e:f')).toBe('0a0b0c0d0e0f')
    expect(normalizeMac('ff:ff:ff:ff:ff:ff')).toBeNull()
    expect(normalizeMac('00:00:00:00:00:00')).toBeNull()
    expect(normalizeMac('không phải mac')).toBeNull()
  })

  it('đọc MAC của router từ arp macOS và Windows, không nhầm .1 với .10', () => {
    const mac = '? (192.168.1.1) at 4c:ed:fb:12:34:56 on en0 ifscope [ethernet]\n? (192.168.1.10) at aa:bb:cc:dd:ee:ff on en0 ifscope [ethernet]'
    expect(parseArp(mac, '192.168.1.1')).toBe('4cedfb123456')
    const win = '  192.168.1.10          aa-bb-cc-dd-ee-ff     dynamic\n  192.168.1.1           4c-ed-fb-12-34-56     dynamic'
    expect(parseArp(win, '192.168.1.1')).toBe('4cedfb123456')
    expect(parseArp('? (192.168.1.10) at aa:bb:cc:dd:ee:ff on en0', '192.168.1.1')).toBeNull()
    expect(parseArp('(192.168.1.1) at (incomplete) on en0', '192.168.1.1')).toBeNull()
  })

  it('tìm router mặc định theo từng card mạng (macOS) hoặc từng địa chỉ (Windows)', () => {
    const mac = ['Destination        Gateway            Flags               Netif Expire', 'default            192.168.1.1        UGScg                 en0', 'default            link#17            UCSIg           bridge100      !', '127                127.0.0.1          UCS                   lo0'].join('\n')
    expect(parseGateways(mac)).toEqual([{ gateway: '192.168.1.1', iface: 'en0' }])
    const win = ['Network Destination        Netmask          Gateway       Interface  Metric', '          0.0.0.0          0.0.0.0      192.168.1.1    192.168.1.23     25', '        127.0.0.0        255.0.0.0         On-link         127.0.0.1    331'].join('\n')
    expect(parseGateways(win)).toEqual([{ gateway: '192.168.1.1', address: '192.168.1.23' }])
  })

  it('đọc tên Wi‑Fi, bỏ qua khi bị ẩn hoặc không kết nối', () => {
    expect(parseSsid('Current Wi-Fi Network: Nhà Mình')).toBe('Nhà Mình')
    expect(parseSsid('You are not associated with an AirPort network.')).toBeNull()
    expect(parseSsid('Current Wi-Fi Network: <redacted>')).toBeNull()
    expect(parseSsid('    Name  : Wi-Fi\n    SSID                   : Nhà Mình\n    BSSID                  : aa:bb:cc:dd:ee:ff')).toBe('Nhà Mình')
  })

  it('mã phòng theo router, không có router thì theo dải mạng', () => {
    expect(networkId('4cedfb123456', '192.168.1.23')).toBe('r-4cedfb123456')
    expect(networkId(null, '192.168.1.23')).toBe('s-192.168.1')
    expect(subnetOf('10.0.5.7')).toBe('10.0.5')
  })

  it('hai nhà cùng dải 192.168.1.x vẫn ra hai phòng khác nhau', () => {
    expect(networkId('aaaaaaaaaaaa', '192.168.1.5')).not.toBe(networkId('bbbbbbbbbbbb', '192.168.1.5'))
  })

  it('loại card ảo, giữ Wi‑Fi và mạng dây', () => {
    for (const name of ['utun3', 'awdl0', 'bridge100', 'vmnet8', 'docker0', 'vEthernet (WSL)', 'VirtualBox Host-Only Network']) expect(isVirtualInterface(name), name).toBe(true)
    for (const name of ['en0', 'en7', 'Wi-Fi', 'Ethernet']) expect(isVirtualInterface(name), name).toBe(false)
  })

  it('địa chỉ IPv4 bọc trong IPv6 và địa chỉ nội bộ', () => {
    expect(plainAddress('::ffff:192.168.1.5')).toBe('192.168.1.5')
    expect(isLoopback('127.0.0.1')).toBe(true)
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true)
    expect(isLoopback('192.168.1.5')).toBe(false)
  })
})

describe('dữ liệu của Kết nối được tính đúng vào dung lượng mini app', () => {
  const ids = ['may-tinh', 'ket-noi', 'voice-assistant']
  it('bảng Ket* và khoá cài đặt thuộc về ket-noi', () => {
    for (const table of ['KetRoom', 'KetMessage', 'KetDevice']) expect(tableOwner(table, ids), table).toBe('ket-noi')
    expect(settingOwner(LAN_SETTINGS_KEY, ids)).toBe('ket-noi')
  })
})

describe('nhận ra thiết bị và lời mời', () => {
  it('dấu hiệu thiết bị: mã trình duyệt + MAC, không có MAC thì IP', () => {
    expect(deviceKeys({ id: 'abc', mac: 'aabbccddeeff', address: '192.168.1.9' })).toEqual(['d-abc', 'm-aabbccddeeff'])
    expect(deviceKeys({ id: 'abc', mac: '', address: '192.168.1.9' })).toEqual(['d-abc', 'i-192.168.1.9'])
  })

  it('đổi mã trình duyệt nhưng cùng MAC thì vẫn trùng một dấu hiệu', () => {
    const a = deviceKeys({ id: 'a', mac: 'aabbccddeeff', address: '192.168.1.9' })
    const b = deviceKeys({ id: 'b', mac: 'aabbccddeeff', address: '192.168.1.20' })
    expect(a.some((key) => b.includes(key))).toBe(true)
  })

  it('lời nhắn mặc định nhắc tên phòng và điều kiện cùng mạng', () => {
    // Lời nhắn vui vẻ, không nhắc tên mạng (thường là địa chỉ IP).
    expect(defaultInvite('Mạng 192.168.0.x')).not.toContain('192.168')
    expect(defaultInvite('Nhà mình')).toContain('Wi‑Fi')
  })
})
