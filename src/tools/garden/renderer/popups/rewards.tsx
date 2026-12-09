/** Shows a gift as individual items: picture and text. Used for check-ins, achievements, level-up gifts. */
import type { ReactNode } from 'react'
import type { Reward } from '../../shared/attendance'
import { rarityOf, type Rarity } from '../../shared/catalog'
import { Coin } from './bits'

export interface Part { icon: ReactNode; text: string }

const tier = (rarity: Rarity | 'any', plain: string) => (rarity === 'any' ? plain : rarityOf(rarity).name)

export function rewardParts({ gold, gems, fertilizer, seed, pot }: Reward): Part[] {
  return [
    ...(gold ? [{ icon: <Coin />, text: `${gold}` }] : []),
    ...(gems ? [{ icon: '💎', text: `${gems}` }] : []),
    ...(fertilizer ? [{ icon: '🧪', text: `×${fertilizer}` }] : []),
    ...(seed ? [{ icon: '🌱', text: tier(seed, 'Hạt') }] : []),
    ...(pot ? [{ icon: '🪴', text: tier(pot, 'Chậu') }] : [])
  ]
}

/** Merges the gifts of several cells: adds numbers, duplicate items are written with a count. */
export function mergedParts(rewards: readonly Reward[]): Part[] {
  const sum = (key: 'gold' | 'gems' | 'fertilizer') => rewards.reduce((total, reward) => total + (reward[key] ?? 0), 0)
  const counted = (key: 'seed' | 'pot') => {
    const kinds = rewards.flatMap((reward) => reward[key] ?? [])
    return [...new Set(kinds)].flatMap((kind) => {
      const count = kinds.filter((k) => k === kind).length
      return rewardParts({ [key]: kind }).map((part) => ({ ...part, text: count > 1 ? `${part.text} ×${count}` : part.text }))
    })
  }
  return [...rewardParts({ gold: sum('gold'), gems: sum('gems'), fertilizer: sum('fertilizer') }), ...counted('seed'), ...counted('pot')]
}
