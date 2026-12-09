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

/** Midday on day n counted from 01/03/2026. */
const noon = (n: number) => new Date(2026, 2, n, 12).getTime()
const day = (n: number) => dateKey(new Date(noon(n)))
const MINUTE = 60_000
const run = (state: Garden, action: Action, now = noon(1), ...rolls: number[]) => {
  const queue = [...rolls]
  return reduce(state, action, { now, random: () => queue.shift() ?? 0 })
}
const rich: Garden = { ...EMPTY, started: true, gold: 10_000, gems: 1_000 }
const checkIn = (state: Garden, ...days: number[]) => days.reduce((next, n) => run(next, { type: 'checkin' }, noon(n)), state)

describe('seeds and odds', () => {
  it('tier odds add up to 100%, within a tier they split evenly among plants', () => {
    expect(Object.values(BASIC_ODDS).reduce((a, b) => a + b, 0)).toBe(100)
    expect(SPECIES.reduce((sum, s) => sum + speciesOdds(s), 0)).toBe(100)
    expect(speciesOdds(speciesById.get('cactus')!)).toBe(speciesOdds(speciesById.get('sunflower')!))
  })

  it('rolls the right tier by threshold, then the right plant within the tier', () => {
    const roll = (rarity: number, kind: number) => {
      const queue = [rarity, kind]
      return rollSeed(() => queue.shift()!)
    }
    expect([roll(0, 0), roll(0.449, 0.9), roll(0.45, 0), roll(0.75, 0), roll(0.93, 0), roll(0.999, 0.9)])
      .toEqual(['cactus', 'sunflower', 'tulip', 'strawberry', 'sakura', 'apricot'])
  })

  it('counts the right odds over very many rolls', () => {
    let seed = 7
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    const hits: Record<string, number> = {}
    for (let i = 0; i < 40_000; i++) {
      const { rarity } = speciesById.get(rollSeed(random))!
      hits[rarity] = (hits[rarity] ?? 0) + 1
    }
    for (const [rarity, share] of Object.entries(BASIC_ODDS)) expect(hits[rarity]! / 400).toBeCloseTo(share, 0)
  })

  it('premium bags are guaranteed Rare or higher', () => {
    const fancy = PACKS.find((p) => p.id === 'fancy')!
    expect(speciesById.get(rollSeed(() => 0, fancy.odds))!.rarity).toBe('rare')
  })
})

