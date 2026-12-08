import { widgetSnapshot } from '../src/tools/garden/shared/widget'
import { describe, expect, it, vi } from 'vitest'
import { locate } from '../src/tools/garden/main/location'
import { actionSchema, gardenSchema } from '../src/tools/garden/main/schema'
import { isOld, sinceOf, tidyDecor, upgrade } from '../src/tools/garden/main/upgrade'
import { createWeather, forecastUrl, parseForecast } from '../src/tools/garden/main/weather'
import { cycleOf, MONTH_REWARDS, WEEK_REWARDS } from '../src/tools/garden/shared/attendance'
import { BASIC_ODDS, DECOR, DEFAULT_DECOR, PACKS, RARITIES, rollRarity, rollSeed, SPECIES, speciesById, speciesOdds } from '../src/tools/garden/shared/catalog'
import { dateKey, daysBetween } from '../src/core/shared/date'
import { EMPTY, growMs, isRipe, reduce, remaining, spare, stageOf, waterCut, waterIn, hasGift, tallyOf, type Action, type Garden } from '../src/tools/garden/shared/game'
import { CITIES, periodOf, placeOf, skyOf, type Period } from '../src/tools/garden/shared/weather'
import { FREE_SPIN_MS, rollSlice, SLICES, weightOf } from '../src/tools/garden/shared/wheel'
import { petMood } from '../src/tools/garden/shared/pet'
import { duration, span } from '../src/tools/garden/renderer/format'
import { CORNERS, LAMPS } from '../src/tools/garden/renderer/art/Furniture'
import { LOOKS } from '../src/tools/garden/renderer/art/Pet'
import { CRITTERS } from '../src/tools/garden/renderer/art/Critters'
import { POT_EFFECTS } from '../src/tools/garden/renderer/art/potEffects'
import { potLevel, potPower, POTS, rollPot } from '../src/tools/garden/shared/pots'
import { PRIZES, QUESTS } from '../src/tools/garden/shared/achievements'
import { dueNotice, NONE } from '../src/tools/garden/main/reminder'
import { SKINS } from '../src/tools/garden/renderer/art/Pot'
import { FLOORS, WALLS } from '../src/tools/garden/renderer/art/Room'
import { LEVEL_GEMS, levelGift, levelOf, perksOf, SKILLS, skillsUpTo, XP_BONUS, xpFor } from '../src/tools/garden/shared/level'

/** Giữa trưa ngày thứ n tính từ 01/03/2026. */
const noon = (n: number) => new Date(2026, 2, n, 12).getTime()
const day = (n: number) => dateKey(new Date(noon(n)))
const MINUTE = 60_000
const run = (state: Garden, action: Action, now = noon(1), ...rolls: number[]) => {
  const queue = [...rolls]
  return reduce(state, action, { now, random: () => queue.shift() ?? 0 })
}
const rich: Garden = { ...EMPTY, started: true, gold: 10_000, gems: 1_000 }
const checkIn = (state: Garden, ...days: number[]) => days.reduce((next, n) => run(next, { type: 'checkin' }, noon(n)), state)

describe('hạt và tỉ lệ', () => {
  it('tỉ lệ các bậc cộng đủ 100%, trong một bậc chia đều cho các cây', () => {
    expect(Object.values(BASIC_ODDS).reduce((a, b) => a + b, 0)).toBe(100)
    expect(SPECIES.reduce((sum, s) => sum + speciesOdds(s), 0)).toBe(100)
    expect(speciesOdds(speciesById.get('cactus')!)).toBe(speciesOdds(speciesById.get('sunflower')!))
  })

  it('quay đúng bậc theo ngưỡng, rồi đúng cây trong bậc', () => {
    const roll = (rarity: number, kind: number) => {
      const queue = [rarity, kind]
      return rollSeed(() => queue.shift()!)
    }
    expect([roll(0, 0), roll(0.449, 0.9), roll(0.45, 0), roll(0.75, 0), roll(0.93, 0), roll(0.999, 0.9)])
      .toEqual(['cactus', 'sunflower', 'tulip', 'strawberry', 'sakura', 'apricot'])
  })

  it('đếm đúng tỉ lệ khi quay rất nhiều lần', () => {
    let seed = 7
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const hits: Record<string, number> = {}
    for (let i = 0; i < 40_000; i++) {
      const { rarity } = speciesById.get(rollSeed(random))!
      hits[rarity] = (hits[rarity] ?? 0) + 1
    }
    for (const [rarity, share] of Object.entries(BASIC_ODDS)) expect(hits[rarity]! / 400).toBeCloseTo(share, 0)
  })

  it('túi xịn chắc chắn từ Rare trở lên', () => {
    const fancy = PACKS.find((p) => p.id === 'fancy')!
    expect(speciesById.get(rollSeed(() => 0, fancy.odds))!.rarity).toBe('rare')
  })
})

