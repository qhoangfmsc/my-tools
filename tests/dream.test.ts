import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseUsage } from '../src/core/shared/claude-usage'
import { burstOut, faceBox, placeBubbles } from '../src/tools/dream/shared/bubbles'
import { LAYOUTS, layoutFor } from '../src/tools/dream/shared/layouts'
import { library, lookSchema, mergeCast, parsePortrait, parseRedraw, parseStory, promptFor, promptForRedraw, replacePanels, snapshot } from '../src/tools/dream/shared/story'
import { paperChoices, pagePapers } from '../src/tools/dream/shared/paper'
import { applyRange, markersOf, segments } from '../src/tools/dream/shared/ranges'
import { holdOf, moodTrack, musicChoices, musicTrack, soundRefs, soundsOf } from '../src/tools/dream/shared/sound'
import { marksOf } from '../src/tools/dream/renderer/marks'
import { PAIRS, pairUp } from '../src/tools/dream/renderer/pairs'
import { cleanSvg } from '../src/tools/dream/shared/svg'
import { parseInvent, parseSplit, promptForInvent, promptForSplit } from '../src/tools/dream/shared/plot'
import { LEGACY, upgradeDreamData, upgradeSettings } from '../src/tools/dream/shared/upgrade'
import { ACTS, BEARDS, BLUSHES, BUBBLES, BUILDS, DEFAULT_LOOK, EFFECTS, EXTRAS, EYE_SHAPES, FACES, GENDERS, GLASSES, HAIRS, HEIGHTS, LIPS, MOODS, MOVES, NOSES, POSES, SOUNDS, TOPS, type Settings } from '../src/tools/dream/shared/types'

describe('filtering AI-drawn images', () => {
  it('keeps the shape, renames ids per frame, wraps the motion', () => {
    const out = cleanSvg("<defs><linearGradient id='s'><stop offset='0' stop-color='#000'/></linearGradient></defs><rect class='float' fill='url(#s)' width='9'/>", 'p-')
    expect(out).toContain('id="p-s"')
    expect(out).toContain('fill="url(#p-s)"')
    expect(out).toContain('<g class="dm-float"><rect fill="url(#p-s)" width="9"></rect></g>')
  })

  it('drops anything runnable or pointing outside', () => {
    const out = cleanSvg("<script>alert(1)</script><image href='http://x'/><rect onclick='a()' style='x' fill='url(http://x)'/><foreignObject><img src=x onerror=a()></foreignObject><text>a <b>& b</text>", 'p-')
    expect(out).toBe('<rect></rect><text>a &amp; b</text>')
  })

  it('closes tags left open', () => {
    expect(cleanSvg('<g><g><circle r="1"/>', '')).toBe('<g><g><circle r="1"></circle></g></g>')
  })
})

describe('reads the story Claude returns', () => {
  const panel = { back: "<rect width='1' height='1'/>", caption: 'a' }

  it('layouts have room for every count', () => {
    for (let count = 1; count <= 6; count++) expect(LAYOUTS[layoutFor('no-such-layout', count)]!.slots.length).toBeGreaterThanOrEqual(count)
    expect(layoutFor('three-slanted', 3)).toBe('three-slanted')
  })

  it('unknown values fall back to defaults, a page with too many frames is split', () => {
    const story = parseStory(`Đây: ${JSON.stringify({ pages: [{ layout: 'x', panels: Array(8).fill({ ...panel, effect: 'la', actors: [{ who: 'me', pose: 'zzz' }] }) }] })}`)
    expect(story.pages.map((p) => p.panels.length)).toEqual([6, 2])
    expect(story.pages[0]!.panels[0]!.effect).toBe('none')
    expect(story.pages[0]!.panels[0]!.actors[0]!.pose).toBe('stand')
  })

  it('a wrong format reports clearly', () => {
    expect(() => parseStory('xin lỗi')).toThrow('sai định dạng')
  })

  it('existing roles keep their appearance unless edited', () => {
    const old = [{ id: 'a', name: 'A', look: DEFAULT_LOOK }]
    const next = [{ id: 'a', name: 'A mới', look: DEFAULT_LOOK }]
    expect(mergeCast(old, next, false)[0]!.name).toBe('A')
    expect(mergeCast(old, next, true)[0]!.name).toBe('A mới')
  })
})