describe('growing plants', () => {
  const start = () => run(EMPTY, { type: 'start' })

  it('first time gifted one Common plant, no choice', () => {
    const state = start()
    expect(state.plant).toEqual({ species: 'cactus', planted: noon(1), bonus: 0, watered: 0 })
    expect(state.loot).toMatchObject({ from: 'start', seeds: ['cactus'] })
    expect(run(state, { type: 'start' }).plant).toEqual(state.plant)
    expect(gardenSchema.parse(state)).toEqual(state)
  })

  it('grows by real time: Common 10 minutes, through all five stages', () => {
    const plant = start().plant!
    expect([0, 1, 4, 7, 10].map((m) => stageOf(plant, noon(1) + m * MINUTE))).toEqual([0, 1, 2, 3, 4])
    expect(growMs('phoenix')).toBe(360 * MINUTE)
    expect(isRipe(plant, noon(1) + 10 * MINUTE)).toBe(true)
  })

  it('watering cuts 1/10, must wait 1/5 of the time to water again; fertiliser halves the remaining time', () => {
    let state = run(start(), { type: 'water' })
    expect(state.plant!.bonus).toBe(MINUTE)
    expect(waterIn(state.plant!, noon(1))).toBe(2 * MINUTE)
    expect(() => run(state, { type: 'water' }, noon(1) + MINUTE)).toThrow('ẩm')
    state = run({ ...state, fertilizer: 1 }, { type: 'fertilize' })
    expect(state.plant!.bonus).toBe(MINUTE + 4.5 * MINUTE)
    expect(state.fertilizer).toBe(0)
  })

  it('a plant that just ripened can still be watered or fertilised with nothing lost; clock skew does not make progress negative', () => {
    const state = { ...start(), fertilizer: 1 }
    const ripe = noon(1) + 10 * MINUTE
    expect(run(state, { type: 'fertilize' }, ripe)).toMatchObject({ fertilizer: 1, plant: state.plant })
    expect(run(state, { type: 'water' }, ripe).plant).toEqual(state.plant)
    expect(remaining(state.plant!, noon(1) - 900)).toBe(growMs('cactus'))
  })

  it('harvest gives gold, is recorded in the ledger, occasionally drops a seed', () => {
    const ripe = noon(1) + 10 * MINUTE
    expect(() => run(start(), { type: 'harvest' })).toThrow('chưa lớn')
    const lucky = run(start(), { type: 'harvest' }, ripe, 0.1, 0.95, 0)
    expect(lucky).toMatchObject({ plant: null, gold: 20, gems: 1, xp: 10, bag: ['sakura'], album: { cactus: { grown: 1, traded: 0 } } })
    expect(run(start(), { type: 'harvest' }, ripe, 0.9)).toMatchObject({ bag: [], gems: 1 })
  })

  it('sows the first seed in the bag, a kind already planted is still allowed; an empty bag picks up a Common seed', () => {
    const state = run({ ...rich, bag: ['apple', 'tulip'], album: { apple: { grown: 1, traded: 0 } } }, { type: 'sow' })
    expect(state.plant!.species).toBe('apple')
    expect(state.bag).toEqual(['tulip'])
    expect(run(rich, { type: 'sow' }).plant!.species).toBe('cactus')
    expect(() => run(state, { type: 'sow' })).toThrow('có cây rồi')
  })

  it('exchanges 2 duplicate plants for 1 seed of a higher tier, always keeping one plant', () => {
    const state = { ...rich, album: { cactus: { grown: 3, traded: 0 }, phoenix: { grown: 5, traded: 0 } } }
    expect(spare(state, 'cactus')).toBe(2)
    const traded = run(state, { type: 'trade', species: 'cactus' })
    expect(traded).toMatchObject({ bag: ['tulip'], album: { cactus: { grown: 3, traded: 2 } } })
    expect(() => run(traded, { type: 'trade', species: 'cactus' })).toThrow('cây trùng')
    expect(() => run(state, { type: 'trade', species: 'phoenix' })).toThrow('Mythic')
  })

  it('replanting a new garden clears everything, keeping only the weather location', () => {
    const state = run({ ...rich, city: 'hue', bag: ['apple'], owned: ['pot-mint'], album: { apple: { grown: 1, traded: 0 } } }, { type: 'reset' })
    expect(state).toMatchObject({ started: true, gold: 0, gems: 0, bag: [], owned: [], album: {}, city: 'hue' })
    expect(state.plant!.species).toBe('cactus')
  })
})

