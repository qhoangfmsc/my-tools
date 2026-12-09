/** The first screen: Globe greets and the two jobs of today, review and learn something new; the job to do next is highlighted. */
import { BookOpen, Check, ChevronRight, Circle, Flame, MessageCircle, Plus, RotateCcw, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { greeting } from '../../shared/globe'
import { PATH, TOPICS, topicOf } from '../../shared/content/path'
import { sessionMinutes } from '../../shared/drill'
import { plan, streak } from '../../shared/progress'
import { estimateMinutes, tierOf } from '../../shared/review'
import { NEW_WORDS, wordsExhausted } from '../../shared/words'
import { GlobeFace } from '../components/GlobeFace'
import { PAGE } from '../components/ui'
import { speak } from '../speech'
import { useAptis } from '../store'

interface Row { key: string; done: boolean; emoji: string; title: string; note: string }
interface Task { title: string; detail: string; icon: LucideIcon; done: boolean; run: (() => void) | null; rows?: Row[] }

export function Home() {
  const { progress, today, open, act, composeReview } = useAptis()
  const { current, checkedIn } = streak(progress.days, today)
  const { chapters, ticked, upcoming, started, finished, bonus, withWords, wordsDone, lessonDone, reviewed, reviewable } = plan(progress, today)
  const [seed] = useState(() => new Date().getDate() + new Date().getHours())

  const tier = tierOf(progress)
  const revising = wordsExhausted(progress.cards)
  const whole = TOPICS.filter((t) => t.chapters.every((c) => c.id in progress.learned)).length
  const study = async () => {
    await act({ type: 'session' })
    open({ name: 'daily' })
  }
  const name = bonus ? 'Học thêm bài mới' : 'Học bài mới'
  const total = chapters.length + (withWords ? 1 : 0)
  const done = ticked + (withWords && wordsDone ? 1 : 0)
  const lessonTitle = !chapters.length ? name
    : finished ? `${name} · đã xong`
      : started && done ? `${name} · học tiếp (${done}/${total})`
        : `${name} · ~${sessionMinutes(chapters, withWords)} phút`
  const rows: Row[] = [
    ...chapters.map((c) => ({ key: c.id, done: c.id in progress.learned, emoji: topicOf(c.id)?.emoji ?? '', title: c.title, note: topicOf(c.id)?.title ?? '' })),
    ...(withWords && chapters.length ? [{ key: 'words', done: wordsDone, emoji: '📖', title: revising ? `${NEW_WORDS} từ bất kỳ` : `${NEW_WORDS} từ mới`, note: revising ? 'Ôn từ cũ, từ học thuật…' : 'Theo độ thông dụng' }] : [])
  ]

  const tasks: Task[] = [
    {
      title: reviewable ? `Ôn tập · ~${estimateMinutes(tier.size)} phút` : 'Ôn tập', icon: RotateCcw, done: reviewed, run: reviewable ? () => open({ name: 'review' }) : null,
      detail: !reviewable ? 'Mở ra sau bài đầu tiên của bạn' : reviewed ? 'Đã ôn hôm nay · bấm để ôn thêm' : `Bài cũ và từ đã học, cùng cô Globe · độ khó ${tier.level}/5 “${tier.name}”`
    },
    {
      title: lessonTitle, icon: BookOpen, done: finished, rows,
      // When done, open the session summary; studying more is a separate button below.
      run: !chapters.length ? null : finished ? () => open({ name: 'daily' }) : study,
      detail: !chapters.length ? 'Bạn đã học hết lộ trình 🎉' : `Học từng bước ${chapters.length} chương nhỏ${withWords ? ` và ${NEW_WORDS} từ ${revising ? 'bất kỳ' : 'mới'}` : ''}, bài tập ở cuối buổi`
    }
  ]
  const upNext = tasks.find((t) => !t.done && t.run)
  const allDone = reviewed && lessonDone
  const line = greeting({ streak: current, studied: checkedIn, allDone, hour: new Date().getHours(), seed })

  // Prepare the review set in advance so clicking in does not wait; on error the review screen will say so.
  useEffect(() => {
    if (reviewable && !reviewed) composeReview().catch(() => {})
  }, [reviewable, reviewed])

  return (
    <div className={PAGE}>
      <div className="flex items-end gap-3 rounded-[24px] bg-gradient-to-b from-blush to-petal p-3 pb-0">
        <GlobeFace mood={allDone ? 'love' : checkedIn ? 'happy' : 'normal'} className="w-[150px]" />
        <div className="min-w-0 flex-1 space-y-2 pb-3">
          <button type="button" title="Nghe" className="block cursor-pointer rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-left text-[13px] leading-relaxed" onClick={() => line.startsWith('Good') && speak(line.split('!')[0]!)}>{line}</button>
          <p className="flex items-center gap-1.5 text-[12px] text-neutral-600">
            <Flame size={15} className={checkedIn ? 'text-orange-500' : 'text-neutral-400'} />
            <b>{current}</b> ngày liên tiếp · {PATH.filter((l) => l.id in progress.learned).length} chương · {whole}/{TOPICS.length} bài
          </p>
        </div>
      </div>

      <ol className="space-y-2">
        {tasks.map((task, i) => {
          const marked = task === upNext
          return (
            <li key={i} className="space-y-1.5">
              <button type="button" disabled={!task.run} onClick={() => task.run?.()} aria-current={marked ? 'step' : undefined}
                className={`w-full cursor-pointer space-y-2.5 rounded-[22px] p-3.5 text-left transition disabled:cursor-default disabled:opacity-60 ${marked ? 'bg-blush ring-2 ring-brand/40 ring-inset hover:ring-brand/70' : 'bg-petal enabled:hover:bg-blush'}`}>
                <span className="flex items-center gap-3">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${task.done ? 'bg-emerald-500 text-white' : 'bg-white text-brand'}`}>{task.done ? <Check size={18} /> : <task.icon size={18} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold">{task.title}</span>
                    <span className={`block truncate text-[12px] ${marked ? 'text-ink/70' : 'text-neutral-500'}`}>{task.detail}</span>
                  </span>
                  {marked && <ChevronRight size={18} className="shrink-0 text-brand" />}
                </span>
                {task.rows?.map((row) => (
                  <span key={row.key} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-1.5 text-ink">
                    {row.done ? <span className="grid size-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Check size={11} /></span> : <Circle size={16} className="shrink-0 text-neutral-300" />}
                    <span className="shrink-0">{row.emoji}</span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{row.title}</span>
                    <span className="shrink-0 truncate text-[11px] text-neutral-500">{row.note}</span>
                  </span>
                ))}
              </button>
              {/* Extra study is optional, shown only when the current session is done. */}
              {task.rows && finished && upcoming.length > 0 && (
                <button type="button" className="btn btn-soft w-full !py-2.5" onClick={study}>
                  <Plus size={15} className="shrink-0" /><span className="truncate">Bài mới hôm nay: {upcoming.map((c) => `${topicOf(c.id)?.emoji} ${c.title}`).join(' · ')}</span>
                </button>
              )}
            </li>
          )
        })}
      </ol>

      <button type="button" className="btn btn-soft w-full !py-2.5" onClick={() => open({ name: 'talk', topic: null })}><MessageCircle size={15} />Nói chuyện tiếng Anh với Globe</button>
    </div>
  )
}
