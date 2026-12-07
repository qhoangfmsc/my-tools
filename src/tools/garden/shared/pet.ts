/** Thú cưng làm gì tuỳ buổi trong ngày; trời mưa hay tuyết thì ngồi ngắm. */
import type { Period, Sky } from './weather'

/** `sit` chỉ dùng để xem trước trong tiệm. */
export type Mood = 'sleep' | 'eat' | 'play' | 'groom' | 'watch' | 'sit'

const BY_PERIOD: Record<Period, Mood> = { morning: 'play', noon: 'eat', afternoon: 'groom', night: 'sleep' }

export const petMood = (period: Period, sky: Sky): Mood => (sky === 'rain' || sky === 'storm' || sky === 'snow' ? 'watch' : BY_PERIOD[period])

export const MOOD_NAMES: Record<Mood, string> = {
  sleep: 'đang ngủ', eat: 'đang ăn', play: 'đang chơi bóng', groom: 'đang rửa mặt', watch: 'đang ngắm mưa', sit: 'đang ngồi'
}

const PLAYS: Record<string, string> = { 'pet-hamster': 'đang chạy vòng', 'pet-bird': 'đang đu xích đu' }

export const moodName = (pet: string, mood: Mood) => (mood === 'play' && PLAYS[pet]) || MOOD_NAMES[mood]