describe('wheel', () => {
  it('the first spin is free, free again 4 hours later, in between it costs gold', () => {
    const first = run({ ...EMPTY, started: true }, { type: 'spin' }, noon(1), 0)
    expect(first).toMatchObject({ gold: 30, loot: { from: 'wheel', slice: 0 } })
    expect(() => run(first, { type: 'spin' }, noon(1) + MINUTE, 0)).toThrow('vàng')
    expect(run({ ...first, gold: 100 }, { type: 'spin' }, noon(1) + MINUTE, 0).gold).toBe(30)
    expect(run(first, { type: 'spin' }, noon(1) + FREE_SPIN_MS, 0).gold).toBe(60)
  })

  it('ten prizes: little and lots of gold, diamonds, fertiliser, seeds and pots of three tiers', () => {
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

  it('luck shifts odds toward great gifts, the total is still 100% even at max tier', () => {
    for (const luck of [0, 7, SKILLS.luck.max]) expect(SLICES.reduce((sum, slice) => sum + weightOf(slice, luck), 0)).toBe(10_000)
    expect(SLICES.map((slice) => weightOf(slice, SKILLS.luck.max))).toEqual([1480, 2000, 300, 1300, 1680, 70, 1600, 300, 1200, 70])
  })
})

describe('check-in', () => {
  it('missing day 5 means the day 6 check-in fills cell 5, cell 6 needs a make-up check-in', () => {
    let state = checkIn({ ...rich }, 1, 2, 3, 4, 6)
    expect(cycleOf(state.attendance, day(6))).toMatchObject({ month: 5, weekCount: 5, checked: true, missed: 1 })
    const gold = state.gold
    state = run(state, { type: 'makeup' }, noon(6))
    expect(cycleOf(state.attendance, day(6))).toMatchObject({ month: 6, weekCount: 6, missed: 0 })
    expect(state.loot).toMatchObject({ from: 'checkin', gold: 230, gems: 0, seeds: [], pots: ['pot-clay'] })
    expect(state.gold).toBe(gold - 50 + 230)
    expect(() => run(state, { type: 'makeup' }, noon(6))).toThrow('Không có ngày')
  })

  it('once a day, must check in today first and only then make up', () => {
    const state = checkIn(EMPTY, 1)
    expect(() => run(state, { type: 'checkin' }, noon(1))).toThrow('rồi')
    expect(() => run(state, { type: 'makeup' }, noon(3))).toThrow('trước')
  })

  it('special marks count by cells filled, not by calendar day', () => {
    const six = checkIn(EMPTY, 1, 3, 4, 5, 6, 7)
    const seven = checkIn(six, 8)
    expect(seven.gems - six.gems).toBe(MONTH_REWARDS[6]!.gems!)
    expect(seven.loot!.seeds.map((id) => speciesById.get(id)!.rarity)).toContain('rare')
  })

  it('diamonds only come at the 7-day marks, ordinary days give gold plus a seed or pot', () => {
    for (const reward of WEEK_REWARDS) expect(reward.gold && (reward.seed || reward.pot)).toBeTruthy()
    const gemDays = (rewards: readonly { gems?: number }[]) => rewards.flatMap((reward, i) => (reward.gems ? [i + 1] : []))
    expect(gemDays(WEEK_REWARDS)).toEqual([7])
    expect(gemDays(MONTH_REWARDS)).toEqual([7, 14, 21, 28])
  })

  it('filling all 28 cells gives an Epic seed and pot, day 29 begins a new cycle', () => {
    const state = checkIn(EMPTY, ...Array.from({ length: 28 }, (_, i) => i + 1))
    expect(state.bag).toContain('sakura')
    expect(state.pots['pot-sun']).toBeGreaterThan(0)
    expect(cycleOf(state.attendance, day(29))).toMatchObject({ day: 1, month: 0, weekCount: 0 })
    expect(gardenSchema.parse(state)).toEqual(state)
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1)
  })
})

describe('experience and skills', () => {
  it('needs more and more then stays at 400 experience per level', () => {
    expect([xpFor(1), xpFor(2), xpFor(37), xpFor(500)]).toEqual([40, 50, 400, 400])
    expect(levelOf(39)).toEqual({ level: 1, into: 39, need: 40 })
    expect(levelOf(90)).toEqual({ level: 3, into: 0, need: 60 })
  })

  it('skills unlock in a loop; rate skills are capped, gift and additive skills go on forever', () => {
    expect(skillsUpTo(7)).toEqual(['water', 'luck', 'gems', 'water', 'xp', 'water'])
    const far = skillsUpTo(1001)
    const count = (skill: string) => far.filter((s) => s === skill).length
    expect([count('water'), count('luck')]).toEqual([30, 20])
    expect(count('gems') + count('xp')).toBe(950)
    expect(new Set(far.slice(-20))).toEqual(new Set(['gems', 'xp']))
  })

  it('a harvest level-up is announced, and the gift skill gives diamonds immediately', () => {
    const ripe = noon(1) + 10 * MINUTE
    const state = { ...run(EMPTY, { type: 'start' }), xp: 85 }
    const next = run(state, { type: 'harvest' }, ripe, 0.9)
    expect(next.loot).toMatchObject({ xp: 10, level: 3, skills: ['luck'], gems: 1 })
    // Level 4: unlocks the diamond gift.
    const jump = run({ ...run(EMPTY, { type: 'start' }), xp: 149 }, { type: 'harvest' }, ripe, 0.9)
    expect(jump.loot).toMatchObject({ level: 4, skills: ['gems'] })
    expect(jump.gems).toBe(1 + LEVEL_GEMS)
    expect(gardenSchema.parse(jump)).toEqual(jump)
  })

  it('learning adds experience, fast watering shortens the wait', () => {
    const xp = 100_000
    const perks = perksOf(xp)
    expect(perks.water).toBe(30)
    const ripe = noon(1) + 10 * MINUTE
    expect(run({ ...run(EMPTY, { type: 'start' }), xp }, { type: 'harvest' }, ripe, 0.9).xp).toBe(xp + 10 + perks.xp * XP_BONUS)
    const watered = run({ ...run(EMPTY, { type: 'start' }), xp }, { type: 'water' })
    expect(waterIn(watered.plant!, noon(1), perks.water)).toBe(2 * MINUTE * 0.7)
  })
})

describe('shop items', () => {
  const art = { pot: SKINS, wall: WALLS, floor: FLOORS, lamp: LAMPS, pet: { ...LOOKS, ...CRITTERS }, corner: CORNERS }

  it('each kind has at least 10 items, every item has a picture, ids are unique', () => {
    for (const [kind, drawings] of Object.entries(art)) {
      const items = DECOR.filter((d) => d.kind === kind)
      expect(items.length, kind).toBeGreaterThanOrEqual(10)
      expect(items.map((d) => d.id).filter((id) => !(id in drawings)), kind).toEqual([])
    }
    expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length)
  })

  it('pets are only household animals, every one has a name and a breed', () => {
    for (const pet of DECOR.filter((d) => d.kind === 'pet')) {
      expect(pet.id).toMatch(/^pet-(cat|dog|bunny|hamster|bird)/)
      expect(pet.note).toBeTruthy()
    }
  })
})

