/** Garden game rules: pure calculation, the current time and chance are always passed in from outside. */
import { PRIZES, QUESTS, type Deed, type Tally } from './achievements'
import { cycleOf, MAKEUP_COST, NO_ATTENDANCE, stamp, WEEK_DAYS, type Attendance, type Reward } from './attendance'
import {
  decorById, DEFAULT_DECOR, FERTILIZER_PRICE, isTreasure, nextRarity, PACKS, pickOf, rarityOf, rollRarity, rollSeed, speciesById,
  type DecorKind, type Price
} from './catalog'
import { dateKey } from '../../../core/shared/date'
import { LEVEL_GEMS, levelGift, levelOf, perksOf, skillsUpTo, XP_BONUS, type Skill } from './level'
import { pickPot, POTS, potPower, rollPot, type PotStat } from './pots'
import { DEFAULT_CITY, HERE, type Spot } from './weather'
import { freeSpinIn, rollSlice, SLICES, SPIN_COST } from './wheel'

/** Number of duplicate plants that must be given up to get a seed of a higher tier. */
export const TRADE_COST = 2
export const MAX_BAG = 500
/** Chance of getting an extra seed after harvest. */
const HARVEST_SEED_CHANCE = 0.35

export interface Plant {
  species: string
  /** Time of sowing (ms). */
  planted: number
  /** Time added by watering and fertilising (ms). */
  bonus: number
  /** Latest watering (ms), 0 means never watered. */
  watered: number
}

/** What was just received, so the UI can pop it up to show off. */
export interface Loot {
  from: 'start' | 'harvest' | 'checkin' | 'wheel' | 'pack' | 'trade' | 'pot' | 'goal'
  gold: number
  gems: number
  fertilizer: number
  seeds: string[]
  /** The wheel cell that was hit. */
  slice: number | null
  /** Experience just earned; on a level-up it carries the new level and the skills just unlocked. */
  xp: number
  level: number | null
  skills: Skill[]
  /** The pot just obtained. */
  pots: string[]
}

const nothing = (from: Loot['from']): Loot => ({ from, gold: 0, gems: 0, fertilizer: 0, seeds: [], slice: null, xp: 0, level: null, skills: [], pots: [] })

export interface Garden {
  /** Whether the first plant has been given yet. */
  started: boolean
  /** When gardening began (ms). */
  since: number
  plant: Plant | null
  /** Seeds waiting to be sown, in the order received. */
  bag: string[]
  /** The kind the player picked to sow next; null (default, and after every sowing) is the first seed in the bag. */
  picked: string | null
  /** Kinds already grown: the number planted and the number exchanged. */
  album: Record<string, { grown: number; traded: number }>
  gold: number
  gems: number
  fertilizer: number
  /** Total plant-growing experience; the level and skills are computed from it. */
  xp: number
  attendance: Attendance
  /** Latest free spin (ms). */
  spun: number
  /** Decor items bought (pots are counted separately in `pots`). */
  owned: string[]
  /** Number of pots obtained of each kind, not counting the terracotta one you start with. */
  pots: Record<string, number>
  /** Items in use. */
  decor: Record<DecorKind, string>
  city: string
  /** Current location, used when `city` is HERE. */
  spot: Spot | null
  /** Progress of each achievement; if nothing was done it is absent. */
  quests: Record<string, Tally>
  loot: Loot | null
}

export const EMPTY: Garden = {
  started: false,
  since: 0,
  plant: null,
  bag: [],
  picked: null,
  album: {},
  gold: 0,
  gems: 0,
  fertilizer: 0,
  xp: 0,
  attendance: NO_ATTENDANCE,
  spun: 0,
  owned: [],
  pots: {},
  decor: DEFAULT_DECOR,
  city: DEFAULT_CITY,
  spot: null,
  quests: {},
  loot: null
}

