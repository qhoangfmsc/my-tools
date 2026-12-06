import type { Grade } from '../../shared/api'
import { Bar, Say } from './ui'

export function GradeView({ grade, note }: { grade: Grade; note?: string }) {
  return (
    <div className="space-y-2 rounded-2xl border border-accent-line bg-accent-soft p-3 select-text">
      <p><b>Ước lượng {grade.level}.</b> {grade.summary}</p>
      {grade.scores.map((s) => (
        <div key={s.name} className="grid grid-cols-[130px_1fr_28px] items-center gap-2 text-[12px]">
          <span className="truncate">{s.name}</span><Bar value={s.score} max={5} label={s.name} /><span className="text-right tabular-nums">{s.score}/5</span>
        </div>
      ))}
      {grade.fixes.map((f, i) => <p key={i} className="text-[12px]"><span className="line-through">{f.from}</span> → <b>{f.to}</b><span className="block text-neutral-500">{f.why}</span></p>)}
      {grade.improved && <p className="text-[12px] whitespace-pre-line"><b>Bản nâng cấp:</b> {grade.improved}<Say text={grade.improved} /></p>}
      <p className="text-[11px] text-neutral-500">Điểm do AI ước lượng để luyện tập, không phải điểm Aptis. {note}</p>
    </div>
  )
}
