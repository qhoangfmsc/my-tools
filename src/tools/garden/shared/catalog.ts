/** Things in the game: rarity tiers, plant kinds, seed bag, decor items and prices. */

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legend' | 'mythic'
export interface Price { gold?: number; gems?: number }
/** Chance (%) of each tier. */
export type Odds = Partial<Record<Rarity, number>>

export interface RarityInfo {
  id: Rarity
  name: string
  color: string
  /** Real time for a plant to grow. */
  minutes: number
  /** Harvest always yields gold, a few diamonds and experience. */
  gold: number
  gems: number
  xp: number
  /** Chance (%) when getting a random seed or pot from a regular event. Legend and Mythic only come from the wheel. */
  odds: number
}

/** Ordered from common to rarest. */
export const RARITIES: readonly RarityInfo[] = [
  { id: 'common', name: 'Common', color: '#ffffff', minutes: 10, gold: 20, gems: 1, xp: 10, odds: 45 },
  { id: 'uncommon', name: 'Uncommon', color: '#22c55e', minutes: 20, gold: 35, gems: 1, xp: 18, odds: 30 },
  { id: 'rare', name: 'Rare', color: '#3b82f6', minutes: 45, gold: 60, gems: 2, xp: 35, odds: 18 },
  { id: 'epic', name: 'Epic', color: '#a855f7', minutes: 90, gold: 100, gems: 3, xp: 60, odds: 7 },
  { id: 'legend', name: 'Legend', color: '#f5b301', minutes: 180, gold: 180, gems: 5, xp: 110, odds: 0 },
  { id: 'mythic', name: 'Mythic', color: '#ef4444', minutes: 360, gold: 300, gems: 8, xp: 200, odds: 0 }
]

export const rarityOf = (id: Rarity) => RARITIES.find((r) => r.id === id)!
export const nextRarity = (id: Rarity): Rarity | undefined => RARITIES[RARITIES.findIndex((r) => r.id === id) + 1]?.id

export const BASIC_ODDS: Odds = Object.fromEntries(RARITIES.filter((r) => r.odds).map((r) => [r.id, r.odds]))

/** Precious tiers: only lucky wheel spins yield them, not bought, not exchanged, not gifted. */
export const isTreasure = (rarity: Rarity) => rarity === 'legend' || rarity === 'mythic'

type Shape = 'flower' | 'bush' | 'cactus' | 'tree'

export interface Species {
  id: string
  name: string
  rarity: Rarity
  shape: Shape
  /** Colour of the flower or fruit, and the colour of the stamen. */
  bloom: string
  core: string
}

export const SPECIES: readonly Species[] = [
  { id: 'cactus', name: 'Xương rồng', rarity: 'common', shape: 'cactus', bloom: '#ff7eb0', core: '#ffd75e' },
  { id: 'sunflower', name: 'Hướng dương', rarity: 'common', shape: 'flower', bloom: '#ffc93c', core: '#8a5a2b' },
  { id: 'tulip', name: 'Tulip', rarity: 'uncommon', shape: 'flower', bloom: '#f4607a', core: '#d63f5c' },
  { id: 'tomato', name: 'Cà chua', rarity: 'uncommon', shape: 'bush', bloom: '#ef5441', core: '#ff9a8a' },
  { id: 'strawberry', name: 'Dâu tây', rarity: 'rare', shape: 'bush', bloom: '#e8365d', core: '#ffe08a' },
  { id: 'apple', name: 'Táo đỏ', rarity: 'rare', shape: 'tree', bloom: '#e5484d', core: '#ff9ea1' },
  { id: 'sakura', name: 'Anh đào', rarity: 'epic', shape: 'tree', bloom: '#ffb3cf', core: '#f0699c' },
  { id: 'apricot', name: 'Mai vàng', rarity: 'epic', shape: 'tree', bloom: '#ffd21f', core: '#f08c00' },
  { id: 'money', name: 'Cây kim tiền', rarity: 'legend', shape: 'tree', bloom: '#ffcc33', core: '#c98a00' },
  { id: 'moonflower', name: 'Quỳnh trăng', rarity: 'legend', shape: 'flower', bloom: '#fff6cf', core: '#ffc93c' },
  { id: 'rainbow', name: 'Hoa cầu vồng', rarity: 'mythic', shape: 'flower', bloom: '#ff5d73', core: '#fff3b0' },
  { id: 'phoenix', name: 'Phượng lửa', rarity: 'mythic', shape: 'tree', bloom: '#ff4d2e', core: '#ffc02e' }
]

export const speciesById = new Map(SPECIES.map((s) => [s.id, s]))

/** Chance of getting exactly one kind: that tier's share is split evenly among the plants of the same tier. */
export const speciesOdds = (species: Species, odds: Odds = BASIC_ODDS) =>
  (odds[species.rarity] ?? 0) / SPECIES.filter((s) => s.rarity === species.rarity).length

export function rollRarity(random: () => number, odds: Odds): Rarity {
  const entries = Object.entries(odds) as [Rarity, number][]
  let left = random() * entries.reduce((sum, [, share]) => sum + share, 0)
  return (entries.find(([, share]) => (left -= share) < 0) ?? entries.at(-1)!)[0]
}