export type Action =
  | { type: 'water' }
  | { type: 'fertilize' }
  | { type: 'harvest' }
  /** Sows the chosen seed, or the first seed in the bag if none is chosen; with an empty bag one Common seed is picked up. */
  | { type: 'sow' }
  /** Picks the next seed to sow. */
  | { type: 'pick'; species: string }
  | { type: 'trade'; species: string }
  | { type: 'checkin' }
  | { type: 'makeup' }
  | { type: 'spin' }
  | { type: 'buyPack'; id: string }
  | { type: 'buyFertilizer' }
  | { type: 'buyDecor'; id: string }
  | { type: 'equip'; id: string }
  | { type: 'claim'; quest: string }
  | { type: 'city'; city: string }
  /** "Replant a new garden": clears everything, keeping only the weather location. */
  | { type: 'reset' }
  /** Actions only the background part sends. */
  | { type: 'start' }
  | { type: 'spot'; spot: Spot }
  /** Someone else waters on the owner's behalf (via a share link): the plant grows by one watering, not counting toward the owner's wait time or achievements. */
  | { type: 'assist' }

export interface Context { now: number; random: () => number }

export const growMs = (species: string) => rarityOf(speciesById.get(species)!.rarity).minutes * 60_000
export function remaining(plant: Plant, now: number) {
  const total = growMs(plant.species)
  // The UI counts by the second so `now` may be slightly earlier than sowing time: do not exceed the total time.
  return Math.min(total, Math.max(0, total - (now - plant.planted) - plant.bonus))
}
export const progress = (plant: Plant, now: number) => (growMs(plant.species) - remaining(plant, now)) / growMs(plant.species)
export const isRipe = (plant: Plant, now: number) => remaining(plant, now) === 0

/** Each watering is spaced 1/5 of the plant's growth time apart; the fast-watering skill shortens it further by `cut` %. */
export const waterCooldown = (plant: Plant, cut = 0) => (growMs(plant.species) / 5) * (1 - cut / 100)

/** How long (ms) the owner must still wait to water again; 0 means can water. */
export function waterIn(plant: Plant, now: number, cut = 0) {
  const cooldown = waterCooldown(plant, cut)
  // Upper bound: setting the machine clock back never makes you wait more than one watering interval.
  return plant.watered ? Math.min(cooldown, Math.max(0, plant.watered + cooldown - now)) : 0
}

/** 0 seed · 1 sprout · 2 seedling · 3 budding · 4 mature. */
export function stageOf(plant: Plant, now: number): 0 | 1 | 2 | 3 | 4 {
  const ratio = progress(plant, now)
  if (ratio >= 1) return 4
  if (ratio >= 0.67) return 3
  if (ratio >= 0.34) return 2
  return ratio >= 0.1 ? 1 : 0
}

export const STAGE_NAMES = ['Hạt mầm', 'Nảy mầm', 'Cây con', 'Ra nụ', 'Trưởng thành'] as const

/** Duplicate plants still exchangeable: always keep one of each kind. */
export const spare = (state: Garden, species: string) => {
  const entry = state.album[species]
  return entry ? Math.max(0, entry.grown - entry.traded - 1) : 0
}

export const potCopies = (state: Garden, id: string) => (state.pots[id] ?? 0) + (decorById.get(id)?.price === null && id in POTS ? 1 : 0)

export const owns = (state: Garden, id: string) =>
  id in POTS ? potCopies(state, id) > 0 : decorById.get(id)?.price === null || state.owned.includes(id)

/** The effect of the pot in use, in %; a pot without that effect gives 0. */
const potBonus = (state: Garden, stat: PotStat) =>
  POTS[state.decor.pot]?.stat === stat ? potPower(state.decor.pot, potCopies(state, state.decor.pot)) : 0

/** How many % the watering wait is cut: skill plus pot. */
export const waterCut = (state: Garden) => perksOf(state.xp).water + potBonus(state, 'water')

