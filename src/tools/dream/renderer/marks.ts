/** Icon cho từng thứ đang áp dụng ở một khung: nhạc nền, tiếng động, hiệu ứng hình, thời gian dừng riêng. */
import {
  Bell, Bird, Bomb, Cat, CloudDrizzle, CloudFog, CloudLightning, CloudRain, Dog, DoorClosed, DoorOpen, FileMusic, Footprints, Gauge,
  HeartPulse, Moon, Music, PawPrint, Rocket, Snowflake, Sparkle, Timer, Vibrate, VolumeX, Waves, Wind, Zap, ZoomIn, type LucideIcon
} from 'lucide-react'
import { fileRef, musicColor, musicName, segments, SOUND_NAMES, soundRefs } from '../shared/sound'
import type { Panel, Sound, SoundFile } from '../shared/types'

const SOUND_ICONS: Record<Sound, LucideIcon> = {
  mua: CloudRain, gio: Wind, sam: CloudLightning, nuoc: Waves, vut: Rocket, ram: Bomb, tim: HeartPulse, buoc: Footprints,
  'go-cua': DoorClosed, ket: DoorOpen, chuong: Bell, 'lap-lanh': Sparkle, meo: Cat, cho: Dog, chim: Bird, gam: PawPrint
}
const EFFECTS: Record<Exclude<Panel['effect'], 'khong'>, [LucideIcon, string]> = {
  rung: [Vibrate, 'Rung màn hình'], zoom: [ZoomIn, 'Phóng dần vào'], mua: [CloudDrizzle, 'Mưa rơi'], tuyet: [Snowflake, 'Tuyết rơi'],
  'toc-do': [Gauge, 'Vạch tốc độ'], chop: [Zap, 'Chớp sáng'], toi: [Moon, 'Trời u ám'], mo: [CloudFog, 'Mờ ảo']
}

/** Màu nền theo loại, để nhìn lướt cũng phân biệt được. Nhạc nền lấy màu của đoạn nhạc. */
export const KIND_COLORS = { sound: '#479fd8', effect: '#f2b92c', hold: '#ffffff' }

export interface Mark { key: string; icon: LucideIcon; color: string; title: string; hint: string }

/** Mỗi thứ một dấu riêng, không gộp: khung có ba tiếng thì ra ba dấu. */
export function marksOf(panels: Panel[], choices: string[], at: number, files: SoundFile[]): Mark[] {
  const panel = panels[at]!
  const marks: Mark[] = []
  const music = choices[at]!
  if (music !== 'tu-dong') {
    const part = segments(choices).find((s) => at >= s.from && at <= s.to)!
    marks.push({
      key: 'music', icon: music === 'tat' ? VolumeX : Music, color: musicColor(music, files),
      title: `Nhạc nền: ${musicName(music, files)}`,
      hint: part.from === part.to ? `Chỉ khung ${at + 1}` : `Đoạn khung ${part.from + 1} → ${part.to + 1}${at === part.from ? ', bắt đầu từ đây' : ''}`
    })
  }
  for (const ref of soundRefs(panel, files)) {
    const file = files.find((f) => fileRef(f.id) === ref)
    marks.push({
      key: ref, icon: file ? FileMusic : SOUND_ICONS[ref as Sound], color: KIND_COLORS.sound,
      title: `Tiếng động: ${file?.name ?? SOUND_NAMES[ref as Sound]}`, hint: panel.audio?.sounds ? 'Bạn đã chọn' : 'App tự thêm'
    })
  }
  if (panel.effect !== 'khong') {
    const [icon, name] = EFFECTS[panel.effect]
    marks.push({ key: 'effect', icon, color: KIND_COLORS.effect, title: `Hiệu ứng hình: ${name}`, hint: 'Có sẵn trong bản vẽ' })
  }
  if (panel.audio?.hold) marks.push({ key: 'hold', icon: Timer, color: KIND_COLORS.hold, title: `Dừng ${panel.audio.hold} giây`, hint: 'Thời gian bạn tự chỉnh' })
  return marks
}