describe('collectible pots', () => {
  const rich = { ...run(EMPTY, { type: 'start' }), gold: 10_000, gems: 1000 }

  it('level 1 when first owned, then 2, 3, 4 more copies are needed to level up', () => {
    expect([0, 1, 2, 3, 5, 6, 10].map((copies) => potLevel(copies).level)).toEqual([0, 1, 1, 2, 2, 3, 4])
    expect(potLevel(4)).toEqual({ level: 2, into: 1, need: 3 })
  })

  it('Common and Uncommon have no effect; each level adds 0.1%; each tier has two pots', () => {
    for (const rarity of RARITIES) expect(Object.values(POTS).filter((p) => p.rarity === rarity.id)).toHaveLength(2)
    for (const [id, pot] of Object.entries(POTS)) {
      const plain = pot.rarity === 'common' || pot.rarity === 'uncommon'
      expect(Boolean(pot.stat), id).toBe(!plain)
      expect(id in POT_EFFECTS, id).toBe(!plain)
    }
    expect([1, 3, 6].map((copies) => potPower('pot-barrel', copies))).toEqual([5, 5.1, 5.2])
    expect(potPower('pot-clay', 10)).toBe(0)
  })

  it('duplicate pots contribute to levelling; the shop sells up to Rare, Epic is a gift, Legend and above come from the wheel', () => {
    const one = run(rich, { type: 'buyDecor', id: 'pot-barrel' })
    expect(one).toMatchObject({ gold: 9400, pots: { 'pot-barrel': 1 }, decor: { pot: 'pot-barrel' }, loot: { from: 'pot', pots: ['pot-barrel'] } })
    const two = run({ ...one, decor: { ...one.decor, pot: 'pot-clay' } }, { type: 'buyDecor', id: 'pot-barrel' })
    expect(two).toMatchObject({ pots: { 'pot-barrel': 2 }, decor: { pot: 'pot-clay' } })
    expect(() => run(rich, { type: 'buyDecor', id: 'pot-sun' })).toThrow('quà sự kiện')
    expect(() => run(rich, { type: 'buyDecor', id: 'pot-royal' })).toThrow('vòng quay')
    expect(() => run(rich, { type: 'equip', id: 'pot-royal' })).toThrow('Chưa có')
    expect(gardenSchema.parse(one)).toEqual(one)
  })

  it('only the pot in use adds its effect when harvesting and watering', () => {
    const ripe = noon(1) + 10 * MINUTE
    const using = (pot: string) => ({ ...rich, gold: 0, gems: 0, pots: { [pot]: 1 }, decor: { ...rich.decor, pot } })
    // Gold 20 +12% = 22.4: always 22, the fraction is the chance of 23.
    expect(run(using('pot-royal'), { type: 'harvest' }, ripe, 0.9).gold).toBe(22)
    expect(run(using('pot-royal'), { type: 'harvest' }, ripe, 0.1, 0.9).gold).toBe(23)
    expect(run(using('pot-phoenix'), { type: 'harvest' }, ripe, 0.9).xp).toBe(11)
    expect(run(using('pot-galaxy'), { type: 'harvest' }, ripe, 0.1, 0.9).gems).toBe(2)
    expect(run(using('pot-rainbow'), { type: 'harvest' }, ripe, 0.4, 0, 0).bag).toHaveLength(1)
    expect(waterCut(using('pot-night'))).toBe(7)
    expect(waterCut({ ...using('pot-night'), decor: rich.decor })).toBe(0)
  })

  it('pots bought earlier are kept', () => {
    expect(tidyDecor({ owned: ['pot-royal', 'wall-mint'], decor: { pot: 'pot-royal' } }))
      .toMatchObject({ owned: ['wall-mint'], pots: { 'pot-royal': 1 }, decor: { pot: 'pot-royal' } })
  })
})

