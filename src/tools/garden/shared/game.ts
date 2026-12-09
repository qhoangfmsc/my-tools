/** Luật chơi của Vườn cây: thuần tính toán, giờ hiện tại và may rủi luôn được đưa từ ngoài vào. */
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

/** Số cây trùng phải đưa ra để lấy một hạt bậc cao hơn. */
export const TRADE_COST = 2
export const MAX_BAG = 500
/** Cơ hội thu hoạch xong được thêm một hạt. */
export const HARVEST_SEED_CHANCE = 0.35

export interface Plant {
  species: string
  /** Lúc gieo (ms). */
  planted: number
  /** Thời gian được cộng thêm nhờ tưới và bón (ms). */
  bonus: number
  /** Lần tưới gần nhất (ms), 0 là chưa tưới. */
  watered: number
}

/** Những gì vừa nhận được, để giao diện bật lên khoe. */
export interface Loot {
  from: 'start' | 'harvest' | 'checkin' | 'wheel' | 'pack' | 'trade' | 'pot' | 'goal'
  gold: number
  gems: number
  fertilizer: number
  seeds: string[]
  /** Ô vòng quay đã trúng. */
  slice: number | null
  /** Kinh nghiệm vừa được; lên cấp thì kèm cấp mới và các kỹ năng vừa mở. */
  xp: number
  level: number | null
  skills: Skill[]
  /** Chậu vừa về tay. */
  pots: string[]
}

const nothing = (from: Loot['from']): Loot => ({ from, gold: 0, gems: 0, fertilizer: 0, seeds: [], slice: null, xp: 0, level: null, skills: [], pots: [] })

