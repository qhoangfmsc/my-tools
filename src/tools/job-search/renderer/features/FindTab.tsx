import { RefreshCw, SlidersHorizontal, Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { fold, formatStamp } from '../../../../core/shared/text'
import { fitOf, leftOut } from '../../shared/match'
import { LOCATIONS, SITES, sourceLabel, SOURCES } from '../../shared/posts'
import { PAGE } from '../components/ui'
import { useJobSearch } from '../store'
import { PostPopup } from './PostDetail'
import { FIT_STYLE, PostGrid } from './PostGrid'
import { SetupForm } from './SetupForm'

type Show = 'all' | 'fit' | 'starred'
const ORDER = { great: 0, partial: 1, '': 2 }

function JobList() {
  const s = useJobSearch()
  const [show, setShow] = useState<Show>('all')
  const [filter, setFilter] = useState('')
  const [source, setSource] = useState('')
  const [everything, setEverything] = useState(false)
  // Matching reads every description, so it runs only when the jobs or the criteria change.
  const cards = useMemo(() => s.posts
    .map((post) => ({ post, ...fitOf(post, s.search), out: leftOut(post, s.search), text: fold(`${post.title} ${post.company} ${post.location} ${post.jd}`) }))
    .sort((a, b) => ORDER[a.fit] - ORDER[b.fit]), [s.posts, s.search])

  // What the user marked or applied to is never hidden by the criteria.
  const listed = cards.filter((c) => everything || !c.out || c.post.starred || c.post.stage !== 'found')
  const groups: Record<Show, typeof cards> = { all: listed, fit: listed.filter((c) => c.fit), starred: listed.filter((c) => c.post.starred) }
  const needle = fold(filter.trim())
  const shown = groups[show].filter((c) => (!source || c.post.source === source)
    && (!needle || c.text.includes(needle)))
  const hidden = cards.length - listed.length
  const { keywords, skills, places, lastRunAt } = s.search
  const wanted = [keywords.join(', ') || skills.join(', '), places.map((id) => LOCATIONS.find((l) => l.id === id)?.label).join(', ') || 'mọi nơi']

  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto">Tìm việc</h1>
        <Action soft icon={SlidersHorizontal} onClick={() => s.set({ setup: true })}>Tiêu chí</Action>
        <Action icon={RefreshCw} busy={s.pending.search} onClick={s.runSearch}>{s.pending.search ? 'Đang tìm…' : 'Cập nhật job'}</Action>
      </div>
      <p className="text-[12px] text-neutral-500">
        Đang tìm: <b>{wanted.filter(Boolean).join(' · ')}</b>
        {lastRunAt && ` · cập nhật ${formatStamp(new Date(lastRunAt))}`}
        {s.found && ` · thêm ${s.found.added} job mới`}
      </p>
      {!!s.found?.failed.length && <p className="text-[12px] text-rose-600">Chưa đọc được {s.found.failed.join(', ')}, hãy bấm “Cập nhật job” để thử lại.</p>}

      <div className="flex flex-wrap items-center gap-1.5">
        {([['all', 'Tất cả'], ['fit', 'Hợp với bạn'], ['starred', 'Đã Star']] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={show === id} className={`chip inline-flex items-center gap-1 text-[12px] ${show === id ? 'chip-on' : ''}`} onClick={() => setShow(id)}>
            {id === 'starred' && <Star size={12} className="fill-amber-400 text-amber-400" />}{label} {groups[id].length}
          </button>
        ))}
        <select aria-label="Lọc theo nguồn" className="field ml-auto text-[12px]" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">Mọi nguồn</option>
          {[...SOURCES, ...SITES].map((x) => <option key={x.id} value={x.id}>{sourceLabel(x.id)} ({listed.filter((c) => c.post.source === x.id).length})</option>)}
        </select>
      </div>
      <input aria-label="Lọc job" className="field w-full" placeholder="Gõ để lọc theo tên job, công ty, công nghệ…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
        <span className={`rounded-full px-2 py-0.5 ${FIT_STYLE.great}`}>Đúng vị trí và kỹ năng</span>
        <span className={`rounded-full px-2 py-0.5 ${FIT_STYLE.partial}`}>Đúng một phần</span>
        {(hidden > 0 || everything) && (
          <button type="button" className="ml-auto cursor-pointer underline" onClick={() => setEverything(!everything)}>
            {everything ? 'Ẩn job ngoài tiêu chí' : `Đang ẩn ${hidden} job ngoài tiêu chí, bấm để xem`}
          </button>
        )}
      </div>
      {shown.length > 0
        ? <PostGrid key={`${show} ${source} ${filter}`} cards={shown} />
        : <p className="py-6 text-center text-neutral-500">{cards.length ? 'Không có job nào khớp bộ lọc này.' : 'Chưa có job nào. Bấm “Cập nhật job”.'}</p>}
    </div>
  )
}

export function FindTab() {
  const s = useJobSearch()
  const refresh = s.refreshPosts
  useEffect(() => void refresh(), [refresh])
  if (!s.ready) return null
  const post = s.posts.find((p) => p.id === s.postId)
  const first = !s.search.keywords.length && !s.search.skills.length
  return (
    <>
      {s.setup || first ? <SetupForm /> : <JobList />}
      {post && <PostPopup key={post.id} post={post} />}
    </>
  )
}