describe('nuôi cây', () => {
  const start = () => run(EMPTY, { type: 'start' })

  it('lần đầu được tặng một cây Common, không phải chọn', () => {
    const state = start()
    expect(state.plant).toEqual({ species: 'cactus', planted: noon(1), bonus: 0, watered: 0 })
    expect(state.loot).toMatchObject({ from: 'start', seeds: ['cactus'] })
    expect(run(state, { type: 'start' }).plant).toEqual(state.plant)
    expect(gardenSchema.parse(state)).toEqual(state)
  })

  it('lớn theo giờ thật: Common 10 phút, đi qua đủ năm giai đoạn', () => {
    const plant = start().plant!
    expect([0, 1, 4, 7, 10].map((m) => stageOf(plant, noon(1) + m * MINUTE))).toEqual([0, 1, 2, 3, 4])
    expect(growMs('phoenix')).toBe(360 * MINUTE)
    expect(isRipe(plant, noon(1) + 10 * MINUTE)).toBe(true)
  })

  it('tưới rút ngắn 1/10, phải đợi 1/5 thời gian mới tưới lại; bón phân bớt nửa thời gian còn lại', () => {
    let state = run(start(), { type: 'water' })
    expect(state.plant!.bonus).toBe(MINUTE)
    expect(waterIn(state.plant!, noon(1))).toBe(2 * MINUTE)
    expect(() => run(state, { type: 'water' }, noon(1) + MINUTE)).toThrow('ẩm')
    state = run({ ...state, fertilizer: 1 }, { type: 'fertilize' })
    expect(state.plant!.bonus).toBe(MINUTE + 4.5 * MINUTE)
    expect(state.fertilizer).toBe(0)
  })

  it('cây vừa chín mà vẫn bấm tưới, bón thì không mất gì; giờ lệch không làm âm tiến độ', () => {
    const state = { ...start(), fertilizer: 1 }
    const ripe = noon(1) + 10 * MINUTE
    expect(run(state, { type: 'fertilize' }, ripe)).toMatchObject({ fertilizer: 1, plant: state.plant })
    expect(run(state, { type: 'water' }, ripe).plant).toEqual(state.plant)
    expect(remaining(state.plant!, noon(1) - 900)).toBe(growMs('cactus'))
  })

  it('thu hoạch được vàng, ghi vào sổ, đôi khi rơi thêm hạt', () => {
    const ripe = noon(1) + 10 * MINUTE
    expect(() => run(start(), { type: 'harvest' })).toThrow('chưa lớn')
    const lucky = run(start(), { type: 'harvest' }, ripe, 0.1, 0.95, 0)
    expect(lucky).toMatchObject({ plant: null, gold: 20, gems: 1, xp: 10, bag: ['sakura'], album: { cactus: { grown: 1, traded: 0 } } })
    expect(run(start(), { type: 'harvest' }, ripe, 0.9)).toMatchObject({ bag: [], gems: 1 })
  })

  it('gieo hạt đầu túi, trùng loại đã trồng vẫn được; túi trống thì nhặt hạt Common', () => {
    const state = run({ ...rich, bag: ['apple', 'tulip'], album: { apple: { grown: 1, traded: 0 } } }, { type: 'sow' })
    expect(state.plant!.species).toBe('apple')
    expect(state.bag).toEqual(['tulip'])
    expect(run(rich, { type: 'sow' }).plant!.species).toBe('cactus')
    expect(() => run(state, { type: 'sow' })).toThrow('có cây rồi')
  })

  it('đổi 2 cây trùng lấy 1 hạt bậc trên, luôn giữ lại một cây', () => {
    const state = { ...rich, album: { cactus: { grown: 3, traded: 0 }, phoenix: { grown: 5, traded: 0 } } }
    expect(spare(state, 'cactus')).toBe(2)
    const traded = run(state, { type: 'trade', species: 'cactus' })
    expect(traded).toMatchObject({ bag: ['tulip'], album: { cactus: { grown: 3, traded: 2 } } })
    expect(() => run(traded, { type: 'trade', species: 'cactus' })).toThrow('cây trùng')
    expect(() => run(state, { type: 'trade', species: 'phoenix' })).toThrow('Mythic')
  })

  it('trồng lại vườn mới xoá hết, chỉ giữ nơi xem thời tiết', () => {
    const state = run({ ...rich, city: 'hue', bag: ['apple'], owned: ['pot-mint'], album: { apple: { grown: 1, traded: 0 } } }, { type: 'reset' })
    expect(state).toMatchObject({ started: true, gold: 0, gems: 0, bag: [], owned: [], album: {}, city: 'hue' })
    expect(state.plant!.species).toBe('cactus')
  })
})