describe('Legend and Mythic only come by luck on the wheel', () => {
  const treasure = (id: string) => ['legend', 'mythic'].includes(speciesById.get(id)?.rarity ?? POTS[id]!.rarity)
  const sweep = Array.from({ length: 1000 }, (_, i) => i / 1000)

  it('random seeds, pots and the two seed bags never go beyond Epic', () => {
    for (const roll of [...sweep, 0.999999999]) {
      for (const pack of PACKS) expect(treasure(rollSeed(() => roll, pack.odds))).toBe(false)
      expect(treasure(rollSeed(() => roll))).toBe(false)
      expect(treasure(rollPot(() => roll))).toBe(false)
    }
  })

  it('so do check-ins, achievements and level-up gifts', () => {
    const gifts = [...WEEK_REWARDS, ...MONTH_REWARDS, ...Array.from({ length: 60 }, (_, i) => levelGift(i + 2))]
    for (const gift of gifts) for (const kind of [gift.seed, gift.pot]) expect(['legend', 'mythic']).not.toContain(kind)
  })

  it('duplicate plants cannot be exchanged up to Legend', () => {
    const state = { ...EMPTY, started: true, album: { sakura: { grown: 9, traded: 0 } } }
    expect(() => run(state, { type: 'trade', species: 'sakura' })).toThrow('vòng quay')
  })

  it('the wheel has seeds and pots of both tiers', () => {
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

describe('repeating achievements and level-up gifts', () => {
  const water = QUESTS.find((q) => q.id === 'water-5')!
  const full = (id: string, have: number) => ({ ...EMPTY, started: true, quests: { [id]: { have, done: 0 } } })

  it('counts every deed done', () => {
    let state = run(EMPTY, { type: 'start' })
    state = run(state, { type: 'water' })
    expect(tallyOf(state, 'water-5')).toEqual({ have: 1, done: 0 })
    expect(tallyOf(state, 'water-40')).toEqual({ have: 1, done: 0 })
    expect(tallyOf(run({ ...state, fertilizer: 1 }, { type: 'fertilize' }), 'feed-2').have).toBe(1)
    expect(tallyOf(run(state, { type: 'checkin' }), 'checkin-7').have).toBe(1)
    expect(tallyOf(run(state, { type: 'spin' }), 'spin-5').have).toBe(1)
    expect(tallyOf(run(state, { type: 'harvest' }, noon(1) + 20 * MINUTE, 0.9), 'harvest-3').have).toBe(1)
  })

  it('reaching the count gives the reward, counts a new round and records the completion count; the surplus is kept', () => {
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

  it('random gifts are the right tier by difficulty, never beyond Epic', () => {
    for (const quest of QUESTS) {
      const allowed = Object.keys(PRIZES[quest.difficulty].odds)
      for (const tier of [0, 0.5, 0.999]) {
        for (const kind of [0, 0.9]) {
          const next = run(full(quest.id, quest.goal), { type: 'claim', quest: quest.id }, noon(1), tier, kind, 0)
          const { seeds, pots } = next.loot!
          expect(seeds.length + pots.length).toBe(1)
          const rarity = seeds[0] ? speciesById.get(seeds[0])!.rarity : POTS[pots[0]!]!.rarity
          expect(allowed).toContain(rarity)
          expect(['legend', 'mythic']).not.toContain(rarity)
        }
      }
    }
  })

  it('a hard achievement gives 80% Rare, 20% Epic', () => {
    expect(PRIZES.hard.odds).toEqual({ rare: 80, epic: 20 })
    const hits = { rare: 0, epic: 0 }
    for (let i = 0; i < 100; i++) hits[rollRarity(() => i / 100, PRIZES.hard.odds) as 'rare' | 'epic']++
    expect(hits).toEqual({ rare: 80, epic: 20 })
  })

  it('a level-up gives seeds; level 5 gives a Rare pot, level 10 an Epic pot', () => {
    expect([levelGift(4), levelGift(5), levelGift(10)]).toEqual([{ seed: 'any' }, { pot: 'rare' }, { pot: 'epic' }])
    // With 219/220 experience: finishing a harvest reaches level 5.
    const next = run({ ...run(EMPTY, { type: 'start' }), xp: 219 }, { type: 'harvest' }, noon(1) + 10 * MINUTE, 0.9)
    expect(next.loot).toMatchObject({ level: 5, pots: ['pot-melon'] })
  })
})

describe('notifications', () => {
  const at = (hour: number, minute = 0) => new Date(2026, 2, 1, hour, minute).getTime()
  // A Mythic plant (6 hours to ripen) sown at 6:30, not watered yet.
  const state: Garden = { ...EMPTY, started: true, plant: { species: 'phoenix', planted: at(6, 30), bonus: 0, watered: 0 } }

  it('morning and evening visits; once per slot, one per time', () => {
    const morning = dueNotice(state, NONE, at(7, 5))!
    expect(morning.kind).toBe('morning')
    expect(dueNotice(state, morning.sent, at(7, 10))).toBeNull()
    expect(dueNotice(state, morning.sent, at(7, 20))!.kind).toBe('water')
    expect(dueNotice(state, NONE, at(18, 1))!.kind).toBe('evening')
  })

  it('reminds to check in from noon if not checked in that day', () => {
    const noonTime = dueNotice(state, NONE, at(12))!
    expect(noonTime.kind).toBe('checkin')
    const done = { ...state, attendance: { ...state.attendance, last: dateKey(new Date(at(12))) } }
    expect(dueNotice(done, NONE, at(12))!.kind).toBe('water')
  })

  it('reminds to water when the soil has been dry 10 minutes, once per dry spell', () => {
    // Already reminded to visit the plant and already checked in: only watering is left.
    const today = dateKey(new Date(at(8)))
    const only = { ...state, attendance: { ...state.attendance, last: today } }
    const greeted = { ...NONE, morning: today }
    expect(dueNotice(only, greeted, at(6, 35))).toBeNull()
    const first = dueNotice(only, greeted, at(8))!
    expect(first.kind).toBe('water')
    expect(dueNotice(only, first.sent, at(9))).toBeNull()
    // Watered then dry again (a Mythic plant waits 72 minutes): remind once more.
    const watered = { ...only, plant: { ...only.plant!, watered: at(8, 5) } }
    expect(dueNotice(watered, first.sent, at(9, 20))).toBeNull()
    expect(dueNotice(watered, first.sent, at(9, 30))!.kind).toBe('water')
  })

  it('silent at night or when not playing', () => {
    expect(dueNotice(state, NONE, at(23))).toBeNull()
    expect(dueNotice(EMPTY, NONE, at(7, 30))).toBeNull()
  })
})

describe('shop and data', () => {
  it('buys seed bags, fertiliser, decor items', () => {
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

  it('old-style data is converted, keeping wealth and check-ins', () => {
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

  it('changing the decor catalogue does not lose the garden: a removed item is replaced by an available one', () => {
    const saved = { ...rich, owned: ['view-sea', 'pot-mint'], decor: { pot: 'pot-mint', view: 'view-sea', floor: 'floor-wood' } }
    const tidy = { ...saved, ...tidyDecor(saved) }
    expect(tidy).toMatchObject({ gold: rich.gold, owned: [], pots: { 'pot-mint': 1 }, decor: { ...DEFAULT_DECOR, pot: 'pot-mint' } })
    expect(gardenSchema.parse(tidy).decor).toEqual({ ...DEFAULT_DECOR, pot: 'pot-mint' })
  })

  it('remembers the gardening start date; old data infers it from the remaining marks', () => {
    expect(run(EMPTY, { type: 'start' }, noon(3)).since).toBe(noon(3))
    expect(run({ ...rich, since: noon(1) }, { type: 'reset' }, noon(5)).since).toBe(noon(5))
    expect(sinceOf({ plant: { planted: day(2) }, attendance: { start: day(4) } }, noon(9))).toBe(new Date(2026, 2, 2).getTime())
    expect(sinceOf({ plant: null }, noon(9))).toBe(noon(9))
    expect(span(26 * 60 * MINUTE)).toBe('1 ngày 2 giờ')
  })

  it('the pet changes activity by time of day, watching the rain when it rains', () => {
    expect(['morning', 'noon', 'afternoon', 'night'].map((p) => petMood(p as Period, 'clear'))).toEqual(['play', 'eat', 'groom', 'sleep'])
    expect([petMood('noon', 'rain'), petMood('night', 'storm')]).toEqual(['watch', 'watch'])
  })

  it('unknown actions are rejected', () => {
    expect(actionSchema.safeParse({ type: 'start' }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'buyPack', id: 'free' }).success).toBe(false)
    expect(actionSchema.safeParse({ type: 'spot', spot: { name: 'x', lat: 0, lon: 0 } }).success).toBe(false)
  })

  it('writing the countdown time', () => {
    expect([duration(5_000), duration(65_000), duration(3_725_000)]).toEqual(['0:05', '1:05', '1:02:05'])
  })
})

const REPLY = {
  current: { temperature_2m: 31.4, apparent_temperature: 36, relative_humidity_2m: 70, weather_code: 61 },
  hourly: { time: ['2026-03-01T13:00'], temperature_2m: [32], weather_code: [3], precipitation_probability: [null] },
  daily: { time: ['2026-03-01'], temperature_2m_min: [26], temperature_2m_max: [34], weather_code: [95], precipitation_probability_max: [80] }
}

describe('weather', () => {
  it('WMO code and time-of-day conversion', () => {
    expect([0, 3, 45, 61, 75, 80, 85, 95].map(skyOf)).toEqual(['clear', 'cloudy', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm'])
    expect([4, 5, 11, 15, 18].map(periodOf)).toEqual(['night', 'morning', 'noon', 'afternoon', 'night'])
  })

  it("reads Open-Meteo's answer, asked over about a day", () => {
    const forecast = parseForecast(REPLY, 'hcm', 1)
    expect(forecast.now.sky).toBe('rain')
    expect(forecast.hours[0]).toEqual({ time: '2026-03-01T13:00', temp: 32, sky: 'cloudy', rain: 0 })
    expect(forecast.days[0]!.sky).toBe('storm')
    expect(forecastUrl(CITIES[0]!)).toContain('forecast_days=2&forecast_hours=24')
  })

  it('cached for half an hour, refreshing or changing location asks again', async () => {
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

  it('locates by network, rounds coordinates; on error reports clearly', async () => {
    const reply = { success: true, city: 'Thủ Đức', latitude: 10.84944, longitude: 106.75371 }
    expect(await locate(async () => new Response(JSON.stringify(reply)))).toEqual({ name: 'Thủ Đức', lat: 10.85, lon: 106.75 })
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    await expect(locate(async () => new Response(JSON.stringify({ success: false })))).rejects.toThrow('Không dò được vị trí')
  })

  it('with no network it reports a clear error', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    const weather = createWeather(async () => new Response('', { status: 500 }))
    await expect(weather(CITIES[0]!, false)).rejects.toThrow('Không lấy được thời tiết')
  })
})

describe('data for the macOS widget', () => {
  const now = new Date(2026, 11, 8, 9, 30).getTime()
  const planted = { ...EMPTY, started: true, plant: { species: 'sunflower', planted: now, bonus: 0, watered: 0 } }

  it('precomputes the plant growth marks, and invites harvest when ripe', () => {
    const { entries, running } = widgetSnapshot(planted, null, now, true)
    expect(running).toBe(true)
    expect(entries[0]).toMatchObject({ at: now, state: 'growing', waterAt: null, sky: 'morning-clear' })
    expect(entries[0]!.layers).toContain('sunflower-0')
    expect(entries.some((e) => e.layers.includes('sunflower-4') && e.state === 'ripe')).toBe(true)
    expect(entries.map((e) => e.at)).toEqual([...entries.map((e) => e.at)].sort((a, b) => a - b))
  })

  it('while waiting to water there is a mark for watering again, and the background changes by time of day', () => {
    const { entries } = widgetSnapshot({ ...planted, plant: { ...planted.plant, watered: now } }, null, now, true)
    expect(entries[0]!.waterAt).toBeGreaterThan(now)
    expect(new Set(entries.map((e) => e.sky.split('-')[0]))).toEqual(new Set(['morning', 'noon', 'afternoon', 'night']))
  })

  it('never entered the garden: invites opening the app', () => {
    const [first] = widgetSnapshot(EMPTY, null, now, false).entries
    expect(first!.state).toBe('new')
  })
})

describe('picking the next seed to sow', () => {
  const context = { now: 1_000_000, random: () => 0 }
  const state = { ...EMPTY, started: true, bag: ['cactus', 'sunflower', 'cactus'] }

  it('if none chosen sow the first in the bag, if chosen sow exactly that kind once', () => {
    expect(reduce(state, { type: 'sow' }, context).plant!.species).toBe('cactus')
    const sown = reduce(reduce(state, { type: 'pick', species: 'sunflower' }, context), { type: 'sow' }, context)
    expect(sown.plant!.species).toBe('sunflower')
    expect(sown.bag).toEqual(['cactus', 'cactus'])
    expect(sown.picked).toBeNull()
  })

  it('a seed not in the bag cannot be chosen, and the widget knows the name of the seed about to be sown', () => {
    expect(() => reduce(state, { type: 'pick', species: 'khong-co' }, context)).toThrow()
    expect(widgetSnapshot({ ...state, picked: 'sunflower' }, null, context.now, true).next).toBe('Hướng dương')
    expect(widgetSnapshot(EMPTY, null, context.now, true).entries[0]!.state).toBe('new')
  })
})
