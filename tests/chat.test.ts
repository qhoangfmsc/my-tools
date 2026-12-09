import { describe, expect, it } from 'vitest'
import { avatarColor, chatRows, dayLabel, GROUP_GAP_MS, initialOf } from '../src/core/shared/chat'
import type { LanMessage } from '../src/core/shared/lan'

const T0 = new Date(2026, 11, 9, 10, 0, 0).getTime()
let id = 0
const msg = (from: string, at: number, over: Partial<LanMessage> = {}): LanMessage => ({ id: ++id, roomId: 'r', from, name: from, host: false, text: 'x', at, ...over })

describe('xếp tin nhắn của phòng chat', () => {
  it('tin liền nhau của cùng một người nối thành một cụm', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 1000), msg('lan', T0 + 2000)])
    expect(rows.map((r) => r.type)).toEqual(['day', 'group'])
    expect(rows[1]!.type === 'group' && rows[1]!.group.messages).toHaveLength(3)
  })
  it('đổi người hoặc cách nhau quá lâu thì tách cụm', () => {
    const rows = chatRows([msg('lan', T0), msg('binh', T0 + 1000), msg('lan', T0 + 2000), msg('lan', T0 + 2000 + GROUP_GAP_MS + 1)])
    expect(rows.filter((r) => r.type === 'group')).toHaveLength(4)
  })
  it('thẻ chia sẻ luôn đứng riêng, không bị gộp với tin chữ', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 1000, { share: { id: 'abcdef', kind: 'garden', title: 'Vườn' } }), msg('lan', T0 + 2000)])
    expect(rows.filter((r) => r.type === 'group')).toHaveLength(3)
  })
  it('sang ngày mới thì chèn nhãn ngày và tách cụm', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 86_400_000)])
    expect(rows.map((r) => r.type)).toEqual(['day', 'group', 'day', 'group'])
  })
  it('nhãn ngày: hôm nay, hôm qua, ngày/tháng, có năm nếu khác năm nay', () => {
    expect([dayLabel(T0, T0), dayLabel(T0 - 86_400_000, T0), dayLabel(new Date(2026, 10, 3).getTime(), T0), dayLabel(new Date(2025, 10, 3).getTime(), T0)]).toEqual(['Hôm nay', 'Hôm qua', '3/11', '3/11/2025'])
  })
  it('ảnh đại diện: màu cố định theo tên, chữ cái đầu viết hoa', () => {
    expect(avatarColor('Lan')).toEqual(avatarColor('Lan'))
    expect(avatarColor('Lan')).not.toEqual(avatarColor('Bình'))
    expect([initialOf('  mai'), initialOf('Đức'), initialOf('')]).toEqual(['M', 'Đ', '?'])
  })
})