describe('vòng quay', () => {
  it('lượt đầu miễn phí, 4 giờ sau lại miễn phí, ở giữa thì tốn vàng', () => {
    const first = run({ ...EMPTY, started: true }, { type: 'spin' }, noon(1), 0)
    expect(first).toMatchObject({ gold: 30, loot: { from: 'wheel', slice: 0 } })
    expect(() => run(first, { type: 'spin' }, noon(1) + MINUTE, 0)).toThrow('vàng')
    expect(run({ ...first, gold: 100 }, { type: 'spin' }, noon(1) + MINUTE, 0).gold).toBe(30)
    expect(run(first, { type: 'spin' }, noon(1) + FREE_SPIN_MS, 0).gold).toBe(60)
  })

  it('mười món: vàng ít và nhiều, kim cương, phân bón, hạt và chậu ba hạng', () => {
    const kind = (s: (typeof SLICES)[number]) => (s.seed ? `seed-${s.seed}` : s.pot ? `pot-${s.pot}` : s.gold ? 'gold' : s.gems ? 'gems' : 'fertilizer')
    expect(SLICES.map(kind).sort()).toEqual(['fertilizer', 'gems', 'gold', 'gold', 'pot-any', 'pot-legend', 'pot-mythic', 'seed-any', 'seed-legend', 'seed-mythic'])
    for (const slice of SLICES) {
      if (slice.seed === 'mythic' || slice.pot === 'mythic') expect(slice.weight).toBe(10)
      if (slice.seed === 'legend' || slice.pot === 'legend') expect(slice.weight).toBe(100)
    }
    const hits = SLICES.map(() => 0)
    for (let i = 0; i < 10_000; i++) hits[rollSlice(() => i / 10_000)]!++
    expect(hits).toEqual(SLICES.map((slice) => slice.weight))
  })

  it('may mắn dồn tỉ lệ sang quà xịn, tổng vẫn 100% dù ở bậc tối đa', () => {
    for (const luck of [0, 7, SKILLS.luck.max]) expect(SLICES.reduce((sum, slice) => sum + weightOf(slice, luck), 0)).toBe(10_000)
    expect(SLICES.map((slice) => weightOf(slice, SKILLS.luck.max))).toEqual([1480, 2000, 300, 1300, 1680, 70, 1600, 300, 1200, 70])
  })
})

describe('điểm danh', () => {
  it('lỡ ngày 5 thì lần điểm danh ngày 6 lấp ô 5, ô 6 phải điểm danh bù', () => {
    let state = checkIn({ ...rich }, 1, 2, 3, 4, 6)
    expect(cycleOf(state.attendance, day(6))).toMatchObject({ month: 5, weekCount: 5, checked: true, missed: 1 })
    const gold = state.gold
    state = run(state, { type: 'makeup' }, noon(6))
    expect(cycleOf(state.attendance, day(6))).toMatchObject({ month: 6, weekCount: 6, missed: 0 })
    expect(state.loot).toMatchObject({ from: 'checkin', gold: 230, gems: 0, seeds: [], pots: ['pot-clay'] })
    expect(state.gold).toBe(gold - 50 + 230)
    expect(() => run(state, { type: 'makeup' }, noon(6))).toThrow('Không có ngày')
  })

  it('mỗi ngày một lần, phải điểm danh hôm nay trước rồi mới bù', () => {
    const state = checkIn(EMPTY, 1)
    expect(() => run(state, { type: 'checkin' }, noon(1))).toThrow('rồi')
    expect(() => run(state, { type: 'makeup' }, noon(3))).toThrow('trước')
  })

  it('mốc đặc biệt tính theo số ô đã lấp, không theo ngày trên lịch', () => {
    const six = checkIn(EMPTY, 1, 3, 4, 5, 6, 7)
    const seven = checkIn(six, 8)
    expect(seven.gems - six.gems).toBe(MONTH_REWARDS[6]!.gems!)
    expect(seven.loot!.seeds.map((id) => speciesById.get(id)!.rarity)).toContain('rare')
  })

  it('kim cương chỉ có ở các mốc 7 ngày, ngày thường là vàng kèm hạt hoặc chậu', () => {
    for (const reward of WEEK_REWARDS) expect(reward.gold && (reward.seed || reward.pot)).toBeTruthy()
    const gemDays = (rewards: readonly { gems?: number }[]) => rewards.flatMap((reward, i) => (reward.gems ? [i + 1] : []))
    expect(gemDays(WEEK_REWARDS)).toEqual([7])
    expect(gemDays(MONTH_REWARDS)).toEqual([7, 14, 21, 28])
  })

  it('đủ 28 ô được hạt và chậu Epic, sang ngày 29 là chu kỳ mới', () => {
    const state = checkIn(EMPTY, ...Array.from({ length: 28 }, (_, i) => i + 1))
    expect(state.bag).toContain('sakura')
    expect(state.pots['pot-sun']).toBeGreaterThan(0)
    expect(cycleOf(state.attendance, day(29))).toMatchObject({ day: 1, month: 0, weekCount: 0 })
    expect(gardenSchema.parse(state)).toEqual(state)
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1)
  })
})

