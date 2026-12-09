/** The Library for choosing yourself: six big shelves, entering a shelf shows only the list of lessons. */
import { Check } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { LESSONS, type Lesson } from '../../shared/content'
import { lessonEmoji, SHELVES, type Shelf } from '../../shared/content/shelves'
import { statusOf } from '../../shared/progress'
import { numberDrill, shuffle, spellingDrill, wordPractice } from '../../shared/quiz'
import { LEARNABLE, shortMeaning, wordCard, WORDS } from '../../shared/words'
import { Back, PAGE } from '../components/ui'
import { useAptis } from '../store'
import { WordCard } from './WordCard'

const matches = (lesson: Lesson, needle: string) =>
  [lesson.title, ...(lesson.notes ?? []), ...(lesson.rows ?? []).flatMap((r) => [r.label, r.note]), ...(lesson.unit?.phrases.flat() ?? []), ...(lesson.words ?? []).flatMap((w) => [w.en, w.vi]), ...(lesson.families ?? []).flatMap((f) => [f.base, f.vi])].some((t) => t.toLowerCase().includes(needle))
export const findWords = (needle: string) =>
  WORDS.filter((w) => [w.w, ...w.f].some((f) => f.startsWith(needle)) || w.v?.toLowerCase().includes(needle) || w.m?.some((m) => m[0] === needle))
    .sort((a, b) => Number(b.w === needle) - Number(a.w === needle))

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2'

export function Library() {
  const shelf = useAptis((s) => s.shelf)
  if (shelf === 'dictionary') return <Dictionary />
  const found = SHELVES.find((s) => s.id === shelf)
  return found ? <Inside shelf={found} /> : <Shelves />
}

