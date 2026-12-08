import { describe, expect, it } from 'vitest'
import { parseUsage } from '../src/core/shared/claude-usage'
import { burstOut, faceBox, placeBubbles } from '../src/tools/dream/shared/bubbles'
import { LAYOUTS, layoutFor } from '../src/tools/dream/shared/layouts'
import { library, mergeCast, parseStory, snapshot } from '../src/tools/dream/shared/story'
import { applyMusic, holdOf, markersOf, moodTrack, musicChoices, musicTrack, segments, soundRefs, soundsOf } from '../src/tools/dream/shared/sound'
import { marksOf } from '../src/tools/dream/renderer/marks'
import { cleanSvg } from '../src/tools/dream/shared/svg'
import { DEFAULT_LOOK } from '../src/tools/dream/shared/types'

describe('lọc hình AI vẽ', () => {
  it('giữ hình, đổi id theo khung, bọc chuyển động', () => {
    const out = cleanSvg("<defs><linearGradient id='s'><stop offset='0' stop-color='#000'/></linearGradient></defs><rect class='bay' fill='url(#s)' width='9'/>", 'p-')
    expect(out).toContain('id="p-s"')
    expect(out).toContain('fill="url(#p-s)"')
    expect(out).toContain('<g class="dm-bay"><rect fill="url(#p-s)" width="9"></rect></g>')
  })

  it('bỏ mọi thứ chạy được hoặc trỏ ra ngoài', () => {
    const out = cleanSvg("<script>alert(1)</script><image href='http://x'/><rect onclick='a()' style='x' fill='url(http://x)'/><foreignObject><img src=x onerror=a()></foreignObject><text>a <b>& b</text>", 'p-')
    expect(out).toBe('<rect></rect><text>a &amp; b</text>')
  })

  it('tự đóng thẻ còn mở', () => {
    expect(cleanSvg('<g><g><circle r="1"/>', '')).toBe('<g><g><circle r="1"></circle></g></g>')
  })
})

describe('đọc truyện Claude trả về', () => {
  const panel = { back: "<rect width='1' height='1'/>", caption: 'a' }

  it('khung chia đủ chỗ cho mọi số lượng', () => {
    for (let count = 1; count <= 6; count++) expect(LAYOUTS[layoutFor('khong-co', count)]!.slots.length).toBeGreaterThanOrEqual(count)
    expect(layoutFor('ba-xien', 3)).toBe('ba-xien')
  })

  it('giá trị lạ thì về mặc định, trang quá nhiều khung thì tách', () => {
    const story = parseStory(`Đây: ${JSON.stringify({ pages: [{ layout: 'x', panels: Array(8).fill({ ...panel, effect: 'la', actors: [{ who: 'toi', pose: 'zzz' }] }) }] })}`)
    expect(story.pages.map((p) => p.panels.length)).toEqual([6, 2])
    expect(story.pages[0]!.panels[0]!.effect).toBe('khong')
    expect(story.pages[0]!.panels[0]!.actors[0]!.pose).toBe('dung')
  })

  it('sai định dạng thì báo rõ', () => {
    expect(() => parseStory('xin lỗi')).toThrow('sai định dạng')
  })

  it('vai cũ giữ ngoại hình, trừ khi sửa', () => {
    const old = [{ id: 'a', name: 'A', look: DEFAULT_LOOK }]
    const next = [{ id: 'a', name: 'A mới', look: DEFAULT_LOOK }]
    expect(mergeCast(old, next, false)[0]!.name).toBe('A')
    expect(mergeCast(old, next, true)[0]!.name).toBe('A mới')
  })
})

it('đọc được kết quả lệnh /usage', () => {
  const text = 'Current session: 5% used · resets Dec 8 at 6:09pm (Asia/Saigon)\nCurrent week (all models): 64% used · resets Dec 11 at 3:59pm (Asia/Saigon)'
  expect(parseUsage(text)).toEqual([{ label: 'Phiên 5 giờ', percent: 5, resets: 'Dec 8 at 6:09pm' }, { label: 'Tuần này', percent: 64, resets: 'Dec 11 at 3:59pm' }])
})

