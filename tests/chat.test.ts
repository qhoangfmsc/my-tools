import { describe, expect, it, vi } from 'vitest'
import { avatarColor, batchMessages, chatNotices, chatRows, dayLabel, GROUP_GAP_MS, initialOf, NOTICE_BATCH_MS } from '../src/core/shared/chat'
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

describe('new-message notices', () => {
  it('one or two messages each get their own notice, titled by the sender (and the room on the host)', () => {
    expect(chatNotices([msg('Lan', T0, { text: 'chào' })])).toEqual([{ roomId: 'r', title: 'Lan', body: 'chào' }])
    expect(chatNotices([msg('Lan', T0), msg('Bình', T0)], () => 'Nhà mình').map((n) => n.title)).toEqual(['Lan · Nhà mình', 'Bình · Nhà mình'])
  })
  it('a burst becomes one summary with the count and the latest message, so nothing is lost', () => {
    const notices = chatNotices([msg('Lan', T0), msg('Lan', T0), msg('Bình', T0, { text: 'đi ăn không' })], () => 'Nhà mình')
    expect(notices).toEqual([{ roomId: 'r', title: 'Nhà mình', body: '3 tin nhắn mới · Bình: đi ăn không' }])
  })
  it('counts each room separately and shortens long messages', () => {
    const notices = chatNotices([msg('Lan', T0, { roomId: 'a', text: 'x'.repeat(300) }), ...[1, 2, 3].map(() => msg('Bình', T0, { roomId: 'b' }))])
    expect(notices).toHaveLength(2)
    expect(notices[0]!.body.length).toBeLessThanOrEqual(140)
    expect(notices[1]!.body).toMatch(/^3 tin nhắn mới/)
  })
  it('collects messages arriving close together into one batch', () => {
    vi.useFakeTimers()
    const batches: number[] = []
    const batch = batchMessages((list) => batches.push(list.length))
    batch.add([msg('Lan', T0)])
    vi.advanceTimersByTime(NOTICE_BATCH_MS / 2)
    batch.add([msg('Lan', T0), msg('Bình', T0)])
    vi.advanceTimersByTime(NOTICE_BATCH_MS)
    batch.add([msg('Lan', T0)])
    vi.advanceTimersByTime(NOTICE_BATCH_MS)
    expect(batches).toEqual([3, 1])
    vi.useRealTimers()
  })
})
