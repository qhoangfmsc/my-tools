/** Dấu trong danh sách khung: ba loại, mỗi loại đúng một icon và một màu. */
import { Music, Sparkles, Volume2, type LucideIcon } from 'lucide-react'
import { fileRef, musicName, segments, SOUND_NAMES, soundRefs } from '../shared/sound'
import type { Panel, Sound, SoundFile } from '../shared/types'

type Kind = 'music' | 'sound' | 'effect'

export const KINDS: Record<Kind, { icon: LucideIcon; color: string; name: string }> = {
  music: { icon: Music, color: '#b79ae8', name: 'Nhạc nền' },
  sound: { icon: Volume2, color: '#6cbcf0', name: 'Tiếng động' },
  effect: { icon: Sparkles, color: '#f2b92c', name: 'Hiệu ứng hình' }
}

const EFFECT_NAMES: Record<Exclude<Panel['effect'], 'khong'>, string> = {
  rung: 'Rung màn hình', zoom: 'Phóng dần vào', mua: 'Mưa rơi', tuyet: 'Tuyết rơi', 'toc-do': 'Vạch tốc độ', chop: 'Chớp sáng', toi: 'Trời u ám', mo: 'Mờ ảo'
}

export interface Mark { kind: Kind; title: string; hint: string; count?: number }

/** Khung có nhiều tiếng thì vẫn một dấu loa, kèm số lượng; tên từng tiếng nằm trong chú thích. */
export function marksOf(panels: Panel[], choices: string[], at: number, files: SoundFile[]): Mark[] {
  const panel = panels[at]!
  const marks: Mark[] = []
  const music = choices[at]!
  if (music !== 'tu-dong') {
    const part = segments(choices).find((s) => at >= s.from && at <= s.to)!
    marks.push({
      kind: 'music', title: `Nhạc nền: ${musicName(music, files)}`,
      hint: part.from === part.to ? `Chỉ khung ${at + 1}` : `Từ khung ${part.from + 1} đến ${part.to + 1}`
    })
  }
  const sounds = soundRefs(panel, files).map((ref) => files.find((f) => fileRef(f.id) === ref)?.name ?? SOUND_NAMES[ref as Sound])
  if (sounds.length) marks.push({ kind: 'sound', title: `Tiếng động: ${sounds.join(', ')}`, hint: panel.audio?.sounds ? 'Bạn đã chọn' : 'App tự thêm', count: sounds.length })
  if (panel.effect !== 'khong') marks.push({ kind: 'effect', title: `Hiệu ứng hình: ${EFFECT_NAMES[panel.effect]}`, hint: 'Có sẵn trong bản vẽ' })
  return marks
}