it('reads the output of the /usage command', () => {
  const text = 'Current session: 5% used · resets Dec 8 at 6:09pm (Asia/Saigon)\nCurrent week (all models): 64% used · resets Dec 11 at 3:59pm (Asia/Saigon)'
  expect(parseUsage(text)).toEqual([{ label: 'Phiên 5 giờ', percent: 5, resets: 'Dec 8 at 6:09pm' }, { label: 'Tuần này', percent: 64, resets: 'Dec 11 at 3:59pm' }])
})

describe('laying out text on a page', () => {
  const slot = LAYOUTS['four-grid']!.slots[0]!
  const actor = { who: 'me', x: 140, y: 340, h: 220, pose: 'stand' as const, face: 'scared' as const, flip: false }
  const line = { who: 'me', text: 'Trời ơi cái gì đang bơi trên đầu mình vậy, chạy mau lên không thì không kịp đâu', x: 140, y: 190, kind: 'shout' as const }

  it('no text lost, no overlap, nothing off the page', () => {
    const [a, b] = placeBubbles([line, { ...line, kind: 'think' as const }], [actor], slot, [])
    expect(a!.rows.join(' ')).toBe(line.text.toLocaleUpperCase('vi'))
    expect(b!.rows.join(' ')).toBe(line.text)
    expect(a!.y + a!.h <= b!.y || b!.y + b!.h <= a!.y || a!.x + a!.w <= b!.x || b!.x + b!.w <= a!.x).toBe(true)
    for (const box of [a!, b!]) {
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.w).toBeLessThanOrEqual(600)
      expect(box.y + box.h).toBeLessThanOrEqual(800)
    }
  })

  it("avoids the speaker's face and points the tail there", () => {
    const [bubble] = placeBubbles([{ ...line, text: 'Ủa?', kind: 'say' as const }], [actor], slot, [])
    const face = faceBox(actor, slot)
    expect(bubble!.y + bubble!.h <= face.y || bubble!.y >= face.y + face.h || bubble!.x + bubble!.w <= face.x || bubble!.x >= face.x + face.w).toBe(true)
    expect(bubble!.tail).not.toBeNull()
  })
})

it('a character spilling over the frame always really goes outside', () => {
  const actor = { who: 'me', x: 100, y: 300, h: 150, pose: 'stand' as const, face: 'happy' as const, flip: false, out: true }
  const [first, , lower] = LAYOUTS.five!.slots
  expect(burstOut(actor, first!).y).toBeGreaterThan(first!.h)
  const up = burstOut({ ...actor, y: 220 }, lower!)
  expect(up.y - up.h).toBeLessThan(0)
  expect(burstOut({ ...actor, out: false }, lower!)).toEqual({ ...actor, out: false })
})

it('a story captures only the appearance of those present, self-created characters take priority', () => {
  const wife = { id: 'role-1', name: 'Vợ', look: { ...DEFAULT_LOOK, gender: 'female' as const } }
  const panel = { back: '', front: '', caption: '', effect: 'none' as const, actors: [{ who: 'role-1', x: 0, y: 0, h: 100, pose: 'stand' as const, face: 'happy' as const, flip: false }], lines: [{ who: 'me', text: 'a', x: 0, y: 0 }] }
  const mine = library({ me: DEFAULT_LOOK, others: [wife, { ...wife, id: 'role-2' }] })
  const roles = snapshot([{ layout: 'one', panels: [panel] }], mine, [{ ...wife, name: 'AI đặt' }])
  expect(roles.map((r) => r.id)).toEqual(['role-1', 'me'])
  expect(roles[0]!.name).toBe('Vợ')
})