/** Adds `percent` %. The fractional part becomes a chance of +1, so every 0.1% has an effect. */
function boost(value: number, percent: number, random: () => number) {
  if (!percent) return value
  const extra = (value * percent) / 100
  return value + Math.floor(extra) + (random() < extra % 1 ? 1 : 0)
}

function collect(state: Garden, id: string): Garden {
  return { ...state, pots: { ...state.pots, [id]: (state.pots[id] ?? 0) + 1 }, loot: { ...nothing('pot'), pots: [id] } }
}

export const affords = (state: Garden, price: Price) => state.gold >= (price.gold ?? 0) && state.gems >= (price.gems ?? 0)

export const tallyOf = (state: Garden, quest: string): Tally => state.quests[quest] ?? { have: 0, done: 0 }

export const hasGift = (state: Garden) => QUESTS.some((quest) => tallyOf(state, quest.id).have >= quest.goal)

/** Records one `deed` toward every achievement counting that deed. */
function did(state: Garden, deed: Deed): Garden {
  const quests = { ...state.quests }
  for (const quest of QUESTS.filter((q) => q.deed === deed)) {
    const tally = tallyOf(state, quest.id)
    quests[quest.id] = { ...tally, have: tally.have + 1 }
  }
  return { ...state, quests }
}

function pay(state: Garden, price: Price): Garden {
  if (!affords(state, price)) throw new Error(price.gems ? 'Chưa đủ kim cương' : 'Chưa đủ vàng')
  return { ...state, gold: state.gold - (price.gold ?? 0), gems: state.gems - (price.gems ?? 0) }
}

/** Adds the gift to storage and records it to show off. */
function receive(state: Garden, from: Loot['from'], rewards: Reward[], random: () => number, slice: number | null = null): Garden {
  const loot: Loot = { ...nothing(from), slice }
  for (const reward of rewards) {
    loot.gold += reward.gold ?? 0
    loot.gems += reward.gems ?? 0
    loot.fertilizer += reward.fertilizer ?? 0
    if (reward.seed) loot.seeds.push(reward.seed === 'any' ? rollSeed(random) : pickOf(reward.seed, random))
    if (reward.pot) loot.pots.push(reward.pot === 'any' ? rollPot(random) : pickPot(reward.pot, random))
  }
  const pots = { ...state.pots }
  for (const id of loot.pots) pots[id] = (pots[id] ?? 0) + 1
  return {
    ...state,
    loot,
    pots,
    gold: state.gold + loot.gold,
    gems: state.gems + loot.gems,
    fertilizer: state.fertilizer + loot.fertilizer,
    bag: [...state.bag, ...loot.seeds].slice(0, MAX_BAG)
  }
}

/** Position in the bag of the seed to be sown next; -1 means the bag is empty. */
export const nextSeedAt = ({ bag, picked }: Pick<Garden, 'bag' | 'picked'>) =>
  picked && bag.includes(picked) ? bag.indexOf(picked) : bag.length ? 0 : -1

const planted = (species: string, now: number): Plant => ({ species, planted: now, bonus: 0, watered: 0 })

function ripeness(state: Garden, now: number) {
  if (!state.plant) throw new Error('Chậu đang trống')
  return { plant: state.plant, ripe: isRipe(state.plant, now) }
}