describe('xếp chữ trên trang', () => {
  const slot = LAYOUTS['bon-o']!.slots[0]!
  const actor = { who: 'toi', x: 140, y: 340, h: 220, pose: 'dung' as const, face: 'so' as const, flip: false }
  const line = { who: 'toi', text: 'Trời ơi cái gì đang bơi trên đầu mình vậy, chạy mau lên không thì không kịp đâu', x: 140, y: 190, kind: 'het' as const }

  it('không mất chữ nào, không đè nhau, không ra ngoài trang', () => {
    const [a, b] = placeBubbles([line, { ...line, kind: 'nghi' as const }], [actor], slot, [])
    expect(a!.rows.join(' ')).toBe(line.text.toLocaleUpperCase('vi'))
    expect(b!.rows.join(' ')).toBe(line.text)
    expect(a!.y + a!.h <= b!.y || b!.y + b!.h <= a!.y || a!.x + a!.w <= b!.x || b!.x + b!.w <= a!.x).toBe(true)
    for (const box of [a!, b!]) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.w).toBeLessThanOrEqual(600)
      expect(box.y + box.h).toBeLessThanOrEqual(800)
    }
  })

  it('tránh mặt người nói và chỉ đuôi về đó', () => {
    const [bubble] = placeBubbles([{ ...line, text: 'Ủa?', kind: 'noi' as const }], [actor], slot, [])
    const face = faceBox(actor, slot)
    expect(bubble!.y + bubble!.h <= face.y || bubble!.y >= face.y + face.h || bubble!.x + bubble!.w <= face.x || bubble!.x >= face.x + face.w).toBe(true)
    expect(bubble!.tail).not.toBeNull()
  })
})

it('nhân vật tràn khung luôn vượt ra ngoài thật', () => {
  const actor = { who: 'toi', x: 100, y: 300, h: 150, pose: 'dung' as const, face: 'vui' as const, flip: false, out: true }
  const [first, , lower] = LAYOUTS.nam!.slots
  expect(burstOut(actor, first!).y).toBeGreaterThan(first!.h)
  const up = burstOut({ ...actor, y: 220 }, lower!)
  expect(up.y - up.h).toBeLessThan(0)
  expect(burstOut({ ...actor, out: false }, lower!)).toEqual({ ...actor, out: false })
})

it('truyện chỉ chụp ngoại hình người có mặt, nhân vật tự tạo được ưu tiên', () => {
  const wife = { id: 'nv-1', name: 'Vợ', look: { ...DEFAULT_LOOK, gender: 'nu' as const } }
  const panel = { back: '', front: '', caption: '', effect: 'khong' as const, actors: [{ who: 'nv-1', x: 0, y: 0, h: 100, pose: 'dung' as const, face: 'vui' as const, flip: false }], lines: [{ who: 'toi', text: 'a', x: 0, y: 0 }] }
  const mine = library({ me: DEFAULT_LOOK, others: [wife, { ...wife, id: 'nv-2' }] })
  const roles = snapshot([{ layout: 'mot', panels: [panel] }], mine, [{ ...wife, name: 'AI đặt' }])
  expect(roles.map((r) => r.id)).toEqual(['nv-1', 'toi'])
  expect(roles[0]!.name).toBe('Vợ')
})