describe('sound when reading a story', () => {
  const panel = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'none' as const }
  const sfx = (text: string) => [{ text, x: 0, y: 0, size: 30, angle: 0, color: '#ffffff' }]

  it('old stories can still guess sounds, a specific sound replaces a generic one', () => {
    expect(soundsOf({ ...panel, effect: 'shake', sfx: sfx('THÌNH THỊCH') })).toEqual(['heartbeat'])
    expect(soundsOf({ ...panel, effect: 'shake' })).toEqual(['thud'])
    expect(soundsOf({ ...panel, effect: 'rain', sounds: ['meow'] })).toEqual(['meow', 'rain'])
    expect(soundsOf(panel)).toEqual([])
  })

  it('a frame with no sign keeps the music playing', () => {
    const page = { layout: 'three', panels: [panel, { ...panel, effect: 'dark' as const }, panel] }
    expect(moodTrack([page, { layout: 'one', panels: [{ ...panel, mood: 'happy' as const }] }])).toEqual([['calm', 'scared', 'scared'], ['happy']])
  })

  it('unknown sound names are dropped, correct sounds remain', () => {
    const story = parseStory(JSON.stringify({ pages: [{ panels: [{ back: '', mood: 'la', sounds: ['zzz', 'meow'] }] }] }))
    expect(story.pages[0]!.panels[0]).toMatchObject({ sounds: ['meow'] })
    expect(story.pages[0]!.panels[0]!.mood).toBeUndefined()
  })
})

describe('sound adjusted by the user', () => {
  const panel = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'rain' as const }
  const files = [{ id: 'a', name: 'A' }]

  const from = (music: string) => ({ ...panel, audio: { music } })

  it('a music segment runs to the next segment, an automatic segment follows the scene', () => {
    const panels = [panel, panel, from('scared'), panel, from('auto')]
    const choices = musicChoices(panels, 'file:a', files)
    expect(choices).toEqual(['file:a', 'file:a', 'scared', 'scared', 'auto'])
    expect(musicTrack(choices, ['happy', 'happy', 'happy', 'happy', 'sad'])).toEqual(['file:a', 'file:a', 'scared', 'scared', 'sad'])
  })

  it('choosing a new segment cuts the old one, never overlapping', () => {
    const empty = Array<string>(8).fill('auto')
    const first = applyRange(empty, 2, 7, 'scared')
    const second = applyRange(first, 5, 7, 'tense')
    expect(segments(second)).toEqual([
      { from: 0, to: 1, value: 'auto' },
      { from: 2, to: 4, value: 'scared' },
      { from: 5, to: 7, value: 'tense' }
    ])
    expect(markersOf(second, 'auto')).toEqual([[2, 'scared'], [5, 'tense']])
    // Two adjacent segments with the same music are merged into one.
    expect(markersOf(applyRange(second, 5, 7, 'scared'), 'auto')).toEqual([[2, 'scared']])
    expect(markersOf(applyRange(second, 0, 7, 'auto'), 'auto')).toEqual([])
  })

  it('pause time: by default follows the text, once adjusted follows the user', () => {
    expect(holdOf(panel)).toBe(1.5)
    expect(holdOf({ ...panel, audio: { hold: 7 } })).toBe(7)
    // The last frame of a page is always 4.5 seconds, even if the text is long or was adjusted by hand.
    expect(holdOf(panel, true)).toBe(4.5)
    expect(holdOf({ ...panel, caption: 'a'.repeat(300) }, true)).toBe(4.5)
    // The last frame of a page can also be adjusted by hand.
    expect(holdOf({ ...panel, audio: { hold: 7 } }, true)).toBe(7)
  })

  it('a deleted file goes back to default, removing all sounds means silence', () => {
    expect(musicChoices([from('file:mat')], 'file:mat', files)).toEqual(['auto'])
    expect(soundRefs(panel, files)).toEqual(['rain'])
    expect(soundRefs({ ...panel, audio: { sounds: [] } }, files)).toEqual([])
    expect(soundRefs({ ...panel, audio: { sounds: ['file:a', 'file:mat', 'meow'] } }, files)).toEqual(['file:a', 'meow'])
  })
})