function apply(state: Garden, action: Action, { now, random }: Context): Garden {
  const today = dateKey(new Date(now))
  switch (action.type) {
    case 'start': {
      if (state.started) return state
      const species = pickOf('common', random)
      return {
        ...state, started: true, since: now, plant: planted(species, now),
        loot: { ...nothing('start'), seeds: [species] }
      }
    }
    case 'reset':
      return apply({ ...EMPTY, city: state.city, spot: state.spot }, { type: 'start' }, { now, random })
    case 'water': {
      const { plant, ripe } = ripeness(state, now)
      // The plant may have just ripened at the moment of clicking: ignore, nothing is lost.
      if (ripe) return state
      if (waterIn(plant, now, waterCut(state))) throw new Error('Đất còn ẩm, đợi chút')
      return did({ ...state, plant: { ...plant, watered: now, bonus: plant.bonus + growMs(plant.species) / 10 } }, 'water')
    }
    case 'assist': {
      const { plant, ripe } = ripeness(state, now)
      if (ripe) throw new Error('Cây đã lớn xong rồi')
      return { ...state, plant: { ...plant, bonus: plant.bonus + growMs(plant.species) / 10 } }
    }
    case 'fertilize': {
      const { plant, ripe } = ripeness(state, now)
      if (ripe) return state
      if (!state.fertilizer) throw new Error('Hết phân bón rồi')
      // Fertiliser halves the remaining time.
      return did({ ...state, fertilizer: state.fertilizer - 1, plant: { ...plant, bonus: plant.bonus + Math.ceil(remaining(plant, now) / 2) } }, 'feed')
    }
    case 'harvest': {
      const { plant, ripe } = ripeness(state, now)
      if (!ripe) throw new Error('Cây chưa lớn xong')
      const entry = state.album[plant.species] ?? { grown: 0, traded: 0 }
      const rarity = rarityOf(speciesById.get(plant.species)!.rarity)
      const gained = boost(rarity.xp + perksOf(state.xp).xp * XP_BONUS, potBonus(state, 'xp'), random)
      const before = levelOf(state.xp).level
      const level = levelOf(state.xp + gained).level
      const skills = skillsUpTo(level).slice(before - 1)
      const gift = skills.filter((skill) => skill === 'gems').length * LEVEL_GEMS
      const gold = boost(rarity.gold, potBonus(state, 'gold'), random)
      const double = potBonus(state, 'gems')
      const gems = rarity.gems * (double && random() < double / 100 ? 2 : 1)
      const seeded = random() < HARVEST_SEED_CHANCE + potBonus(state, 'seed') / 100
      const levels = Array.from({ length: level - before }, (_, i) => levelGift(before + 1 + i))
      const rewards: Reward[] = [{ gold, gems: gems + gift }, ...(seeded ? [{ seed: 'any' as const }] : []), ...levels]
      const grown = { ...state, plant: null, xp: state.xp + gained, album: { ...state.album, [plant.species]: { ...entry, grown: entry.grown + 1 } } }
      const next = receive(grown, 'harvest', rewards, random)
      return did({ ...next, loot: { ...next.loot!, xp: gained, level: level > before ? level : null, skills } }, 'harvest')
    }
    case 'sow': {
      if (state.plant) throw new Error('Chậu đang có cây rồi')
      const at = nextSeedAt(state)
      const species = state.bag[at] ?? pickOf('common', random)
      // The choice applies to one sowing only: after sowing go back to bag order.
      return { ...state, bag: state.bag.filter((_, i) => i !== at), picked: null, plant: planted(species, now) }
    }
    case 'pick':
      if (!state.bag.includes(action.species)) throw new Error('Trong túi không có hạt này')
      return { ...state, picked: action.species }
    case 'trade': {
      const species = speciesById.get(action.species)
      const target = species && nextRarity(species.rarity)
      if (!species || !target || isTreasure(target)) throw new Error('Legend và Mythic chỉ có ở vòng quay')
      if (spare(state, species.id) < TRADE_COST) throw new Error(`Cần ${TRADE_COST} cây trùng`)
      const entry = state.album[species.id]!
      const album = { ...state.album, [species.id]: { ...entry, traded: entry.traded + TRADE_COST } }
      return receive({ ...state, album }, 'trade', [{ seed: target }], random)
    }
    case 'checkin': {
      if (cycleOf(state.attendance, today).checked) throw new Error('Hôm nay điểm danh rồi')
      const { attendance, rewards } = stamp(state.attendance, today, { week: true, month: true })
      return receive(did({ ...state, attendance }, 'checkin'), 'checkin', rewards, random)
    }
    case 'makeup': {
      const cycle = cycleOf(state.attendance, today)
      if (!cycle.checked) throw new Error('Điểm danh hôm nay trước đã')
      if (!cycle.missed) throw new Error('Không có ngày nào cần bù')
      // The week board can only make up days missed in this very week.
      const weekBehind = cycle.weekCount <= (cycle.day - 1) % WEEK_DAYS
      const { attendance, rewards } = stamp(state.attendance, today, { week: weekBehind, month: true })
      return receive(did({ ...pay(state, { gold: MAKEUP_COST }), attendance }, 'checkin'), 'checkin', rewards, random)
    }
    case 'spin': {
      const free = !freeSpinIn(state.spun, now)
      const paid = free ? { ...state, spun: now } : pay(state, { gold: SPIN_COST })
      const slice = rollSlice(random, perksOf(state.xp).luck)
      const { gold, gems, fertilizer, seed, pot } = SLICES[slice]!
      return receive(did(paid, 'spin'), 'wheel', [{ gold, gems, fertilizer, seed, pot }], random, slice)
    }
    case 'buyPack': {
      const pack = PACKS.find((p) => p.id === action.id)
      if (!pack) throw new Error('Không có túi này')
      const seed = rollSeed(random, pack.odds)
      return {
        ...pay(state, pack.price), bag: [...state.bag, seed].slice(0, MAX_BAG),
        loot: { ...nothing('pack'), seeds: [seed] }
      }
    }
    case 'buyFertilizer':
      return { ...pay(state, FERTILIZER_PRICE), fertilizer: state.fertilizer + 1 }
    case 'buyDecor': {
      const decor = decorById.get(action.id)
      if (!decor?.price || (decor.kind !== 'pot' && owns(state, decor.id))) throw new Error('Món này đã có rồi')
      if (typeof decor.price === 'string') throw new Error(decor.price === 'spin' ? 'Chậu này chỉ có ở vòng quay' : 'Chậu này là quà sự kiện')
      const paid = pay(state, decor.price)
      // Buying for the first time uses it at once; extra pots are bought for levelling up.
      const next = owns(state, decor.id) ? paid : { ...paid, decor: { ...paid.decor, [decor.kind]: decor.id } }
      return decor.kind === 'pot' ? collect(next, decor.id) : { ...next, owned: [...next.owned, decor.id] }
    }
    case 'claim': {
      const quest = QUESTS.find((q) => q.id === action.quest)
      const tally = quest && tallyOf(state, quest.id)
      if (!quest || !tally || tally.have < quest.goal) throw new Error('Chưa đủ số lần')
      const prize = PRIZES[quest.difficulty]
      const rarity = rollRarity(random, prize.odds)
      const item = random() < 0.5 ? { seed: rarity } : { pot: rarity }
      // Doing extra carries the surplus into the next round.
      const quests = { ...state.quests, [quest.id]: { have: tally.have - quest.goal, done: tally.done + 1 } }
      return receive({ ...state, quests }, 'goal', [{ gold: prize.gold, gems: prize.gems, ...item }], random)
    }
    case 'equip': {
      const decor = decorById.get(action.id)
      if (!decor || !owns(state, decor.id)) throw new Error('Chưa có món này')
      return { ...state, decor: { ...state.decor, [decor.kind]: decor.id } }
    }
    case 'city':
      if (action.city === HERE && !state.spot) throw new Error('Chưa dò được vị trí')
      return { ...state, city: action.city }
    case 'spot':
      return { ...state, spot: action.spot, city: HERE }
  }
}

export function reduce(state: Garden, action: Action, context: Context): Garden {
  // A gift is shown off exactly once, right after the action that produced it.
  return apply({ ...state, loot: null }, action, context)
}