export interface Garden {
  /** Đã được tặng cây đầu tiên chưa. */
  started: boolean
  /** Lúc bắt đầu làm vườn (ms). */
  since: number
  plant: Plant | null
  /** Hạt chờ gieo, theo thứ tự nhận được. */
  bag: string[]
  /** Loại người chơi chọn gieo kế tiếp; null (mặc định, và sau mỗi lần gieo) là hạt đầu túi. */
  picked: string | null
  /** Loại đã trồng xong: số cây đã trồng và số cây đã đem đổi. */
  album: Record<string, { grown: number; traded: number }>
  gold: number
  gems: number
  fertilizer: number
  /** Tổng kinh nghiệm trồng cây; cấp và kỹ năng tính ra từ đây. */
  xp: number
  attendance: Attendance
  /** Lần quay miễn phí gần nhất (ms). */
  spun: number
  /** Đồ trang trí đã mua (chậu tính riêng ở `pots`). */
  owned: string[]
  /** Số chậu đã thu được mỗi loại, không tính cái đất nung có sẵn. */
  pots: Record<string, number>
  /** Đồ đang dùng. */
  decor: Record<DecorKind, string>
  city: string
  /** Vị trí hiện tại, dùng khi `city` là HERE. */
  spot: Spot | null
  /** Tiến độ từng thành tựu; chưa làm gì thì không có mặt. */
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
  /** Gieo hạt đã chọn, không chọn thì hạt đầu túi; túi trống thì nhặt được một hạt Common. */
  | { type: 'sow' }
  /** Chọn hạt gieo kế tiếp. */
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
  /** "Trồng lại vườn cây mới": xoá hết, chỉ giữ nơi xem thời tiết. */
  | { type: 'reset' }
  /** Các thao tác chỉ phần nền gửi. */
  | { type: 'start' }
  | { type: 'spot'; spot: Spot }
  /** Người khác tưới hộ (qua link chia sẻ): cây lớn thêm bằng một lần tưới, không tính vào thời gian chờ hay thành tựu của chủ vườn. */
  | { type: 'assist' }

export interface Context { now: number; random: () => number }

export const growMs = (species: string) => rarityOf(speciesById.get(species)!.rarity).minutes * 60_000
export function remaining(plant: Plant, now: number) {
  const total = growMs(plant.species)
  // Giao diện đếm theo giây nên `now` có thể sớm hơn lúc gieo một chút: không để vượt tổng thời gian.
  return Math.min(total, Math.max(0, total - (now - plant.planted) - plant.bonus))
}
export const progress = (plant: Plant, now: number) => (growMs(plant.species) - remaining(plant, now)) / growMs(plant.species)
export const isRipe = (plant: Plant, now: number) => remaining(plant, now) === 0

/** Mỗi lần tưới cách nhau 1/5 thời gian lớn của cây, kỹ năng tưới nhanh rút ngắn thêm `cut` %. */
export const waterCooldown = (plant: Plant, cut = 0) => (growMs(plant.species) / 5) * (1 - cut / 100)

/** Còn phải chờ bao lâu (ms) để chủ vườn tưới tiếp; 0 là tưới được. */
export function waterIn(plant: Plant, now: number, cut = 0) {
  const cooldown = waterCooldown(plant, cut)
  // Chặn trên: chỉnh lùi đồng hồ máy cũng không phải đợi quá một nhịp tưới.
  return plant.watered ? Math.min(cooldown, Math.max(0, plant.watered + cooldown - now)) : 0
}

/** 0 hạt · 1 mầm · 2 cây con · 3 ra nụ · 4 trưởng thành. */
export function stageOf(plant: Plant, now: number): 0 | 1 | 2 | 3 | 4 {
  const ratio = progress(plant, now)
  if (ratio >= 1) return 4
  if (ratio >= 0.67) return 3
  if (ratio >= 0.34) return 2
  return ratio >= 0.1 ? 1 : 0
}

export const STAGE_NAMES = ['Hạt mầm', 'Nảy mầm', 'Cây con', 'Ra nụ', 'Trưởng thành'] as const

/** Số cây trùng còn đổi được: luôn giữ lại một cây mỗi loại. */
export const spare = (state: Garden, species: string) => {
  const entry = state.album[species]
  return entry ? Math.max(0, entry.grown - entry.traded - 1) : 0
}

export const potCopies = (state: Garden, id: string) => (state.pots[id] ?? 0) + (decorById.get(id)?.price === null && id in POTS ? 1 : 0)

export const owns = (state: Garden, id: string) =>
  id in POTS ? potCopies(state, id) > 0 : decorById.get(id)?.price === null || state.owned.includes(id)

/** Hiệu ứng của chậu đang dùng, tính bằng %; chậu không có hiệu ứng loại đó thì là 0. */
export const potBonus = (state: Garden, stat: PotStat) =>
  POTS[state.decor.pot]?.stat === stat ? potPower(state.decor.pot, potCopies(state, state.decor.pot)) : 0

/** Thời gian chờ tưới được rút bao nhiêu %: kỹ năng cộng với chậu. */
export const waterCut = (state: Garden) => perksOf(state.xp).water + potBonus(state, 'water')

/** Cộng thêm `percent` %. Phần lẻ thành cơ hội được thêm 1, để từng 0,1% đều có tác dụng. */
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

/** Ghi một lần làm `deed` vào mọi thành tựu đang đếm việc đó. */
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

/** Cộng quà vào kho và ghi lại để khoe. */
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

/** Vị trí trong túi của hạt sẽ được gieo kế tiếp; -1 là túi trống. */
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
      // Cây có thể vừa chín đúng lúc bấm: bỏ qua, không mất gì.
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
      // Phân bón rút ngắn một nửa thời gian còn lại.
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
      // Chọn chỉ cho một lần: gieo xong lại theo thứ tự trong túi.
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
      // Bảng tuần chỉ bù được ngày lỡ của chính tuần này.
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
      // Mua lần đầu thì dùng luôn; chậu mua thêm là để lên cấp.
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
      // Làm dư thì phần dư tính sang vòng sau.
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
  // Quà chỉ khoe đúng một lần, ngay sau thao tác tạo ra nó.
  return apply({ ...state, loot: null }, action, context)
}
