/** What the pet does depends on the time of day; when it rains or snows it sits and watches. */
import type { Period, Sky } from './weather'

/** `sit` is only used for the preview in the shop. */
export type Mood = 'sleep' | 'eat' | 'play' | 'groom' | 'watch' | 'sit'

const BY_PERIOD: Record<Period, Mood> = { morning: 'play', noon: 'eat', afternoon: 'groom', night: 'sleep' }

export const petMood = (period: Period, sky: Sky): Mood => (sky === 'rain' || sky === 'storm' || sky === 'snow' ? 'watch' : BY_PERIOD[period])

const MOOD_NAMES: Record<Mood, string> = {
  sleep: 'đang ngủ', eat: 'đang ăn', play: 'đang chơi bóng', groom: 'đang rửa mặt', watch: 'đang ngắm mưa', sit: 'đang ngồi'
}

const PLAYS: Record<string, string> = { 'pet-hamster': 'đang chạy vòng', 'pet-bird': 'đang đu xích đu' }

export const moodName = (pet: string, mood: Mood) => (mood === 'play' && PLAYS[pet]) || MOOD_NAMES[mood]
