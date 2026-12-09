import { describe, expect, it } from 'vitest'
import { avatarColor, chatRows, dayLabel, GROUP_GAP_MS, initialOf } from '../src/core/shared/chat'
import type { LanMessage } from '../src/core/shared/lan'

const T0 = new Date(2026, 11, 9, 10, 0, 0).getTime()
let id = 0
const msg = (from: string, at: number, over: Partial<LanMessage> = {}): LanMessage => ({ id: ++id, roomId: 'r', from, name: from, host: false, text: 'x', at, ...over })

describe('laying out chat room messages', () => {
  it('consecutive messages from one person join into one cluster', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 1000), msg('lan', T0 + 2000)])
    expect(rows.map((r) => r.type)).toEqual(['day', 'group'])
    expect(rows[1]!.type === 'group' && rows[1]!.group.messages).toHaveLength(3)
  })
  it('a different person or a long gap splits the cluster', () => {
    const rows = chatRows([msg('lan', T0), msg('binh', T0 + 1000), msg('lan', T0 + 2000), msg('lan', T0 + 2000 + GROUP_GAP_MS + 1)])
    expect(rows.filter((r) => r.type === 'group')).toHaveLength(4)
  })
  it('share cards always stand alone, never merged with text messages', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 1000, { share: { id: 'abcdef', kind: 'garden', title: 'Vườn' } }), msg('lan', T0 + 2000)])
    expect(rows.filter((r) => r.type === 'group')).toHaveLength(3)
  })
  it('a new day inserts a date label and splits the cluster', () => {
    const rows = chatRows([msg('lan', T0), msg('lan', T0 + 86_400_000)])
    expect(rows.map((r) => r.type)).toEqual(['day', 'group', 'day', 'group'])
  })
  it('date label: today, yesterday, day/month, with the year if not this year', () => {
    expect([dayLabel(T0, T0), dayLabel(T0 - 86_400_000, T0), dayLabel(new Date(2026, 10, 3).getTime(), T0), dayLabel(new Date(2025, 10, 3).getTime(), T0)]).toEqual(['Hôm nay', 'Hôm qua', '3/11', '3/11/2025'])
  })
  it('avatar: colour fixed by name, first letter capitalised', () => {
    expect(avatarColor('Lan')).toEqual(avatarColor('Lan'))
    expect(avatarColor('Lan')).not.toEqual(avatarColor('Bình'))
    expect([initialOf('  mai'), initialOf('Đức'), initialOf('')]).toEqual(['M', 'Đ', '?'])
  })
})
