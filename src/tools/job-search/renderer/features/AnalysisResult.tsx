import { ArrowLeft, Briefcase, FileText, Gavel, GraduationCap, ListChecks, MessageCircle, RefreshCw, Target, Files } from 'lucide-react'
import { GROUPS, type Report } from '../../shared/types'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { useJobSearch } from '../store'

import { Block, Bullets, PAGE, tone } from '../components/ui'
const Score = ({ value }: { value: number }) => <b className={`text-[15px] ${tone(value)}`}>{value}</b>

export function AnalysisResult({ job }: { job: Report }) {
  const s = useJobSearch()
  const a = job.analysis
  const graded = job.cvNames.length > 0
  const busy = s.pending[`job:${job.id}`]
  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="chip inline-flex items-center gap-1" onClick={() => s.set({ reportId: null })}><ArrowLeft size={13} />Quay lại</button>
        <span className="ml-auto" />
        {s.posts.some((p) => p.id === job.postId)
          ? <Action soft icon={Briefcase} onClick={() => (s.set({ view: 'applications' }), s.openPost(job.postId))}>Xem job</Action>
          : <Action soft icon={Briefcase} busy={busy} onClick={() => s.track(job.id)}>Theo dõi ứng tuyển</Action>}
        <Action soft icon={RefreshCw} busy={busy} onClick={() => s.reanalyze(job.id)}>{busy ? 'Đang phân tích…' : 'Phân tích lại'}</Action>
        <Delete onConfirm={() => s.deleteJob(job.id)} />
      </div>
      <h1>{job.title}</h1>

      <Block title="Cần lưu ý & trọng tâm" icon={Target}>
        <ol className="space-y-2">
          {a.focus.map((f, i) => (
            <li key={i} className="flex gap-2.5 rounded-2xl bg-white p-3">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">{i + 1}</span>
              <span className="select-text"><b className="block">{f.title}</b>{f.detail}</span>
            </li>
          ))}
        </ol>
      </Block>

      <Block title="HR đánh giá" icon={Gavel} aside={graded && <Score value={a.hr.score} />}>
        {a.hr.verdict && <p className={`font-semibold ${graded ? tone(a.hr.score) : ''}`}>{a.hr.verdict}</p>}
        <p className="select-text">{a.hr.comment}</p>
        <Bullets title="Sẽ bị soi" items={a.hr.redFlags} tone="text-rose-600" />
      </Block>

      <Block title="Ôn tập" icon={GraduationCap}>
        <p className="text-[12px] text-neutral-500">Bấm một chủ đề: chủ đề mới sẽ được soạn luôn câu hỏi Junior, Middle, Senior.</p>
        {GROUPS.map((g) => {
          const items = a.topics.filter((t) => t.group === g.id)
          return items.length > 0 && (
            <div key={g.id} className="flex flex-wrap items-center gap-1.5">
              <span className="w-full text-[12px] font-semibold">{g.label}</span>
              {items.map((t) => <button key={t.name} type="button" className="chip chip-on text-[12px]" onClick={() => s.openTopic(t.name)}>{t.name}</button>)}
            </div>
          )
        })}
      </Block>

      <Block title="Tóm tắt JD" icon={FileText} closed>
        <Bullets items={a.jdSummary} />
        {job.sourceUrl && <a className="block truncate text-brand underline" href={job.sourceUrl} target="_blank" rel="noreferrer">{job.sourceUrl}</a>}
        <details><summary className="cursor-pointer text-[12px] text-neutral-500">Xem toàn văn JD</summary><p className="mt-2 whitespace-pre-wrap select-text">{job.jdText}</p></details>
      </Block>

      {a.cvs.length > 0 && (
        <Block title={a.cvs.length > 1 ? 'So sánh CV' : 'CV của bạn'} icon={Files} closed>
          {a.cvs.length > 1 && a.bestCv && <p>Nên gửi: <b className="text-brand">{a.bestCv}</b></p>}
          {a.cvs.map((cv, i) => (
            <div key={i} className="space-y-2 rounded-2xl bg-white p-3">
              <p className="flex justify-between gap-2 font-semibold">{cv.name}<Score value={cv.score} /></p>
              <Bullets title="Điểm mạnh" items={cv.strengths} tone="text-brand" />
              <Bullets title="Điểm yếu" items={cv.weaknesses} tone="text-rose-600" />
              <Bullets title="Nên sửa" items={cv.fixes} tone="text-brand" />
            </div>
          ))}
        </Block>
      )}

      <Block title="Từng yêu cầu của JD" icon={ListChecks} closed>
        {a.requirements.map((r, i) => (
          <div key={i} className="space-y-2 rounded-2xl bg-white p-3">
            <p className="flex justify-between gap-2 font-semibold">{r.title}{graded && <Score value={r.score} />}</p>
            <Bullets title="Đã khớp" items={r.matched} tone="text-brand" />
            <Bullets title="Còn thiếu" items={r.gaps} tone="text-rose-600" />
            <Bullets title="Nên làm" items={r.advice} tone="text-leaf" />
          </div>
        ))}
      </Block>

      {a.talk.length > 0 && (
        <Block title="Nói thế nào cho khéo" icon={MessageCircle} closed>
          {a.talk.map((t, i) => (
            <div key={i} className="space-y-1.5 rounded-2xl bg-white p-3">
              <p className="font-semibold">{t.situation}</p>
              <p className="rounded-xl bg-leaf-soft/60 p-2.5 whitespace-pre-wrap select-text">{t.say}</p>
            </div>
          ))}
        </Block>
      )}
    </div>
  )
}
