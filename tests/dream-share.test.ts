import { describe, expect, it } from 'vitest'
import { shareView, usedFileIds } from '../src/tools/dream/shared/share'
import type { Dream, Panel } from '../src/tools/dream/shared/types'

const panel = (audio?: Panel['audio']): Panel => ({ back: '', actors: [], front: '', caption: '', lines: [], effect: 'khong', audio })
const dream = (over: Partial<Dream> = {}): Dream => ({
  id: 'd', title: 'Mơ', pinned: false, cast: [], createdAt: '2026-12-09T00:00:00Z',
  parts: [{ id: 'p', text: '', images: [], cost: null, stale: false, pages: [{ layout: 'hai', panels: [panel({ music: 'file:aaaaaaaa-1', sounds: ['tieng-mua', 'file:bbbbbbbb-2'] }), panel({ music: 'yen' })] }] }],
  ...over
})

describe('chia sẻ truyện: file âm thanh', () => {
  it('chỉ liệt kê file mà truyện thật sự dùng (nhạc cả truyện, nhạc và tiếng từng khung)', () => {
    expect([...usedFileIds(dream({ music: 'file:cccccccc-3' }))].sort()).toEqual(['aaaaaaaa-1', 'bbbbbbbb-2', 'cccccccc-3'])
  })
  it('truyện không dùng file nào thì danh sách rỗng, và không gửi ghi chú riêng', () => {
    const view = shareView(dream({ note: 'bí mật', parts: [] }))
    expect(view.files).toEqual([])
    expect(JSON.stringify(view)).not.toContain('bí mật')
  })
  it('gửi lời giới thiệu của chủ truyện nhưng không gửi ghi chú riêng', () => {
    const view = shareView(dream({ blurb: 'Một giấc mơ về biển', note: 'riêng tư' }))
    expect(view.blurb).toBe('Một giấc mơ về biển')
    expect(JSON.stringify(view)).not.toContain('riêng tư')
  })
})