it('frame list: one mark per kind, several sounds come with a count', () => {
  const plain = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'none' as const }
  const busy = { ...plain, effect: 'shake' as const, audio: { sounds: ['meow', 'dog', 'heartbeat'], hold: 5 } }
  const marks = marksOf([plain, busy], ['scared', 'scared'], 1, [])
  expect(marks.map((m) => m.kind)).toEqual(['music', 'sound', 'effect'])
  expect(marks[1]).toMatchObject({ title: 'Tiếng động: Mèo, Chó, Tim đập', count: 3 })
  expect(marksOf([plain], ['auto'], 0, [])).toEqual([])
})

it("background colour: kept to the next segment, thumbnails take the last frame's colour", () => {
  const plain = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'none' as const }
  const panels = [plain, { ...plain, paper: '#000000' }, plain, { ...plain, paper: '#ffffff' }]
  expect(paperChoices(panels)).toEqual(['#ffffff', '#000000', '#000000', '#ffffff'])
  expect(markersOf(paperChoices(panels), '#ffffff')).toEqual([[1, '#000000'], [3, '#ffffff']])
  expect(pagePapers([{ layout: 'two', panels: panels.slice(0, 2) }, { layout: 'one', panels: [plain] }])).toEqual(['#000000', '#000000'])
  expect(marksOf(panels, Array(4).fill('auto'), 2, [])).toEqual([{ kind: 'paper', title: 'Màu nền: Đen', hint: 'Từ khung 2 đến 3' }])
})

describe('tagging characters and redrawing a few frames', () => {
  const plain = { back: '', front: '', actors: [], caption: '', lines: [], effect: 'none' as const }
  const mine = library({ me: DEFAULT_LOOK, others: [{ id: 'role-1', name: 'Người đàn bà', look: DEFAULT_LOOK }] })
  const part = { id: 'p', text: 'a', images: [], cost: null, stale: false, pages: [{ layout: 'two', panels: [{ ...plain, caption: 'một' }, { ...plain, caption: 'two', audio: { hold: 4 }, paper: '#000000' }] }] }
  const dream = { id: 'd', title: 't', pinned: false, parts: [part], cast: [], createdAt: '', note: 'ghi chú riêng' }
  const ids = (list: { id: string }[]) => list.map((r) => r.id)

  it('a new part has only "Me", tagging follows the tag, notes are not sent', () => {
    const first = JSON.parse(promptFor(dream, part, '', mine))
    expect(ids(first.taggedPeople)).toEqual(['me'])
    expect(ids(first.otherPeople)).toEqual(['role-1'])
    expect(JSON.stringify(first)).not.toContain('ghi chú riêng')
    const swapped = JSON.parse(promptFor(dream, { ...part, who: ['role-1', 'role-deleted'] }, '', mine))
    expect(ids(swapped.taggedPeople)).toEqual(['role-1'])
    expect(swapped.otherPeople).toEqual([])
  })

  it('sends and replaces only the chosen frames, keeping what the user adjusted', () => {
    const sent = JSON.parse(promptForRedraw(dream, part, 'trời tối hơn', mine, [{ page: 0, index: 1 }]))
    expect(sent.panelsToRedraw).toHaveLength(1)
    expect(sent.panelsToRedraw[0].oldDrawing).toEqual({ ...plain, caption: 'two' })
    const { panels } = parseRedraw(JSON.stringify({ panels: [{ back: '', caption: 'mới' }] }), 1)
    const [page] = replacePanels(part.pages, [{ page: 0, index: 1 }], panels)
    expect(page!.panels[0]).toBe(part.pages[0]!.panels[0])
    expect(page!.panels[1]).toMatchObject({ caption: 'mới', audio: { hold: 4 }, paper: '#000000' })
    expect(() => parseRedraw(JSON.stringify({ panels: [{ back: '' }] }), 2)).toThrow('sai định dạng')
  })

  it('characters saved earlier get default beard, glasses and face parts', () => {
    const { beard: _, glasses: __, beardColor: ___, glassesColor: ____, blush: _____, brows: _b, chin: _c, ears: _e, ...old } = DEFAULT_LOOK
    expect(lookSchema.parse(old)).toEqual(DEFAULT_LOOK)
  })
})