/** Rolls one plant kind: pick the tier by odds, then pick evenly within that tier. */
export function rollSeed(random: () => number, odds: Odds = BASIC_ODDS): string {
  return pickOf(rollRarity(random, odds), random)
}

export function pickOf(rarity: Rarity, random: () => number): string {
  const kinds = SPECIES.filter((s) => s.rarity === rarity)
  return kinds[Math.floor(random() * kinds.length)]!.id
}

export interface Pack { id: string; name: string; hint: string; price: Price; odds: Odds }

export const PACKS: readonly Pack[] = [
  { id: 'basic', name: 'Túi hạt thường', hint: 'Một hạt bất kỳ', price: { gold: 80 }, odds: BASIC_ODDS },
  { id: 'fancy', name: 'Túi hạt xịn', hint: 'Chắc chắn từ Rare trở lên', price: { gems: 30 }, odds: { rare: 65, epic: 35 } }
]

export type DecorKind = 'pot' | 'wall' | 'floor' | 'lamp' | 'pet' | 'corner'

export interface Decor {
  id: string
  kind: DecorKind
  name: string
  /** The pet's species. */
  note?: string
  /** null: available from the start; 'gift': event gift; 'spin': lucky wheel only. */
  price: Price | 'gift' | 'spin' | null
}