describe('kinh nghiệm và kỹ năng', () => {
  it('cần nhiều dần rồi giữ ở 400 kinh nghiệm mỗi cấp', () => {
    expect([xpFor(1), xpFor(2), xpFor(37), xpFor(500)]).toEqual([40, 50, 400, 400])
    expect(levelOf(39)).toEqual({ level: 1, into: 39, need: 40 })
    expect(levelOf(90)).toEqual({ level: 3, into: 0, need: 60 })
  })

  it('kỹ năng mở theo vòng lặp; tỉ lệ có trần, quà và cộng thêm thì mãi mãi', () => {
    expect(skillsUpTo(7)).toEqual(['water', 'luck', 'gems', 'water', 'xp', 'water'])
    const far = skillsUpTo(1001)
    const count = (skill: string) => far.filter((s) => s === skill).length
    expect([count('water'), count('luck')]).toEqual([30, 20])
    expect(count('gems') + count('xp')).toBe(950)
    expect(new Set(far.slice(-20))).toEqual(new Set(['gems', 'xp']))
  })

  it('thu hoạch lên cấp thì báo, và kỹ năng quà tặng kim cương ngay', () => {
    const ripe = noon(1) + 10 * MINUTE
    const state = { ...run(EMPTY, { type: 'start' }), xp: 85 }
    const next = run(state, { type: 'harvest' }, ripe, 0.9)
    expect(next.loot).toMatchObject({ xp: 10, level: 3, skills: ['luck'], gems: 1 })
    // Lên cấp 4: mở quà kim cương.
    const jump = run({ ...run(EMPTY, { type: 'start' }), xp: 149 }, { type: 'harvest' }, ripe, 0.9)
    expect(jump.loot).toMatchObject({ level: 4, skills: ['gems'] })
    expect(jump.gems).toBe(1 + LEVEL_GEMS)
    expect(gardenSchema.parse(jump)).toEqual(jump)
  })

  it('học hỏi cộng thêm kinh nghiệm, tưới nhanh rút thời gian chờ', () => {
    const xp = 100_000
    const perks = perksOf(xp)
    expect(perks.water).toBe(30)
    const ripe = noon(1) + 10 * MINUTE
    expect(run({ ...run(EMPTY, { type: 'start' }), xp }, { type: 'harvest' }, ripe, 0.9).xp).toBe(xp + 10 + perks.xp * XP_BONUS)
    const watered = run({ ...run(EMPTY, { type: 'start' }), xp }, { type: 'water' })
    expect(waterIn(watered.plant!, noon(1), perks.water)).toBe(2 * MINUTE * 0.7)
  })
})

describe('đồ trong tiệm', () => {
  const art = { pot: SKINS, wall: WALLS, floor: FLOORS, lamp: LAMPS, pet: { ...LOOKS, ...CRITTERS }, corner: CORNERS }

  it('mỗi loại có ít nhất 10 món, món nào cũng có hình, mã không trùng', () => {
    for (const [kind, drawings] of Object.entries(art)) {
      const items = DECOR.filter((d) => d.kind === kind)
      expect(items.length, kind).toBeGreaterThanOrEqual(10)
      expect(items.map((d) => d.id).filter((id) => !(id in drawings)), kind).toEqual([])
    }
    expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length)
  })

  it('thú cưng chỉ là con vật nuôi trong nhà, con nào cũng có tên và giống', () => {
    for (const pet of DECOR.filter((d) => d.kind === 'pet')) {
      expect(pet.id).toMatch(/^pet-(cat|dog|bunny|hamster|bird)/)
      expect(pet.note).toBeTruthy()
    }
  })
})

describe('chậu sưu tầm', () => {
  const rich = { ...run(EMPTY, { type: 'start' }), gold: 10_000, gems: 1000 }

  it('cấp 1 khi có lần đầu, rồi cần thêm 2, 3, 4 cái để lên cấp', () => {
    expect([0, 1, 2, 3, 5, 6, 10].map((copies) => potLevel(copies).level)).toEqual([0, 1, 1, 2, 2, 3, 4])
    expect(potLevel(4)).toEqual({ level: 2, into: 1, need: 3 })
  })

  it('Common, Uncommon không hiệu ứng; mỗi cấp thêm 0,1%; mỗi bậc đủ hai chậu', () => {
    for (const rarity of RARITIES) expect(Object.values(POTS).filter((p) => p.rarity === rarity.id)).toHaveLength(2)
    for (const [id, pot] of Object.entries(POTS)) {
      const plain = pot.rarity === 'common' || pot.rarity === 'uncommon'
      expect(Boolean(pot.stat), id).toBe(!plain)
      expect(id in POT_EFFECTS, id).toBe(!plain)
    }
    expect([1, 3, 6].map((copies) => potPower('pot-barrel', copies))).toEqual([5, 5.1, 5.2])
    expect(potPower('pot-clay', 10)).toBe(0)
  })

  it('chậu trùng góp để lên cấp; tiệm bán tới Rare, Epic là quà, Legend trở lên ở vòng quay', () => {
    const one = run(rich, { type: 'buyDecor', id: 'pot-barrel' })
    expect(one).toMatchObject({ gold: 9400, pots: { 'pot-barrel': 1 }, decor: { pot: 'pot-barrel' }, loot: { from: 'pot', pots: ['pot-barrel'] } })
    const two = run({ ...one, decor: { ...one.decor, pot: 'pot-clay' } }, { type: 'buyDecor', id: 'pot-barrel' })
    expect(two).toMatchObject({ pots: { 'pot-barrel': 2 }, decor: { pot: 'pot-clay' } })
    expect(() => run(rich, { type: 'buyDecor', id: 'pot-sun' })).toThrow('quà sự kiện')
    expect(() => run(rich, { type: 'buyDecor', id: 'pot-royal' })).toThrow('vòng quay')
    expect(() => run(rich, { type: 'equip', id: 'pot-royal' })).toThrow('Chưa có')
    expect(gardenSchema.parse(one)).toEqual(one)
  })

  it('chậu đang dùng mới cộng hiệu ứng khi thu hoạch và tưới', () => {
    const ripe = noon(1) + 10 * MINUTE
    const using = (pot: string) => ({ ...rich, gold: 0, gems: 0, pots: { [pot]: 1 }, decor: { ...rich.decor, pot } })
    // Vàng 20 +12% = 22,4: luôn được 22, phần lẻ là cơ hội được 23.
    expect(run(using('pot-royal'), { type: 'harvest' }, ripe, 0.9).gold).toBe(22)
    expect(run(using('pot-royal'), { type: 'harvest' }, ripe, 0.1, 0.9).gold).toBe(23)
    expect(run(using('pot-phoenix'), { type: 'harvest' }, ripe, 0.9).xp).toBe(11)
    expect(run(using('pot-galaxy'), { type: 'harvest' }, ripe, 0.1, 0.9).gems).toBe(2)
    expect(run(using('pot-rainbow'), { type: 'harvest' }, ripe, 0.4, 0, 0).bag).toHaveLength(1)
    expect(waterCut(using('pot-night'))).toBe(7)
    expect(waterCut({ ...using('pot-night'), decor: rich.decor })).toBe(0)
  })

  it('chậu đã mua từ trước được giữ lại', () => {
    expect(tidyDecor({ owned: ['pot-royal', 'wall-mint'], decor: { pot: 'pot-royal' } }))
      .toMatchObject({ owned: ['wall-mint'], pots: { 'pot-royal': 1 }, decor: { pot: 'pot-royal' } })
  })
})