describe('character drawn from a photo', () => {
  const reply = (svg: string) => JSON.stringify({ about: 'Mèo mun', svg })

  it('accepts a picture with strokes, drops empty results or ones with only forbidden tags', () => {
    expect(parsePortrait(reply("<circle r='9'/>"))).toEqual({ art: "<circle r='9'/>", about: 'Mèo mun' })
    expect(() => parsePortrait(reply('<script>alert(1)</script>'))).toThrow('sai định dạng')
  })

  it('keeps the separate drawing per pose of each frame', () => {
    const story = parseStory(JSON.stringify({ pages: [{ panels: [{ actors: [{ who: 'role-cat', pose: 'run', art: "<circle r='9'/>" }] }] }] }))
    expect(story.pages[0]!.panels[0]!.actors[0]!.art).toBe("<circle r='9'/>")
  })
})

describe('free acting', () => {
  it('accepts self-placed limbs and motion, drops bad values yet keeps the character', () => {
    const arms = [[[-30, -100], [-40, -130]], [[30, -100], [40, -130]]]
    const story = parseStory(JSON.stringify({ pages: [{ panels: [{ actors: [{ who: 'me', arms, legs: [[1]], spin: 9999, move: 'roll', act: 'nod' }] }] }] }))
    expect(story.pages[0]!.panels[0]!.actors[0]).toMatchObject({ who: 'me', arms, move: 'roll', act: 'nod', legs: undefined, spin: undefined })
  })
})

