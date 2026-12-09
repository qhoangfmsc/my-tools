/**
 * Small repeatable achievements: reaching the count gives a random item, counts a new round and records one
 * completion. The longer the task the better the gift, but never beyond Epic.
 */
import type { Odds } from './catalog'

export type Deed = 'water' | 'feed' | 'harvest' | 'spin' | 'checkin'
export type Difficulty = 'easy' | 'medium' | 'hard'

/** Gift by difficulty: gold, diamonds are guaranteed, plus a random seed or pot according to `odds`. */
export const PRIZES: Record<Difficulty, { name: string; color: string; gold: number; gems: number; odds: Odds }> = {
  easy: { name: 'Dễ', color: '#22a05a', gold: 30, gems: 0, odds: { common: 70, uncommon: 30 } },
  medium: { name: 'Vừa', color: '#3b82f6', gold: 80, gems: 0, odds: { uncommon: 60, rare: 40 } },
  hard: { name: 'Khó', color: '#a855f7', gold: 150, gems: 5, odds: { rare: 80, epic: 20 } }
}

export interface Quest {
  id: string
  deed: Deed
  goal: number
  difficulty: Difficulty
  icon: string
  task: string
}

export const QUESTS: readonly Quest[] = [
  { id: 'water-5', deed: 'water', goal: 5, difficulty: 'easy', icon: '💧', task: 'Tưới cây 5 lần' },
  { id: 'feed-2', deed: 'feed', goal: 2, difficulty: 'easy', icon: '🧪', task: 'Bón phân 2 lần' },
  { id: 'harvest-3', deed: 'harvest', goal: 3, difficulty: 'medium', icon: '🧺', task: 'Thu hoạch 3 cây' },
  { id: 'spin-5', deed: 'spin', goal: 5, difficulty: 'medium', icon: '🎡', task: 'Quay may mắn 5 lần' },
  { id: 'water-40', deed: 'water', goal: 40, difficulty: 'hard', icon: '🚿', task: 'Tưới cây 40 lần' },
  { id: 'harvest-15', deed: 'harvest', goal: 15, difficulty: 'hard', icon: '🌳', task: 'Thu hoạch 15 cây' },
  { id: 'checkin-7', deed: 'checkin', goal: 7, difficulty: 'hard', icon: '🎁', task: 'Điểm danh 7 lần' }
]

/** Progress of the current round and the number of rounds already rewarded. */
export interface Tally { have: number; done: number }