describe('Legend và Mythic chỉ nhờ may mắn ở vòng quay', () => {
  const treasure = (id: string) => ['legend', 'mythic'].includes(speciesById.get(id)?.rarity ?? POTS[id]!.rarity)
  const sweep = Array.from({ length: 1000 }, (_, i) => i / 1000)

  it('hạt, chậu ngẫu nhiên và hai túi hạt không bao giờ ra quá Epic', () => {
    for (const roll of [...sweep, 0.999999999]) {
      for (const pack of PACKS) expect(treasure(rollSeed(() => roll, pack.odds))).toBe(false)
      expect(treasure(rollSeed(() => roll))).toBe(false)
      expect(treasure(rollPot(() => roll))).toBe(false)
    }
  })

  it('điểm danh, thành tựu, quà lên cấp cũng vậy', () => {
    const gifts = [...WEEK_REWARDS, ...MONTH_REWARDS, ...Array.from({ length: 60 }, (_, i) => levelGift(i + 2))]
    for (const gift of gifts) for (const kind of [gift.seed, gift.pot]) expect(['legend', 'mythic']).not.toContain(kind)
  })

  it('không đổi cây trùng lên Legend', () => {
    const state = { ...EMPTY, started: true, album: { sakura: { grown: 9, traded: 0 } } }
    expect(() => run(state, { type: 'trade', species: 'sakura' })).toThrow('vòng quay')
  })

  it('vòng quay có đủ hạt và chậu của cả hai bậc', () => {
    for (const rarity of ['legend', 'mythic'] as const) {
      for (const key of ['seed', 'pot'] as const) {
        const index = SLICES.findIndex((slice) => slice[key] === rarity)
        const at = SLICES.slice(0, index).reduce((sum, slice) => sum + slice.weight, 0) / 10_000
        const won = run({ ...EMPTY, started: true }, { type: 'spin' }, noon(1), at + 0.00001, 0)
        const id = key === 'seed' ? won.loot!.seeds[0]! : won.loot!.pots[0]!
        expect(key === 'seed' ? speciesById.get(id)!.rarity : POTS[id]!.rarity).toBe(rarity)
      }
    }
  })
})

