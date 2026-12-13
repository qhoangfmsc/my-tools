import { Star } from 'lucide-react'
import { useState } from 'react'
import type { Fit } from '../../shared/match'
import { sourceLabel, STAGES } from '../../shared/posts'
import type { Post } from '../../shared/types'
import { foundDay, tone } from '../components/ui'
import { useJobSearch } from '../store'

/** Cards drawn at a time: hundreds more at once make the screen slow. */
const STEP = 100

export const FIT_STYLE: Record<Fit, string> = {
  great: 'bg-leaf-soft ring-1 ring-leaf/40 ring-inset',
  partial: 'bg-amber-50 ring-1 ring-amber-300/70 ring-inset',
  '': 'bg-petal'
}

export interface Card { post: Post; fit?: Fit; matched?: string[] }

function PostCard({ card: { post, fit = '', matched = [] } }: { card: Card }) {
  const openPost = useJobSearch((s) => s.openPost)
  const starPost = useJobSearch((s) => s.starPost)
  const report = useJobSearch((s) => s.reports.find((r) => r.postId === post.id))
  const stage = STAGES.find((x) => x.id === post.stage)?.label
  return (
    <li className="relative">
      <button type="button" onClick={() => openPost(post.id)}
        className={`flex h-full w-full cursor-pointer flex-col gap-1 rounded-2xl p-2.5 text-left transition hover:shadow-md ${FIT_STYLE[fit]}`}>
        <span className="line-clamp-2 pr-5 text-[13px] leading-snug font-semibold">{post.title}</span>
        <span className="line-clamp-1 text-[12px] text-neutral-500">{post.company || 'Chưa rõ công ty'}</span>
        <span className={`mt-auto line-clamp-1 text-[12px] font-medium ${post.salary ? 'text-leaf' : 'text-neutral-400'}`}>{post.salary || 'Chưa ghi lương'}</span>
        {matched.length > 0 && <span className="line-clamp-1 text-[11px] text-neutral-600">✓ {matched.join(', ')}</span>}
        <span className="line-clamp-1 text-[10px] text-neutral-500">Lấy {foundDay(post.foundAt)}</span>
        <span className="flex w-full items-center gap-1 text-[10px] text-neutral-500">
          <span className="mr-auto truncate">{sourceLabel(post.source)}{stage && ` · ${stage}`}</span>
          {!post.seen && <b className="rounded-full bg-brand px-1.5 text-white">Mới</b>}
          {report && report.cvNames.length > 0 && <b className={`text-[12px] ${tone(report.analysis.hr.score)}`}>{report.analysis.hr.score}</b>}
        </span>
      </button>
      <button type="button" aria-label={post.starred ? 'Bỏ Star' : 'Star job này'} aria-pressed={post.starred} onClick={() => starPost(post.id, !post.starred)}
        className="absolute top-1.5 right-1.5 cursor-pointer rounded-full p-1">
        <Star size={15} className={post.starred ? 'fill-amber-400 text-amber-400' : 'text-neutral-300 hover:text-amber-400'} />
      </button>
    </li>
  )
}

/** Small cards, as many per row as fit (four in a normal window). */
export function PostGrid({ cards }: { cards: Card[] }) {
  const [limit, setLimit] = useState(STEP)
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">{cards.slice(0, limit).map((card) => <PostCard key={card.post.id} card={card} />)}</ul>
      {cards.length > limit && <button type="button" className="chip" onClick={() => setLimit(limit + STEP)}>Xem thêm {cards.length - limit} job</button>}
    </>
  )
}
