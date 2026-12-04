import { ChevronRight, Eye, ScanSearch, Upload } from 'lucide-react'
import { CLAUDE_MODELS } from '../../../../core/shared/models'
import { LIMITS, type Language } from '../../shared/types'
import { Action, Delete, PAGE } from '../components/ui'
import { useInterview } from '../store'

export function AnalysisInput() {
  const s = useInterview()
  const busy = s.pending.analyze
  const chosen = s.cvs.filter((c) => c.selected).length
  const link = /^https?:\/\/\S+$/i.test(s.jd.trim())
  return (
    <div className={PAGE}>
      <div className="panel">
        <div className="flex items-center justify-between gap-2">
          <h1>CV</h1>
          <Action soft icon={Upload} busy={s.pending.upload} onClick={s.uploadCv}>Upload</Action>
        </div>
        {s.cvs.map((cv) => (
          <div key={cv.id} className="flex items-center gap-1 rounded-2xl bg-white py-1 pr-1.5 pl-3">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1.5">
              <input type="checkbox" className="size-4 accent-brand" checked={cv.selected} onChange={(e) => s.selectCv(cv.id, e.target.checked)} />
              <span className="truncate">{cv.name}</span>
            </label>
            <button type="button" aria-label={`Xem ${cv.name}`} title="Xem CV" className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-brand" onClick={() => s.previewCv(cv.id)}><Eye size={16} /></button>
            <Delete onConfirm={() => s.deleteCv(cv.id)} />
          </div>
        ))}
        {!s.cvs.length && <p className="text-[12px] text-neutral-500">Chưa có CV. Upload được nhiều file PDF, DOCX, MD cùng lúc.</p>}
      </div>

      <div className="panel">
        <h1>JD</h1>
        <textarea aria-label="JD" rows={link ? 2 : 6} maxLength={LIMITS.text} className="field w-full resize-y" placeholder="Dán nội dung JD, hoặc dán link tin tuyển dụng…"
          value={s.jd} onChange={(e) => s.set({ jd: e.target.value })} />
        <div className="flex flex-wrap items-center gap-2">
          <Action icon={ScanSearch} busy={busy} disabled={!s.jd.trim()} onClick={s.analyze}>{busy ? 'Đang phân tích, 1–2 phút…' : 'Phân tích'}</Action>
          <span className="text-[12px] text-neutral-500">{link ? 'Sẽ đọc JD từ link · ' : ''}{chosen ? `so với ${chosen} CV đã chọn` : 'chưa chọn CV nào'}</span>
        </div>
      </div>

      {s.jobs.length > 0 && (
        <div className="space-y-1.5">
          <h2>Đã phân tích</h2>
          {s.jobs.map((job) => (
            <button key={job.id} type="button" className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-petal p-3 text-left hover:bg-blush" onClick={() => s.set({ jobId: job.id })}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{job.title}</span>
                <span className="text-[11px] text-neutral-500">{new Date(job.createdAt).toLocaleDateString('vi-VN')}</span>
              </span>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>
          ))}
        </div>
      )}

      <details className="text-[12px] text-neutral-500">
        <summary className="cursor-pointer">Tùy chọn AI</summary>
        <div className="mt-2 flex flex-wrap gap-2">
          <select aria-label="Model Claude" className="field" value={s.settings.model} onChange={(e) => s.updateSettings({ model: e.target.value })}>
            {CLAUDE_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label} · {m.hint}</option>)}
          </select>
          <select aria-label="Ngôn ngữ câu hỏi và đáp án" className="field" value={s.settings.language} onChange={(e) => s.updateSettings({ language: e.target.value as Language })}>
            <option value="vi">Câu hỏi: Tiếng Việt</option>
            <option value="en">Câu hỏi: English</option>
          </select>
        </div>
      </details>
    </div>
  )
}