describe('âm thanh khi đọc truyện', () => {
  const panel = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'khong' as const }
  const sfx = (text: string) => [{ text, x: 0, y: 0, size: 30, angle: 0, color: '#ffffff' }]

  it('truyện cũ vẫn đoán được tiếng, tiếng cụ thể thay tiếng chung', () => {
    expect(soundsOf({ ...panel, effect: 'rung', sfx: sfx('THÌNH THỊCH') })).toEqual(['tim'])
    expect(soundsOf({ ...panel, effect: 'rung' })).toEqual(['ram'])
    expect(soundsOf({ ...panel, effect: 'mua', sounds: ['meo'] })).toEqual(['meo', 'mua'])
    expect(soundsOf(panel)).toEqual([])
  })

  it('khung không có dấu hiệu thì giữ nhạc đang phát', () => {
    const page = { layout: 'ba', panels: [panel, { ...panel, effect: 'toi' as const }, panel] }
    expect(moodTrack([page, { layout: 'mot', panels: [{ ...panel, mood: 'vui' as const }] }])).toEqual([['yen', 'so', 'so'], ['vui']])
  })

  it('tên tiếng lạ bị bỏ, tiếng đúng còn lại', () => {
    const story = parseStory(JSON.stringify({ pages: [{ panels: [{ back: '', mood: 'la', sounds: ['zzz', 'meo'] }] }] }))
    expect(story.pages[0]!.panels[0]).toMatchObject({ sounds: ['meo'] })
    expect(story.pages[0]!.panels[0]!.mood).toBeUndefined()
  })
})

describe('âm thanh người dùng tự chỉnh', () => {
  const panel = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'mua' as const }
  const files = [{ id: 'a', name: 'A' }]

  const from = (music: string) => ({ ...panel, audio: { music } })

  it('đoạn nhạc chạy tới đoạn kế, đoạn tự động thì theo cảnh', () => {
    const panels = [panel, panel, from('so'), panel, from('tu-dong')]
    const choices = musicChoices(panels, 'file:a', files)
    expect(choices).toEqual(['file:a', 'file:a', 'so', 'so', 'tu-dong'])
    expect(musicTrack(choices, ['vui', 'vui', 'vui', 'vui', 'buon'])).toEqual(['file:a', 'file:a', 'so', 'so', 'buon'])
  })

  it('chọn đoạn mới thì cắt đoạn cũ, không bao giờ chồng nhau', () => {
    const empty = Array<string>(8).fill('tu-dong')
    const first = applyMusic(empty, 2, 7, 'so')
    const second = applyMusic(first, 5, 7, 'gay-can')
    expect(segments(second)).toEqual([
      { from: 0, to: 1, music: 'tu-dong' },
      { from: 2, to: 4, music: 'so' },
      { from: 5, to: 7, music: 'gay-can' }
    ])
    expect(markersOf(second)).toEqual([[2, 'so'], [5, 'gay-can']])
    // Hai đoạn cùng nhạc đứng cạnh nhau thì gộp làm một.
    expect(markersOf(applyMusic(second, 5, 7, 'so'))).toEqual([[2, 'so']])
    expect(markersOf(applyMusic(second, 0, 7, 'tu-dong'))).toEqual([])
  })

  it('thời gian dừng: mặc định theo chữ, chỉnh rồi thì theo mình', () => {
    expect(holdOf(panel)).toBe(2.2)
    expect(holdOf({ ...panel, audio: { hold: 7 } })).toBe(7)
  })

  it('file đã xóa thì quay về mặc định, bỏ hết tiếng thì im', () => {
    expect(musicChoices([from('file:mat')], 'file:mat', files)).toEqual(['tu-dong'])
    expect(soundRefs(panel, files)).toEqual(['mua'])
    expect(soundRefs({ ...panel, audio: { sounds: [] } }, files)).toEqual([])
    expect(soundRefs({ ...panel, audio: { sounds: ['file:a', 'file:mat', 'meo'] } }, files)).toEqual(['file:a', 'meo'])
  })
})

it('danh sách khung: mỗi thứ đang áp dụng có một dấu riêng', () => {
  const plain = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'khong' as const }
  const busy = { ...plain, effect: 'rung' as const, audio: { sounds: ['meo', 'cho', 'tim'], hold: 5 } }
  const marks = marksOf([plain, busy], ['so', 'so'], 1, [])
  expect(marks.map((m) => m.title)).toEqual(['Nhạc nền: Rùng rợn', 'Tiếng động: Mèo', 'Tiếng động: Chó', 'Tiếng động: Tim đập', 'Hiệu ứng hình: Rung màn hình', 'Dừng 5 giây'])
  expect(marksOf([plain], ['tu-dong'], 0, [])).toEqual([])
})