describe('upgrading stored data from the accent-less Vietnamese names', () => {
  const old = {
    parts: [{
      id: 'p', who: ['toi', 'nv-ab12'],
      looks: [{ id: 'toi', name: 'Tôi', look: { gender: 'nam', height: 'vua', build: 'dam', hair: 'dung', nose: 'cao', mouth: 'meo', top: 'ao-thun', extra: 'khong', beard: 'dai', glasses: 'ram', blush: 'co' } }],
      pages: [{
        layout: 'nam',
        panels: [{
          back: "<rect class='bay'/><g class=\"lac\"/>", front: '', effect: 'toi', mood: 'so', sounds: ['meo', 'ram', 'file:abc'],
          actors: [{ who: 'toi', pose: 'dam', face: 'binh-thuong', act: 'gat-dau', move: 'run' }, { who: 'nv-ab12', pose: 'nam', face: 'so', move: 'chay' }],
          lines: [{ who: 'nv-ab12', text: 'Xin chào', kind: 'thi-tham' }],
          audio: { music: 'tat', sounds: ['tim', 'file:x'] }
        }]
      }]
    }],
    cast: [{ id: 'ba-ngoai', name: 'Bà', look: { gender: 'nu', hair: 'uon-song', beard: 'khong' } }],
    music: 'gay-can'
  }

  it('renames every field by its own meaning, even when two fields shared the same old word', () => {
    const data = upgradeDreamData(structuredClone(old))
    const panel = data.parts[0]!.pages[0]!.panels[0]!
    expect(data.parts[0]!.who).toEqual(['me', 'role-ab12'])
    expect(data.parts[0]!.looks[0]!.look).toMatchObject({ gender: 'male', height: 'medium', build: 'stocky', hair: 'slick-back', nose: 'high', mouth: 'cat', top: 'tshirt', extra: 'none', beard: 'long', glasses: 'sunglasses', blush: 'on' })
    expect(data.parts[0]!.pages[0]!.layout).toBe('five')
    expect(panel).toMatchObject({ back: "<rect class='float'/><g class=\"sway\"/>", effect: 'dark', mood: 'scared', sounds: ['meow', 'thud', 'file:abc'], audio: { music: 'off', sounds: ['heartbeat', 'file:x'] } })
    expect(panel.actors[0]).toMatchObject({ who: 'me', pose: 'punch', face: 'normal', act: 'nod', move: 'shiver' })
    expect(panel.actors[1]).toMatchObject({ who: 'role-ab12', pose: 'lie', face: 'scared', move: 'dash' })
    expect(panel.lines[0]).toMatchObject({ who: 'role-ab12', kind: 'whisper' })
    expect(data.cast[0]!.look).toMatchObject({ gender: 'female', hair: 'wavy', beard: 'none' })
    expect(data.music).toBe('tense')
  })

  it('maps every old name to a name the app still accepts (otherwise stored data silently falls back to defaults)', () => {
    const allowed: Record<keyof typeof LEGACY, readonly string[]> = {
      gender: GENDERS, height: HEIGHTS, build: BUILDS, hair: HAIRS, top: TOPS, eyeShape: EYE_SHAPES, nose: NOSES, mouth: LIPS, extra: EXTRAS, beard: BEARDS, glasses: GLASSES,
      blush: BLUSHES, pose: POSES, face: FACES, act: ACTS, move: MOVES, bubble: BUBBLES, effect: EFFECTS, mood: MOODS, sound: SOUNDS, layout: Object.keys(LAYOUTS),
      motion: ['float', 'drift', 'pulse', 'spin', 'sway']
    }
    const wrong = Object.entries(LEGACY).flatMap(([field, names]) => Object.values(names).filter((name) => !allowed[field as keyof typeof LEGACY].includes(name)).map((name) => `${field}: ${name}`))
    expect(wrong).toEqual([])
  })

  it('folds the old share introduction into the story description, keeping a description already written', () => {
    expect(upgradeDreamData({ parts: [], blurb: 'Biển đêm' })).toEqual({ parts: [], note: 'Biển đêm' })
    expect(upgradeDreamData({ parts: [], note: 'Mô tả', blurb: 'Giới thiệu' })).toEqual({ parts: [], note: 'Mô tả' })
  })

  it('is idempotent: running it again changes nothing', () => {
    const once = upgradeDreamData(structuredClone(old))
    expect(upgradeDreamData(structuredClone(once))).toEqual(once)
  })

  it('upgrades stored settings: the narrator look and the characters the user created', () => {
    const settings = upgradeSettings({ me: { gender: 'nam', height: 'cao', glasses: 'ram' }, others: [{ id: 'nv-1', name: 'Vợ', look: { gender: 'nu', build: 'manh' } }], model: 'sonnet' }) as Settings
    expect(settings.me).toMatchObject({ gender: 'male', height: 'tall', glasses: 'sunglasses' })
    expect(settings.others[0]).toMatchObject({ id: 'role-1', look: { gender: 'female', build: 'slim' } })
    expect(upgradeSettings(undefined)).toBeUndefined()
  })
})

describe('plot split', () => {
  const mine = library({ me: DEFAULT_LOOK, others: [{ id: 'role-wife', name: 'Vợ', look: DEFAULT_LOOK }] })
  it('keeps parts in order and drops unknown tags', () => {
    const reply = JSON.stringify({ title: 'Biển đêm', parts: [{ text: ' Phần một ', who: ['me', 'role-ghost'] }, { text: 'Phần hai', who: ['role-wife'] }] })
    expect(parseSplit(reply, mine)).toEqual({ title: 'Biển đêm', parts: [{ text: 'Phần một', who: ['me'] }, { text: 'Phần hai', who: ['role-wife'] }] })
  })
  it('rejects a reply with no parts', () => {
    expect(() => parseSplit('{"title": "x", "parts": []}', mine)).toThrow()
  })
  it('sends the plot and the created characters', () => {
    const data = JSON.parse(promptForSplit({ id: 'x', title: 'Giấc mơ', pinned: false, parts: [], cast: [], plot: 'Tôi bay', createdAt: '' }, mine))
    expect(data.plot).toBe('Tôi bay')
    expect(data.people.map((p: { id: string }) => p.id)).toEqual(['me', 'role-wife'])
  })
})

