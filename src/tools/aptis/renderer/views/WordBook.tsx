/** Word book: how many words learned out of the 3000-word store, which words are learned and which are not. */
import { useMemo, useState } from 'react'
import { isLearned, LEARNABLE, wordProgress } from '../../shared/words'
import { Bar } from '../components/ui'
import { useAptis } from '../store'
import { findWords, Word } from './Library'

type Filter = 'learned' | 'left' | 'all'
const SHOWN = 60
// Coming back to the tab still lands on the shelf being viewed.
const remembered: { filter?: Filter } = {}

export function WordBook() {
  const cards = useAptis((s) => s.progress.cards)
  const stats = useMemo(() => wordProgress(cards), [cards])
  const [filter, setFilter] = useState<Filter>(() => remembered.filter ?? (stats.learned ? 'learned' : 'left'))
  const [query, setQuery] = useState('')
  const [count, setCount] = useState(SHOWN)
  const needle = query.trim().toLowerCase()
  const pick = (id: Filter) => {
    remembered.filter = id
    setFilter(id)
    setCount(SHOWN)
  }
  const list = useMemo(() => {
    const base = needle ? findWords(needle).filter((w) => !w.s && w.v) : LEARNABLE
    return base.filter((w) => filter === 'all' || isLearned(cards, w) === (filter === 'learned'))
  }, [needle, filter, cards])
  const chip = (id: Filter, label: string) => (
    <button type="button" aria-pressed={filter === id} className={`chip flex-1 !py-1.5 ${filter === id ? 'chip-on' : ''}`} onClick={() => pick(id)}>{label}</button>
  )
  return (
    <>
      <section className="space-y-2 rounded-[20px] bg-petal p-3">
        <p className="text-[15px] font-semibold">Đã học {stats.learned}/{stats.total} từ{stats.left === 0 ? ' 🎉' : ''}</p>
        <Bar value={stats.learned} max={stats.total} label="Từ đã học" />
        <p className="text-[12px] text-neutral-600">
          Thông dụng {stats.common.learned}/{stats.common.total} · học thuật {stats.academic.learned}/{stats.academic.total} · nhớ chắc {stats.strong}
        </p>
        <p className="text-[11.5px] text-neutral-500">
          {stats.left
            ? `Mỗi ngày 10 từ theo độ thông dụng, còn ${stats.left} từ (khoảng ${Math.ceil(stats.left / 10)} ngày). Học hết thì mỗi ngày là 10 từ bất kỳ để ôn.`
            : 'Bạn đã đi hết kho: mỗi ngày là 10 từ bất kỳ (từ cũ, từ học thuật…) để ôn.'}
        </p>
      </section>
      <input aria-label="Tìm từ" className="field w-full" placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…" value={query} onChange={(e) => (setQuery(e.target.value), setCount(SHOWN))} />
      <div className="flex gap-1.5">{chip('learned', `Đã học (${stats.learned})`)}{chip('left', `Chưa học (${stats.left})`)}{chip('all', 'Tất cả')}</div>
      {list.slice(0, count).map((w) => <Word key={w.w} name={w.w} />)}
      {list.length > count && <button type="button" className="btn btn-soft w-full" onClick={() => setCount(count + SHOWN * 2)}>Xem thêm ({list.length - count} từ)</button>}
      {!list.length && <p className="py-6 text-center text-neutral-500">{filter === 'learned' && !needle ? 'Chưa có từ nào. 10 từ đầu tiên đang đợi ở phần Học bài mới.' : 'Không có từ nào.'}</p>}
    </>
  )
}
