import { Check, LoaderCircle, Play, Plus, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import { audiusStream } from '../../shared/links'
import type { Found, Track } from '../../shared/types'
import { clock } from '../components/Controls'
import { usePlayer } from '../player'
import { useMusic } from '../store'

/** A result as something the player takes, without saving it. */
const preview = (f: Found): Track => ({ ...f, kind: 'stream', source: audiusStream(f.id), origin: 'Audius', managed: false })

export function Online() {
  const query = useMusic((s) => s.query)
  const found = useMusic((s) => s.found)
  const busy = useMusic((s) => s.busy)
  const tracks = useMusic((s) => s.tracks)
  const { set, search, addFound } = useMusic.getState()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void search()
  }
  return (
    <>
      <h1>Tìm trên mạng</h1>
      <form className="flex gap-2" onSubmit={submit}>
        <input aria-label="Tên bài hoặc ca sĩ" className="field min-w-0 flex-1" placeholder="Tên bài hoặc ca sĩ" value={query} onChange={(e) => set({ query: e.target.value })} />
        <button type="submit" className="btn" disabled={busy || !query.trim()}>
          {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Search size={14} />}Tìm
        </button>
      </form>
      <p className="text-[11px] text-neutral-500">
        Tìm trên Audius: nghe trọn bài, miễn phí, chủ yếu là nhạc của nghệ sĩ độc lập. Không thấy bài cần thì
        {' '}<a className="text-brand underline" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`}>tìm trên YouTube</a>{' '}
        rồi dán link ở nút Thêm link.
      </p>
      {found?.length === 0 && <p className="py-6 text-center text-neutral-500">Không thấy bài nào, thử từ khoá khác hoặc tìm trên YouTube.</p>}
      <ul className="space-y-1">
        {found?.map((f) => {
          const saved = tracks.some((t) => t.source === audiusStream(f.id))
          return (
            <li key={f.id} className="flex items-center gap-2 rounded-2xl bg-petal px-2 py-1.5">
              <button type="button" aria-label={`Nghe thử ${f.title}`} title="Nghe thử" className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-brand"
                onClick={() => usePlayer.getState().play(preview(f), found.map(preview))}><Play size={13} /></button>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{f.title}</span>
                <span className="block truncate text-[11px] text-neutral-500">{f.artist} · {clock(f.duration)}</span>
              </span>
              <button type="button" className="btn btn-soft shrink-0" disabled={saved} onClick={() => void addFound(f)}>
                {saved ? <Check size={14} /> : <Plus size={14} />}{saved ? 'Đã lưu' : 'Lưu'}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