describe('reading a reply', () => {
  it('repairs raw line breaks inside strings and trailing commas', () => {
    const reply = '{"title":"T","cast":[],"pages":[{"layout":"one","panels":[{"back":"<g>\n\t</g>","caption":"c",},],},],}'
    expect(parseStory(reply).pages[0]!.panels[0]).toMatchObject({ back: '<g>\n\t</g>', caption: 'c' })
  })
  it('keeps the story when Claude draws more pages than asked', () => {
    const page = '{"layout":"one","panels":[{"caption":"c"}]}'
    expect(parseStory(`{"title":"T","cast":[],"pages":[${Array(6).fill(page).join(',')}]}`).pages).toHaveLength(6)
  })
})

describe('plot invent', () => {
  it('reads the written plot and title', () => {
    expect(parseInvent('Here: {"title": " Cá voi ", "plot": " Tôi bay. "}')).toEqual({ title: 'Cá voi', plot: 'Tôi bay.' })
  })
  it('rejects an empty plot', () => {
    expect(() => parseInvent('{"title": "x", "plot": ""}')).toThrow()
  })
  it('sends the current plot as the idea', () => {
    const data = JSON.parse(promptForInvent({ id: 'x', title: 'Giấc mơ', pinned: false, parts: [], cast: [], plot: 'cá voi bay', createdAt: '' }, []))
    expect(data.idea).toBe('cá voi bay')
  })
})

describe('character performance rules (references/character.md)', () => {
  const folder = 'src/tools/dream/renderer'
  it('the drawing of a character uses no filter or mask, which cannot be cached as a layer', () => {
    const parts = ['Character', 'Face', 'faceParts', 'Hair', 'Beard', 'Torso', 'Limbs', 'Costume', 'Fashion', 'Gown', 'Bust', 'Bottoms', 'Shoes', 'Physique', 'HairOrnaments', 'Props', 'PairProps', 'Brawl', 'Seasonal']
    const used = parts.map((name) => `${folder}/${name}.tsx`).filter((file) => existsSync(file) && /<filter|filter=|<mask|mask=|blur\(|feGaussian/.test(readFileSync(file, 'utf8')))
    expect(used).toEqual([])
  })
})

describe('interactions between two characters', () => {
  const actor = { who: 'me', x: 100, y: 300, h: 200, pose: 'stand' as const, face: 'happy' as const, flip: false, act: 'handshake' as const }
  const looks = () => DEFAULT_LOOK

  it('stands the two face to face around the middle, hands meeting', () => {
    const [left, right] = pairUp([{ ...actor, x: 260 }, { ...actor, who: 'role-1', x: 60, y: 250 }], looks).sort((a, b) => a.x - b.x)
    expect([left!.who, left!.flip, right!.who, right!.flip]).toEqual(['role-1', false, 'me', true])
    expect(right!.x - left!.x).toBe(PAIRS.handshake.meet[0] * 2)
    expect((left!.x + right!.x) / 2).toBe(160)
    expect(left!.y).toBe(right!.y)
  })

  it('a taller partner makes the shorter one reach higher', () => {
    const [short, tall] = pairUp([actor, { ...actor, who: 'role-1' }], (who) => ({ ...DEFAULT_LOOK, height: who === 'me' ? 'short' : 'tall' }))
    expect(short!.pair!.lift).toBeGreaterThan(1)
    expect(tall!.pair!.lift).toBeLessThan(1)
  })

  it('draws the doer of a head pat last, over the one sitting', () => {
    const drawn = pairUp([{ ...actor, act: 'pat-head' }, { ...actor, who: 'role-1', act: 'pat-head' }], looks)
    expect(drawn.map((a) => [a.who, a.pair!.side, a.pose])).toEqual([['role-1', 1, 'sit-floor'], ['me', 0, 'stand']])
  })

  it('without a partner the character just stands', () => {
    expect(pairUp([actor], looks)[0]!.act).toBeUndefined()
  })
})