describe('thành tựu lặp lại và quà lên cấp', () => {
  const water = QUESTS.find((q) => q.id === 'water-5')!
  const full = (id: string, have: number) => ({ ...EMPTY, started: true, quests: { [id]: { have, done: 0 } } })

  it('đếm mọi việc đã làm', () => {
    let state = run(EMPTY, { type: 'start' })
    state = run(state, { type: 'water' })
    expect(tallyOf(state, 'water-5')).toEqual({ have: 1, done: 0 })
    expect(tallyOf(state, 'water-40')).toEqual({ have: 1, done: 0 })
    expect(tallyOf(run({ ...state, fertilizer: 1 }, { type: 'fertilize' }), 'feed-2').have).toBe(1)
    expect(tallyOf(run(state, { type: 'checkin' }), 'checkin-7').have).toBe(1)
    expect(tallyOf(run(state, { type: 'spin' }), 'spin-5').have).toBe(1)
    expect(tallyOf(run(state, { type: 'harvest' }, noon(1) + 20 * MINUTE, 0.9), 'harvest-3').have).toBe(1)
  })

  it('đủ số lần thì nhận, đếm vòng mới và ghi số lần hoàn thành; phần dư được giữ', () => {
    expect(hasGift(full(water.id, 4))).toBe(false)
    expect(() => run(full(water.id, 4), { type: 'claim', quest: water.id })).toThrow('Chưa đủ')
    const once = run(full(water.id, 12), { type: 'claim', quest: water.id })
    expect(tallyOf(once, water.id)).toEqual({ have: 7, done: 1 })
    expect(once.loot).toMatchObject({ from: 'goal', gold: PRIZES.easy.gold, seeds: ['cactus'] })
    const twice = run(once, { type: 'claim', quest: water.id })
    expect(tallyOf(twice, water.id)).toEqual({ have: 2, done: 2 })
    expect(hasGift(twice)).toBe(false)
    expect(gardenSchema.parse(twice)).toEqual(twice)
  })

  it('quà ngẫu nhiên đúng bậc theo độ khó, không bao giờ quá Epic', () => {
    for (const quest of QUESTS) {
      const allowed = Object.keys(PRIZES[quest.difficulty].odds)
      for (const bậc of [0, 0.5, 0.999]) {
        for (const loại of [0, 0.9]) {
          const next = run(full(quest.id, quest.goal), { type: 'claim', quest: quest.id }, noon(1), bậc, loại, 0)
          const { seeds, pots } = next.loot!
          expect(seeds.length + pots.length).toBe(1)
          const rarity = seeds[0] ? speciesById.get(seeds[0])!.rarity : POTS[pots[0]!]!.rarity
          expect(allowed).toContain(rarity)
          expect(['legend', 'mythic']).not.toContain(rarity)
        }
      }
    }
  })

  it('thành tựu khó có 80% Rare, 20% Epic', () => {
    expect(PRIZES.hard.odds).toEqual({ rare: 80, epic: 20 })
    const hits = { rare: 0, epic: 0 }
    for (let i = 0; i < 100; i++) hits[rollRarity(() => i / 100, PRIZES.hard.odds) as 'rare' | 'epic']++
    expect(hits).toEqual({ rare: 80, epic: 20 })
  })

  it('lên cấp được hạt; cấp 5 được chậu Rare, cấp 10 chậu Epic', () => {
    expect([levelGift(4), levelGift(5), levelGift(10)]).toEqual([{ seed: 'any' }, { pot: 'rare' }, { pot: 'epic' }])
    // Đủ 219/220 kinh nghiệm: thu hoạch xong lên cấp 5.
    const next = run({ ...run(EMPTY, { type: 'start' }), xp: 219 }, { type: 'harvest' }, noon(1) + 10 * MINUTE, 0.9)
    expect(next.loot).toMatchObject({ level: 5, pots: ['pot-melon'] })
  })
})

describe('thông báo', () => {
  const at = (hour: number, minute = 0) => new Date(2026, 2, 1, hour, minute).getTime()
  // Cây Mythic (6 tiếng mới chín) gieo lúc 6 rưỡi, chưa tưới.
  const state: Garden = { ...EMPTY, started: true, plant: { species: 'phoenix', planted: at(6, 30), bonus: 0, watered: 0 } }

  it('sáng, chiều tối ghé thăm; mỗi khung một lần, mỗi lần một cái', () => {
    const morning = dueNotice(state, NONE, at(7, 5))!
    expect(morning.kind).toBe('morning')
    expect(dueNotice(state, morning.sent, at(7, 10))).toBeNull()
    expect(dueNotice(state, morning.sent, at(7, 20))!.kind).toBe('water')
    expect(dueNotice(state, NONE, at(18, 1))!.kind).toBe('evening')
  })

  it('nhắc điểm danh từ trưa nếu hôm đó chưa điểm danh', () => {
    const noonTime = dueNotice(state, NONE, at(12))!
    expect(noonTime.kind).toBe('checkin')
    const done = { ...state, attendance: { ...state.attendance, last: dateKey(new Date(at(12))) } }
    expect(dueNotice(done, NONE, at(12))!.kind).toBe('water')
  })

  it('nhắc tưới khi đất khô 10 phút, mỗi lần khô một lần', () => {
    // Đã nhắc thăm cây và đã điểm danh: chỉ còn chuyện tưới.
    const today = dateKey(new Date(at(8)))
    const only = { ...state, attendance: { ...state.attendance, last: today } }
    const greeted = { ...NONE, morning: today }
    expect(dueNotice(only, greeted, at(6, 35))).toBeNull()
    const first = dueNotice(only, greeted, at(8))!
    expect(first.kind).toBe('water')
    expect(dueNotice(only, first.sent, at(9))).toBeNull()
    // Tưới rồi lại khô (cây Mythic chờ 72 phút) thì nhắc lần nữa.
    const watered = { ...only, plant: { ...only.plant!, watered: at(8, 5) } }
    expect(dueNotice(watered, first.sent, at(9, 20))).toBeNull()
    expect(dueNotice(watered, first.sent, at(9, 30))!.kind).toBe('water')
  })

  it('ban đêm hoặc chưa chơi thì im', () => {
    expect(dueNotice(state, NONE, at(23))).toBeNull()
    expect(dueNotice(EMPTY, NONE, at(7, 30))).toBeNull()
  })
})

