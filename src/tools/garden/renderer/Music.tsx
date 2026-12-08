/** Nhạc nền: phát lần lượt cả danh sách (hoặc lặp một bài đã chọn) khi đang ở màn vườn; ẩn cửa sổ hay sang mini app khác thì dừng. */
import { useEffect } from 'react'
import { core } from '../../../core/renderer/api'
import { useGarden } from './store'

// Không nhúng thẳng vào mã (`no-inline`): chính sách bảo mật của trang chặn âm thanh dạng data:.
const files = import.meta.glob<string>('./assets/music/*.{mp3,m4a,ogg,wav}', { eager: true, query: '?url&no-inline', import: 'default' })

export const TRACKS = Object.entries(files).map(([path, url]) => ({ name: path.split('/').at(-1)!.replace(/\.\w+$/, ''), url }))

export function Music() {
  const { music, track, volume } = useGarden((s) => s.options)
  useEffect(() => {
    if (!music || !TRACKS.length) return
    const chosen = TRACKS.findIndex((t) => t.name === track)
    let at = Math.max(chosen, 0)
    const audio = new Audio(TRACKS[at]!.url)
    // Chọn một bài, hoặc chỉ có một bài, thì lặp tại chỗ; không thì hết bài này sang bài kế.
    audio.loop = chosen >= 0 || TRACKS.length === 1
    audio.volume = useGarden.getState().options.volume
    const play = () => void audio.play().catch((error) => console.error('Không phát được nhạc nền', error))
    play()
    audio.onended = () => {
      at = (at + 1) % TRACKS.length
      audio.src = TRACKS[at]!.url
      play()
    }
    const offWindow = core.onEvent((event) => {
      if (event.type !== 'window') return
      if (!event.shown) audio.pause()
      else if (audio.paused) play()
    })
    // Kéo thanh âm lượng thì đổi ngay, không phát lại từ đầu.
    const offVolume = useGarden.subscribe((state) => (audio.volume = state.options.volume))
    return () => {
      offWindow()
      offVolume()
      audio.onended = null
      audio.pause()
      audio.removeAttribute('src')
    }
  }, [music, track])
  return null
}