export const DECOR: readonly Decor[] = [
  { id: 'pot-clay', kind: 'pot', name: 'Đất nung', price: null },
  { id: 'pot-mint', kind: 'pot', name: 'Bạc hà', price: { gold: 80 } },
  { id: 'pot-sky', kind: 'pot', name: 'Sọc biển', price: { gold: 150 } },
  { id: 'pot-berry', kind: 'pot', name: 'Chấm bi dâu', price: { gold: 180 } },
  { id: 'pot-melon', kind: 'pot', name: 'Dưa hấu', price: { gold: 500 } },
  { id: 'pot-barrel', kind: 'pot', name: 'Thùng gỗ', price: { gold: 600 } },
  { id: 'pot-sun', kind: 'pot', name: 'Nắng mai', price: 'gift' },
  { id: 'pot-night', kind: 'pot', name: 'Đêm sao', price: 'gift' },
  { id: 'pot-rainbow', kind: 'pot', name: 'Cầu vồng', price: 'spin' },
  { id: 'pot-royal', kind: 'pot', name: 'Hoàng gia', price: 'spin' },
  { id: 'pot-phoenix', kind: 'pot', name: 'Phượng hoàng', price: 'spin' },
  { id: 'pot-galaxy', kind: 'pot', name: 'Ngân hà', price: 'spin' },

  { id: 'wall-cream', kind: 'wall', name: 'Kem sữa', price: null },
  { id: 'wall-mint', kind: 'wall', name: 'Sọc bạc hà', price: { gold: 150 } },
  { id: 'wall-pink', kind: 'wall', name: 'Chấm bi hồng', price: { gold: 180 } },
  { id: 'wall-blue', kind: 'wall', name: 'Xanh biển', price: { gold: 220 } },
  { id: 'wall-lavender', kind: 'wall', name: 'Oải hương', price: { gold: 240 } },
  { id: 'wall-gingham', kind: 'wall', name: 'Caro picnic', price: { gold: 260 } },
  { id: 'wall-brick', kind: 'wall', name: 'Gạch mộc', price: { gold: 300 } },
  { id: 'wall-sage', kind: 'wall', name: 'Ốp gỗ rêu', price: { gold: 360 } },
  { id: 'wall-sunset', kind: 'wall', name: 'Hoàng hôn', price: { gems: 20 } },
  { id: 'wall-night', kind: 'wall', name: 'Trời sao', price: { gems: 25 } },

  { id: 'floor-wood', kind: 'floor', name: 'Gỗ ấm', price: null },
  { id: 'floor-tile', kind: 'floor', name: 'Gạch caro', price: { gold: 120 } },
  { id: 'floor-grass', kind: 'floor', name: 'Thảm cỏ', price: { gold: 150 } },
  { id: 'floor-walnut', kind: 'floor', name: 'Gỗ óc chó', price: { gold: 180 } },
  { id: 'floor-carpet', kind: 'floor', name: 'Thảm hồng', price: { gold: 200 } },
  { id: 'floor-stone', kind: 'floor', name: 'Đá cuội', price: { gold: 220 } },
  { id: 'floor-tatami', kind: 'floor', name: 'Chiếu tatami', price: { gold: 260 } },
  { id: 'floor-herring', kind: 'floor', name: 'Gỗ xương cá', price: { gold: 320 } },
  { id: 'floor-candy', kind: 'floor', name: 'Gạch kẹo ngọt', price: { gems: 15 } },
  { id: 'floor-marble', kind: 'floor', name: 'Đá cẩm thạch', price: { gems: 20 } },

  { id: 'lamp-dome', kind: 'lamp', name: 'Chao đèn', price: null },
  { id: 'lamp-paper', kind: 'lamp', name: 'Đèn lồng giấy', price: { gold: 120 } },
  { id: 'lamp-bulbs', kind: 'lamp', name: 'Chùm bóng tròn', price: { gold: 160 } },
  { id: 'lamp-star', kind: 'lamp', name: 'Đèn ngôi sao', price: { gold: 220 } },
  { id: 'lamp-flower', kind: 'lamp', name: 'Đèn bông hoa', price: { gold: 260 } },
  { id: 'lamp-cloud', kind: 'lamp', name: 'Đèn đám mây', price: { gold: 300 } },
  { id: 'lamp-fan', kind: 'lamp', name: 'Quạt trần', price: { gold: 380 } },
  { id: 'lamp-moon', kind: 'lamp', name: 'Trăng khuyết', price: { gems: 20 } },
  { id: 'lamp-crystal', kind: 'lamp', name: 'Đèn chùm', price: { gems: 25 } },
  { id: 'lamp-planet', kind: 'lamp', name: 'Hành tinh', price: { gems: 30 } },

  { id: 'pet-cat', kind: 'pet', name: 'Cam Xệ', note: 'Mèo ta vàng', price: null },
  { id: 'pet-cat-tabby', kind: 'pet', name: 'Mắm Tôm', note: 'Mèo mướp', price: { gold: 150 } },
  { id: 'pet-dog', kind: 'pet', name: 'Đậu Nâu', note: 'Cún cỏ nâu', price: { gold: 200 } },
  { id: 'pet-cat-black', kind: 'pet', name: 'Than Củi', note: 'Mèo mun', price: { gold: 200 } },
  { id: 'pet-cat-calico', kind: 'pet', name: 'Xôi Gấc', note: 'Mèo tam thể', price: { gold: 220 } },
  { id: 'pet-hamster', kind: 'pet', name: 'Hạt Dẻ', note: 'Chuột hamster', price: { gold: 250 } },
  { id: 'pet-cat-tux', kind: 'pet', name: 'Chủ Tịch', note: 'Mèo đen trắng', price: { gold: 260 } },
  { id: 'pet-dog-pug', kind: 'pet', name: 'Mặt Xệ', note: 'Chó pug', price: { gold: 300 } },
  { id: 'pet-bunny', kind: 'pet', name: 'Kẹo Dẻo', note: 'Thỏ trắng', price: { gold: 300 } },
  { id: 'pet-bird', kind: 'pet', name: 'Lắm Mồm', note: 'Vẹt xanh', price: { gold: 320 } },
  { id: 'pet-cat-siamese', kind: 'pet', name: 'Cà Phê Sữa', note: 'Mèo Xiêm', price: { gold: 350 } },
  { id: 'pet-cat-british', kind: 'pet', name: 'Bánh Bao', note: 'Anh lông ngắn', price: { gold: 400 } },
  { id: 'pet-dog-poodle', kind: 'pet', name: 'Xoăn Tít', note: 'Chó poodle', price: { gold: 400 } },
  { id: 'pet-cat-fold', kind: 'pet', name: 'Mochi', note: 'Mèo tai cụp', price: { gold: 450 } },
  { id: 'pet-dog-shiba', kind: 'pet', name: 'Phô Mai', note: 'Chó shiba', price: { gold: 450 } },
  { id: 'pet-cat-persian', kind: 'pet', name: 'Bông Gòn', note: 'Mèo Ba Tư', price: { gems: 25 } },
  { id: 'pet-dog-corgi', kind: 'pet', name: 'Mông Bự', note: 'Chó corgi', price: { gems: 30 } },
  { id: 'pet-dog-husky', kind: 'pet', name: 'Ngáo Ngơ', note: 'Chó husky', price: { gems: 40 } },

  { id: 'corner-shelf', kind: 'corner', name: 'Kệ sách', price: null },
  { id: 'corner-chair', kind: 'corner', name: 'Ghế bành', price: { gold: 200 } },
  { id: 'corner-floorlamp', kind: 'corner', name: 'Đèn đứng', price: { gold: 220 } },
  { id: 'corner-guitar', kind: 'corner', name: 'Đàn guitar', price: { gold: 260 } },
  { id: 'corner-cattree', kind: 'corner', name: 'Trụ mèo leo', price: { gold: 300 } },
  { id: 'corner-tank', kind: 'corner', name: 'Bể cá', price: { gold: 350 } },
  { id: 'corner-tv', kind: 'corner', name: 'Tivi hộp', price: { gold: 400 } },
  { id: 'corner-fridge', kind: 'corner', name: 'Tủ lạnh hồng', price: { gold: 450 } },
  { id: 'corner-fireplace', kind: 'corner', name: 'Lò sưởi', price: { gems: 30 } },
  { id: 'corner-piano', kind: 'corner', name: 'Đàn piano', price: { gems: 40 } }
]

export const decorById = new Map(DECOR.map((d) => [d.id, d]))

export const DEFAULT_DECOR: Record<DecorKind, string> = {
  pot: 'pot-clay', wall: 'wall-cream', floor: 'floor-wood', lamp: 'lamp-dome', pet: 'pet-cat', corner: 'corner-shelf'
}

export const FERTILIZER_PRICE: Price = { gold: 60 }