describe('tiệm và dữ liệu', () => {
  it('mua túi hạt, phân bón, đồ trang trí', () => {
    expect(run(rich, { type: 'buyPack', id: 'basic' })).toMatchObject({ gold: 9_920, bag: ['cactus'] })
    expect(run(rich, { type: 'buyFertilizer' }).fertilizer).toBe(1)
    const state = run(rich, { type: 'buyDecor', id: 'wall-mint' })
    expect(state.decor.wall).toBe('wall-mint')
    expect(() => run(state, { type: 'buyDecor', id: 'wall-mint' })).toThrow('đã có')
    for (const kind of ['lamp', 'pet', 'corner'] as const) {
      const item = DECOR.find((d) => d.kind === kind && typeof d.price === 'object' && d.price?.gold)!
      expect(run(rich, { type: 'buyDecor', id: item.id }).decor[kind]).toBe(item.id)
    }
    expect(() => run(EMPTY, { type: 'buyPack', id: 'fancy' })).toThrow('kim cương')
    expect(() => run(rich, { type: 'equip', id: 'wall-night' })).toThrow('Chưa có')
    expect(DECOR.filter((d) => !d.price).map((d) => d.id).sort()).toEqual(Object.values(DEFAULT_DECOR).sort())
  })

  it('dữ liệu cách chơi cũ được chuyển sang, giữ của cải và điểm danh', () => {
    const old = {
      plant: { species: 'cactus', growth: 1, planted: '2026-12-07', watered: '2026-12-07' }, collection: [{ species: 'tulip' }, { species: 'tulip' }],
      seeds: { apple: 2 }, fertilizer: 1, gold: 35, gems: 4, attendance: { start: day(1), last: day(1), month: 1, week: { index: 0, count: 1 } },
      owned: ['wall-pink', 'wall-gone'], decor: { pot: 'pot-clay', wall: 'wall-pink', floor: 'floor-wood' }, city: 'hcm', spot: null
    }
    expect(isOld(old)).toBe(true)
    const state = upgrade(old, noon(2))
    expect(state).toMatchObject({
      started: true, gold: 35, gems: 4, fertilizer: 1, bag: ['apple', 'apple'], album: { tulip: { grown: 2, traded: 0 } },
      plant: { species: 'cactus', planted: noon(2) }, owned: ['wall-pink'], decor: { ...DEFAULT_DECOR, wall: 'wall-pink' }, attendance: old.attendance
    })
    expect(gardenSchema.parse(state)).toEqual(state)
    expect(isOld(state)).toBe(false)
    expect(isOld(undefined)).toBe(false)
  })

  it('đổi danh mục trang trí không làm mất vườn: món đã bỏ thì thay bằng món có sẵn', () => {
    const saved = { ...rich, owned: ['view-sea', 'pot-mint'], decor: { pot: 'pot-mint', view: 'view-sea', floor: 'floor-wood' } }
    const tidy = { ...saved, ...tidyDecor(saved) }
    expect(tidy).toMatchObject({ gold: rich.gold, owned: [], pots: { 'pot-mint': 1 }, decor: { ...DEFAULT_DECOR, pot: 'pot-mint' } })
    expect(gardenSchema.parse(tidy).decor).toEqual({ ...DEFAULT_DECOR, pot: 'pot-mint' })
  })

  it('nhớ ngày bắt đầu làm vườn; dữ liệu cũ thì suy ra từ mốc còn lại', () => {
    expect(run(EMPTY, { type: 'start' }, noon(3)).since).toBe(noon(3))
    expect(run({ ...rich, since: noon(1) }, { type: 'reset' }, noon(5)).since).toBe(noon(5))
    expect(sinceOf({ plant: { planted: day(2) }, attendance: { start: day(4) } }, noon(9))).toBe(new Date(2026, 2, 2).getTime())
    expect(sinceOf({ plant: null }, noon(9))).toBe(noon(9))
    expect(span(26 * 60 * MINUTE)).toBe('1 ngày 2 giờ')
  })

  it('thú cưng đổi việc theo buổi, trời mưa thì ngắm mưa', () => {
    expect(['morning', 'noon', 'afternoon', 'night'].map((p) => petMood(p as Period, 'clear'))).toEqual(['play', 'eat', 'groom', 'sleep'])
    expect([petMood('noon', 'rain'), petMood('night', 'storm')]).toEqual(['watch', 'watch'])
  })

  it('thao tác lạ bị từ chối', () => {
    expect(actionSchema.safeParse({ type: 'start' }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'buyPack', id: 'free' }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'spot', spot: { name: 'x', lat: 0, lon: 0 } }).success).toBe(false)
  })

  it('viết thời gian đếm ngược', () => {
    expect([duration(5_000), duration(65_000), duration(3_725_000)]).toEqual(['0:05', '1:05', '1:02:05'])
  })
})

const REPLY = {
  current: { temperature_2m: 31.4, apparent_temperature: 36, relative_humidity_2m: 70, weather_code: 61 },
  hourly: { time: ['2026-03-01T13:00'], temperature_2m: [32], weather_code: [3], precipitation_probability: [null] },
  daily: { time: ['2026-03-01'], temperature_2m_min: [26], temperature_2m_max: [34], weather_code: [95], precipitation_probability_max: [80] }
}