function Shelves() {
  const { progress, browse } = useAptis()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  return (
    <div className={PAGE}>
      <input aria-label="Tìm" className="field w-full" placeholder="Tìm bài học hoặc từ…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {needle ? <Results needle={needle} /> : (
        <div className={GRID}>
          {SHELVES.map((s) => {
            const lessons = s.groups.flatMap((g) => g.lessons)
            const done = lessons.filter((l) => l.id in progress.learned).length
            return (
              <button key={s.id} type="button" onClick={() => browse(s.id)} className="flex cursor-pointer items-center gap-3 rounded-[24px] bg-petal p-4 text-left transition hover:bg-blush">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[26px]">{s.emoji}</span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{s.title}</span>
                  <span className="block text-[12px] text-neutral-500">{s.hint}</span>
                  {done > 0 && <span className="block text-[11px] text-emerald-700">Đã học {done}/{lessons.length}</span>}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Results({ needle }: { needle: string }) {
  const lessons = LESSONS.filter((l) => matches(l, needle)).slice(0, 20)
  const words = findWords(needle).slice(0, 8)
  if (!lessons.length && !words.length) return <p className="py-6 text-center text-neutral-500">Không tìm thấy gì.</p>
  return (
    <>
      <div className={GRID}>{lessons.map((l) => <Item key={l.id} lesson={l} />)}</div>
      {words.length > 0 && <h2>Từ</h2>}
      {words.map((w) => <Word key={w.w} name={w.w} />)}
    </>
  )
}

function Inside({ shelf }: { shelf: Shelf }) {
  const { browse, start } = useAptis()
  return (
    <div className={PAGE}>
      <Back onClick={() => browse(null)}>{shelf.title}</Back>
      {shelf.id === 'words' && <Tile emoji="📖" title="3000 từ thông dụng" onClick={() => browse('dictionary')} />}
      {shelf.groups.map((g) => (
        <section key={g.title} className="space-y-1.5">
          <h2>{g.title}</h2>
          <div className={GRID}>{g.lessons.map((l) => <Item key={l.id} lesson={l} />)}</div>
        </section>
      ))}
      {shelf.id === 'basic' && (
        <section className="space-y-1.5">
          <h2>Luyện tai</h2>
          <div className={GRID}>
            <Tile emoji="🎧" title="Nghe số" onClick={() => start({ kind: 'practice', label: 'Nghe số', questions: numberDrill() })} />
            <Tile emoji="🔡" title="Nghe đánh vần" onClick={() => start({ kind: 'practice', label: 'Nghe đánh vần', questions: spellingDrill() })} />
          </div>
        </section>
      )}
      {shelf.id === 'voa' && <p className="text-[10.5px] text-neutral-400">Nguồn: VOA Learning English, Let’s Learn English – Level 1.</p>}
    </div>
  )
}

function Tile({ emoji, title, done, doing, onClick }: { emoji: ReactNode; title: string; done?: boolean; doing?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 rounded-[18px] bg-petal p-2.5 text-left transition hover:bg-blush">
      <span className={`grid size-9 shrink-0 place-items-center rounded-2xl text-[18px] ${done ? 'bg-emerald-500 text-white' : 'bg-white'}`}>{done ? <Check size={16} /> : emoji}</span>
      <span className="min-w-0 flex-1 font-semibold">{title}</span>
      {doing && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Đang học</span>}
    </button>
  )
}

function Item({ lesson }: { lesson: Lesson }) {
  const { progress, open } = useAptis()
  // In the VOA shelf, the lesson number is easier to find than a repeated identical picture.
  const emoji = lesson.voa ? <span className="text-[12px] font-semibold text-brand">{lesson.voa.n}</span> : lessonEmoji(lesson)
  return <Tile emoji={emoji} title={lesson.voa ? lesson.voa.title : lesson.title} done={lesson.id in progress.learned} doing={statusOf(progress, lesson.id) === 'doing'} onClick={() => open({ name: 'lesson', id: lesson.id })} />
}

export function Word({ name }: { name: string }) {
  const learned = useAptis((s) => wordCard(name) in s.progress.cards)
  const [open, setOpen] = useState(false)
  const word = WORDS.find((w) => w.w === name)!
  if (open) return <div><WordCard word={word} /><button type="button" className="chip mt-1" onClick={() => setOpen(false)}>Thu gọn</button></div>
  return (
    <button type="button" onClick={() => setOpen(true)} className="flex w-full cursor-pointer items-baseline gap-2 rounded-2xl bg-petal px-3 py-2 text-left hover:bg-blush">
      <span className="shrink-0 font-semibold">{word.w}</span>
      <span className="truncate text-[12px] text-neutral-500">{shortMeaning(word) || word.d}</span>
      {learned && <Check size={13} className="ml-auto shrink-0 self-center text-emerald-600" />}
    </button>
  )
}

const SHOWN = 60

function Dictionary() {
  const { progress, start, browse } = useAptis()
  const [query, setQuery] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const [count, setCount] = useState(SHOWN)
  const mine = useMemo(() => LEARNABLE.filter((w) => wordCard(w.w) in progress.cards), [progress.cards])
  const needle = query.trim().toLowerCase()
  const list = needle ? findWords(needle) : onlyMine ? mine : WORDS
  return (
    <div className={PAGE}>
      <Back onClick={() => browse('words')}>3000 từ thông dụng</Back>
      <input aria-label="Tìm từ" className="field w-full" placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {mine.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${onlyMine ? 'chip-on' : ''}`} onClick={() => setOnlyMine(!onlyMine)}>Từ của tôi ({mine.length})</button>
          {mine.length >= 5 && <button type="button" className="chip" onClick={() => start({ kind: 'words', label: 'Kiểm tra từ của tôi', questions: wordPractice(shuffle(mine).slice(0, 10)) })}>Kiểm tra 10 từ</button>}
        </div>
      )}
      {list.slice(0, count).map((w) => <Word key={w.w} name={w.w} />)}
      {list.length > count && <button type="button" className="btn btn-soft w-full" onClick={() => setCount(count + SHOWN * 2)}>Xem thêm</button>}
      {!list.length && <p className="py-6 text-center text-neutral-500">Không tìm thấy từ.</p>}
      <p className="text-[10.5px] leading-relaxed text-neutral-400">Từ: NGSL/NAWL (CC BY-SA 4.0). Nghĩa: Wiktionary tiếng Việt (CC BY-SA). Họ từ: MorphyNet (CC BY-SA 3.0). Phiên âm: ipa-dict (MIT). Ví dụ: Tatoeba (CC BY 2.0 FR).</p>
    </div>
  )
}
