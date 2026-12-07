/** Phân tích kết quả học. Phần "cài đặt" duy nhất là xoá dữ liệu. */
import { RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { addDays, SKILLS, skillStats, streak, weakCards, type Skill } from '../../shared/progress'
import { describe, levelTest, reviewQuiz } from '../../shared/quiz'
import { Bar, PAGE, result, Say } from '../components/ui'
import { useAptis } from '../store'

const WEEKS = 16
/** Một màu, đậm dần theo lượng học. */
const LEVELS = ['bg-mist', 'bg-brand/30', 'bg-brand/55', 'bg-brand/80', 'bg-brand']
const percent = ([n, right]: [number, number]) => (n ? Math.round((right / n) * 100) : 0)
const MIN_ANSWERS = 5

function advice(stats: Record<Skill, [number, number]>) {
  const measured = (Object.entries(stats) as [Skill, [number, number]][]).filter(([, s]) => s[0] >= MIN_ANSWERS).sort((a, b) => percent(a[1]) - percent(b[1]))
  if (!measured.length) return 'Chưa đủ dữ liệu. Làm thêm vài lượt ôn để Globe chỉ ra chỗ yếu.'
  const [skill, value] = measured[0]!
  const missing = (['listening', 'speaking'] as const).find((s) => stats[s][0] < MIN_ANSWERS)
  const weak = percent(value) >= 80 ? 'Các kỹ năng đã đo đều từ 80% trở lên.' : `Yếu nhất lúc này: ${SKILLS[skill]} (${percent(value)}%). Ưu tiên luyện phần này.`
  return missing ? `${weak} Phần ${SKILLS[missing]} còn quá ít câu để đánh giá, nhớ luyện thêm.` : weak
}

export function ProgressView() {
  const { progress, today, act, start } = useAptis()
  const { current, best } = streak(progress.days, today)
  const logs = Object.values(progress.days)
  const cards = Object.entries(progress.cards)
  const words = cards.filter(([id]) => id.startsWith('v|')).length
  const month = skillStats(progress.days, today, 30)
  const recent = skillStats(progress.days, today, 7)
  const before = skillStats(progress.days, addDays(today, -7), 7)
  const sum = (stats: typeof month) => Object.values(stats).reduce<[number, number]>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0])
  const [now, past] = [sum(recent), sum(before)]
  const fortnight = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const peak = Math.max(10, ...fortnight.map((d) => progress.days[d]?.answers ?? 0))
  // Một câu có thể nằm ở nhiều thẻ: chỉ liệt kê một lần.
  const weak = [...new Map(weakCards(progress).flatMap((card) => { const item = describe(card); return item ? [[item.en, { card, ...item }] as const] : [] })).values()].slice(0, 8)

  const weekday = (new Date(`${today}T12:00:00`).getDay() + 6) % 7
  const first = addDays(today, -weekday - (WEEKS - 1) * 7)
  const calendar = Array.from({ length: (WEEKS - 1) * 7 + weekday + 1 }, (_, i) => addDays(first, i))

  const stats: [string, string][] = [
    [`${current}`, 'ngày liên tiếp'], [`${Object.keys(progress.learned).length}`, 'bài đã học'], [`${words}`, 'từ đã học']
  ]

  return (
    <div className={PAGE}>
      <div className="grid grid-cols-3 gap-1.5">
        {stats.map(([value, label]) => <div key={label} className="rounded-2xl bg-petal p-3 text-center"><p className="text-[22px] font-semibold">{value}</p><p className="text-[11px] text-neutral-500">{label}</p></div>)}
      </div>

      <p className="rounded-2xl bg-blush p-3">{advice(month)}{now[0] >= MIN_ANSWERS && past[0] >= MIN_ANSWERS && ` Tuần này đúng ${percent(now)}%, tuần trước ${percent(past)}%.`}</p>
      {(Object.keys(SKILLS) as Skill[]).filter((s) => month[s][0] > 0).map((skill) => (
        <div key={skill} className="grid grid-cols-[120px_1fr_88px] items-center gap-2 text-[12px]">
          <span className="truncate">{SKILLS[skill]}</span><Bar value={percent(month[skill])} max={100} label={`${SKILLS[skill]} đúng phần trăm`} />
          <span className="text-right text-neutral-500 tabular-nums">{percent(month[skill])}% · {month[skill][0]} câu</span>
        </div>
      ))}

      <div className="grid gap-2 sm:grid-cols-2">
        {weak.length > 0 && <button type="button" className="btn" onClick={() => start({ kind: 'practice', label: 'Ôn chỗ hay sai', questions: reviewQuiz({ ...progress, cards: Object.fromEntries(weakCards(progress).map((c) => [c, progress.cards[c]!])) }, today) })}>Luyện chỗ hay sai</button>}
        <button type="button" className="btn btn-soft" onClick={() => start({ kind: 'exam', label: 'Thử sức', questions: levelTest(), limit: 15 * 60 })}>Thử sức: mình đang ở cấp nào?</button>
      </div>

      <h2>Điểm danh {WEEKS} tuần · chuỗi dài nhất {best}</h2>
      <div className="grid w-fit grid-flow-col grid-rows-7 gap-[3px]">
        {calendar.map((day) => {
          const log = progress.days[day]
          const amount = log ? log.answers + log.lessons.length * 10 + (log.words ?? 0) : 0
          const level = !log ? 0 : amount < 10 ? 1 : amount < 30 ? 2 : amount < 60 ? 3 : 4
          const text = log ? `${day}: ${log.lessons.length} bài, ${log.correct}/${log.answers} câu đúng` : `${day}: chưa học`
          return <span key={day} role="img" aria-label={text} title={text} className={`size-3.5 rounded-[4px] ${LEVELS[level]} ${day === today ? 'ring-1 ring-ink' : ''}`} />
        })}
      </div>

      {weak.length > 0 && (
        <Fold title={`Chỗ hay sai (${weak.length})`}>
          {weak.map((w) => <div key={w.card} className="flex items-start gap-1 rounded-2xl bg-petal p-2"><Say text={w.en} /><p className="pt-1 select-text">{w.en}<span className="block text-[11px] text-neutral-500">{w.vi} · sai {progress.cards[w.card]!.wrong} lần</span></p></div>)}
        </Fold>
      )}
      {(progress.history.length > 0 || logs.length > 0) && (
        <Fold title="Lịch sử làm bài">
          <p className="text-[11px] text-neutral-500">Số câu đã làm · 14 ngày</p>
          <div className="flex h-20 items-end gap-[2px]">
            {fortnight.map((day) => {
              const n = progress.days[day]?.answers ?? 0
              return (
                <div key={day} role="img" aria-label={`${day}: ${n} câu`} title={`${day}: ${n} câu`} className="flex h-full flex-1 flex-col justify-end">
                  {n > 0 && <span className="text-center text-[9px] text-neutral-500">{n}</span>}
                  <span className="block rounded-t-[4px] bg-brand" style={{ height: `${n ? Math.max(4, (n / peak) * 76) : 1}%` }} />
                </div>
              )
            })}
          </div>
          {progress.history.slice(0, 10).map((h, i) => <p key={i} className="flex justify-between gap-2 rounded-2xl bg-petal px-3 py-2"><span className="truncate">{h.label.replace('Clove', 'Globe')}</span><span className="shrink-0 text-neutral-500">{result(h)}{h.total > 0 && h.level ? ` · ${h.level}` : ''} · {h.date}</span></p>)}
        </Fold>
      )}

      <Reset onConfirm={() => act({ type: 'reset' })} />
    </div>
  )
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer text-[12px] font-medium text-neutral-500 hover:text-ink">{title}</summary>
      <div className="mt-2 space-y-1.5">{children}</div>
    </details>
  )
}

function Reset({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [armed, setArmed] = useState(false)
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 5000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <div className="space-y-1 pt-3">
      <button type="button" className={`btn ${armed ? '!bg-rose-600' : '!bg-rose-50 !text-rose-700'}`}
        onClick={async () => {
          if (!armed) return setArmed(true)
          setArmed(false)
          await onConfirm()
          setDone(true)
        }}>
        {armed ? <Trash2 size={14} /> : <RotateCcw size={14} />}{armed ? 'Bấm lần nữa để xoá hết, không hoàn tác được' : 'Xoá dữ liệu học'}
      </button>
      <p className="text-[11px] text-neutral-500">{done ? 'Đã xoá. Bắt đầu lại nhé!' : 'Xoá bài đã học, lịch ôn, chuỗi ngày, lịch sử, bài viết nháp và đề AI soạn. Không ảnh hưởng app khác.'}</p>
    </div>
  )
}