describe('thời tiết', () => {
  it('đổi mã WMO và buổi trong ngày', () => {
    expect([0, 3, 45, 61, 75, 80, 85, 95].map(skyOf)).toEqual(['clear', 'cloudy', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm'])
    expect([4, 5, 11, 15, 18].map(periodOf)).toEqual(['night', 'morning', 'noon', 'afternoon', 'night'])
  })

  it('đọc được câu trả lời của Open-Meteo, hỏi trong khoảng một ngày', () => {
    const forecast = parseForecast(REPLY, 'hcm', 1)
    expect(forecast.now.sky).toBe('rain')
    expect(forecast.hours[0]).toEqual({ time: '2026-03-01T13:00', temp: 32, sky: 'cloudy', rain: 0 })
    expect(forecast.days[0]!.sky).toBe('storm')
    expect(forecastUrl(CITIES[0]!)).toContain('forecast_days=2&forecast_hours=24')
  })

  it('nhớ tạm nửa tiếng, làm mới hoặc đổi vị trí thì hỏi lại', async () => {
    let now = 0
    const request = vi.fn(async () => new Response(JSON.stringify(REPLY)))
    const weather = createWeather(request, () => now)
    const here = (lat: number) => placeOf('here', { name: 'Đây', lat, lon: 1 })
    await weather(here(1), false)
    await weather(here(1), false)
    expect(request).toHaveBeenCalledTimes(1)
    await weather(here(2), false)
    await weather(here(2), true)
    now = 31 * 60_000
    await weather(here(2), false)
    expect(request).toHaveBeenCalledTimes(4)
  })

  it('dò vị trí theo mạng, làm tròn toạ độ; lỗi thì báo dễ hiểu', async () => {
    const reply = { success: true, city: 'Thủ Đức', latitude: 10.84944, longitude: 106.75371 }
    expect(await locate(async () => new Response(JSON.stringify(reply)))).toEqual({ name: 'Thủ Đức', lat: 10.85, lon: 106.75 })
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    await expect(locate(async () => new Response(JSON.stringify({ success: false })))).rejects.toThrow('Không dò được vị trí')
  })

  it('mất mạng thì báo lỗi dễ hiểu', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    const weather = createWeather(async () => new Response('', { status: 500 }))
    await expect(weather(CITIES[0]!, false)).rejects.toThrow('Không lấy được thời tiết')
  })
})

describe('dữ liệu cho widget macOS', () => {
  const now = new Date(2026, 11, 8, 9, 30).getTime()
  const planted = { ...EMPTY, started: true, plant: { species: 'sunflower', planted: now, bonus: 0, watered: 0 } }

  it('tính sẵn các mốc cây lớn, tới lúc chín thì mời thu hoạch', () => {
    const { entries, running } = widgetSnapshot(planted, null, now, true)
    expect(running).toBe(true)
    expect(entries[0]).toMatchObject({ at: now, state: 'growing', waterAt: null, sky: 'morning-clear' })
    expect(entries[0]!.layers).toContain('sunflower-0')
    expect(entries.some((e) => e.layers.includes('sunflower-4') && e.state === 'ripe')).toBe(true)
    expect(entries.map((e) => e.at)).toEqual([...entries.map((e) => e.at)].sort((a, b) => a - b))
  })

  it('đang chờ tưới thì có mốc tưới lại được, và đổi nền theo buổi', () => {
    const { entries } = widgetSnapshot({ ...planted, plant: { ...planted.plant, watered: now } }, null, now, true)
    expect(entries[0]!.waterAt).toBeGreaterThan(now)
    expect(new Set(entries.map((e) => e.sky.split('-')[0]))).toEqual(new Set(['morning', 'noon', 'afternoon', 'night']))
  })

  it('chưa vào vườn thì mời mở app', () => {
    const [first] = widgetSnapshot(EMPTY, null, now, false).entries
    expect(first!.state).toBe('new')
  })
})

describe('chọn hạt gieo kế tiếp', () => {
  const context = { now: 1_000_000, random: () => 0 }
  const state = { ...EMPTY, started: true, bag: ['cactus', 'sunflower', 'cactus'] }

  it('không chọn thì gieo đầu túi, chọn thì gieo đúng loại đó một lần', () => {
    expect(reduce(state, { type: 'sow' }, context).plant!.species).toBe('cactus')
    const sown = reduce(reduce(state, { type: 'pick', species: 'sunflower' }, context), { type: 'sow' }, context)
    expect(sown.plant!.species).toBe('sunflower')
    expect(sown.bag).toEqual(['cactus', 'cactus'])
    expect(sown.picked).toBeNull()
  })

  it('không chọn được hạt không có trong túi, và widget biết tên hạt sắp gieo', () => {
    expect(() => reduce(state, { type: 'pick', species: 'khong-co' }, context)).toThrow()
    expect(widgetSnapshot({ ...state, picked: 'sunflower' }, null, context.now, true).next).toBe('Hướng dương')
    expect(widgetSnapshot(EMPTY, null, context.now, true).entries[0]!.state).toBe('new')
  })
})
