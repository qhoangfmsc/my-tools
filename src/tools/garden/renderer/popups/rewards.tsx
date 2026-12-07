/** Hiện một phần quà thành từng món: hình và chữ. Dùng cho điểm danh, thành tựu, quà lên cấp. */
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

/** Gộp quà của nhiều ô: cộng số, món trùng thì ghi số lượng. */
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
