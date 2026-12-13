/** The buttons of a music player, the same under the library and in the top bar's card. */
import { LoaderCircle, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { usePlayer } from '../player'

/** How much of a slider is filled, for the hand drawn track in music.css. */
const filled = (part: number) => ({ '--done': `${Math.round(part * 100)}%` }) as React.CSSProperties

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const REPEAT_HINT = { off: 'Đang tắt lặp', all: 'Đang lặp cả danh sách', one: 'Đang lặp một bài' }

function Seek() {
  const time = usePlayer((s) => s.time)
  const length = usePlayer((s) => s.length)
  return (
    <div className="flex items-center gap-2 text-[10px] text-[#5d7f9c] tabular-nums">
      <span className="w-8 text-right">{clock(time)}</span>
      <input type="range" aria-label="Tua bài hát" className="min-w-0 flex-1" min={0} max={length || 1} step={1} value={Math.min(time, length || 1)} style={filled(Math.min(time / (length || 1), 1))}
        disabled={!length} onChange={(e) => usePlayer.getState().seek(Number(e.target.value))} />
      <span className="w-8">{clock(length)}</span>
    </div>
  )
}

export function Controls() {
  const playing = usePlayer((s) => s.playing)
  const loading = usePlayer((s) => s.loading)
  const shuffle = usePlayer((s) => s.shuffle)
  const repeat = usePlayer((s) => s.repeat)
  const volume = usePlayer((s) => s.volume)
  const error = usePlayer((s) => s.error)
  const { toggle, next, previous, toggleShuffle, cycleRepeat, setVolume } = usePlayer.getState()
  return (
    <div className="space-y-1">
      <Seek />
      <div className="flex items-center justify-center gap-1">
        <IconButton icon={Shuffle} size={14} className="ib-mini" toggle={shuffle} tip={{ title: 'Trộn bài', hint: shuffle ? 'Đang trộn' : 'Phát theo thứ tự' }} onClick={toggleShuffle} />
        <IconButton icon={SkipBack} size={15} className="ib-mini" tip={{ title: 'Bài trước' }} onClick={previous} />
        <IconButton icon={loading ? LoaderCircle : playing ? Pause : Play} size={17} className={`ib-dark ${loading ? '[&_svg]:animate-spin' : ''}`} tip={{ title: playing ? 'Tạm dừng' : 'Phát' }} onClick={toggle} />
        <IconButton icon={SkipForward} size={15} className="ib-mini" tip={{ title: 'Bài sau' }} onClick={next} />
        <IconButton icon={repeat === 'one' ? Repeat1 : Repeat} size={14} className="ib-mini" toggle={repeat !== 'off'} tip={{ title: 'Lặp lại', hint: REPEAT_HINT[repeat] }} onClick={cycleRepeat} />
      </div>
      <div className="flex items-center justify-center gap-2 text-[#5d7f9c]">
        <Volume2 size={13} />
        <input type="range" aria-label="Âm lượng" className="w-28" min={0} max={1} step={0.05} value={volume} style={filled(volume)} onChange={(e) => setVolume(Number(e.target.value))} />
      </div>
      {error && <p role="alert" className="text-center text-[11px] text-rose-600">{error}</p>}
    </div>
  )
}
