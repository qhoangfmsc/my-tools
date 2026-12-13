import { FolderOpen, Link2, Music2, Search } from 'lucide-react'
import { useState } from 'react'
import { fold } from '../../../../core/shared/text'
import { TrackList } from '../components/TrackList'
import { useMusic } from '../store'

const ALL = ''
/** The songs added here, as opposed to those imported into another mini app. */
const MINE = 'mine'

export function Songs() {
  const tracks = useMusic((s) => s.tracks)
  const hidden = useMusic((s) => s.hidden)
  const { importFiles, reload, set } = useMusic.getState()
  const [filter, setFilter] = useState('')
  const [from, setFrom] = useState(ALL)
  const sources = [...new Set(tracks.filter((t) => t.managed).map((t) => t.origin))]
  const chips = [{ id: ALL, label: 'Tất cả' }, { id: MINE, label: 'Thêm ở đây' }, ...sources.map((name) => ({ id: name, label: name }))]
  const wanted = fold(filter.trim())
  const shown = tracks.filter((t) => (from === ALL || (from === MINE ? !t.managed : t.managed && t.origin === from)) && fold(`${t.title} ${t.artist}`).includes(wanted))
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h1>Kho nhạc</h1>
          <p className="text-[11px] text-neutral-500">Nhạc bạn đã nhập ở mọi nơi trong Our World, nghe thật thư thả.</p>
        </div>
        <button type="button" className="btn btn-soft" onClick={() => set({ dialog: { name: 'link' } })}><Link2 size={14} />Thêm link</button>
        <button type="button" className="btn" onClick={() => void importFiles()}><FolderOpen size={14} />Thêm file nhạc</button>
      </div>
      {tracks.length > 0 && (
        <>
          <label className="field flex items-center gap-2 !py-1.5">
            <Search size={14} className="shrink-0 text-neutral-400" />
            <input aria-label="Tìm trong thư viện" className="min-w-0 flex-1 bg-transparent outline-none" placeholder="Tìm bài hát, ca sĩ" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </label>
          {sources.length > 0 && (
            <div role="group" aria-label="Nguồn nhạc" className="flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <button key={c.id} type="button" aria-pressed={from === c.id} className={`chip ${from === c.id ? 'chip-on' : ''}`} onClick={() => setFrom(c.id)}>{c.label}</button>
              ))}
            </div>
          )}
        </>
      )}
      {hidden.map(({ id, name, failed }) => (
        <p key={id} className="text-[11px] text-neutral-500">
          {failed ? <>Chưa đọc được nhạc của {name}. <button type="button" className="cursor-pointer text-brand underline" onClick={() => void reload()}>Thử lại</button></>
            : `Nhạc của ${name} đang ẩn vì app đang khoá. Mở khoá app đó rồi quay lại đây.`}
        </p>
      ))}
      {!tracks.length && (
        <div className="grid place-items-center gap-2 py-10 text-center text-neutral-500">
          <Music2 size={28} className="text-brand/50" />
          <p>Chưa có bài nào. Thêm file nhạc trên máy, dán link, hoặc sang tab Tìm trên mạng.</p>
        </div>
      )}
      {!!tracks.length && !shown.length && <p className="py-6 text-center text-neutral-500">Không có bài nào khớp.</p>}
      <TrackList tracks={shown} />
    </>
  )
}
