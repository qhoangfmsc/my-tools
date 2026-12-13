import { ExternalLink, EyeOff, FileDown, Plus, ScanSearch, Send, Star } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { Popup } from '../../../../core/renderer/components/ui/Popup'
import { siteOf, sourceLabel, STAGES, type TrackedStage } from '../../shared/posts'
import { LIMITS, type Post } from '../../shared/types'
import { foundDay, tone } from '../components/ui'
import { useJobSearch } from '../store'

const day = (iso: string) => new Date(iso).toLocaleDateString('vi-VN')

/** What to write down at each stage, so failures and wins leave a lesson behind. */
const PROMPTS: Partial<Record<Post['stage'], string>> = {
  applied: 'Nộp qua đâu, gửi CV nào, người liên hệ…',
  interview: 'Lịch phỏng vấn, câu bị hỏi, chỗ trả lời chưa tốt…',
  offer: 'Điều gì giúp bạn đậu? Mức offer, điểm cần giữ cho lần sau…',
  failed: 'Vì sao trượt? Feedback nhận được, lần sau làm khác thế nào…'
}

function Journal({ post }: { post: Post }) {
  const s = useJobSearch()
  const [content, setContent] = useState('')
  const notes = s.notes.filter((n) => n.postId === post.id)
  const add = async () => {
    if (await s.saveNote(null, content.trim(), post.id)) setContent('')
  }
  return (
    <div className="panel">
      <h2>Nhật ký ứng tuyển</h2>
      {post.appliedAt && <p className="text-[12px] text-neutral-500">Nộp ngày {day(post.appliedAt)}</p>}
      {notes.map((note) => (
        <div key={note.id} className="rounded-2xl bg-white p-3">
          <div className="flex items-center justify-between text-[11px] text-neutral-500">{day(note.createdAt)}<Delete onConfirm={() => s.deleteNote(note.id)} /></div>
          <p className="whitespace-pre-wrap select-text">{note.content}</p>
        </div>
      ))}
      <textarea aria-label="Ghi thêm vào nhật ký" rows={3} maxLength={LIMITS.cvText} className="field w-full resize-y"
        placeholder={PROMPTS[post.stage] ?? 'Ghi chú về job này…'} value={content} onChange={(e) => setContent(e.target.value)} />
      <Action icon={Plus} busy={s.pending[`save:new${post.id}`]} disabled={!content.trim()} onClick={add}>Ghi lại</Action>
    </div>
  )
}

/** Everything about one job, in a popup over the grid. */
export function PostPopup({ post }: { post: Post }) {
  const s = useJobSearch()
  const report = s.reports.find((r) => r.postId === post.id)
  const busy = s.pending[`post:${post.id}`]
  const tracked = post.stage !== 'found'
  return (
    <Popup title="Chi tiết job" width="max-w-[760px]" onClose={() => s.set({ postId: null })}>
    <div className="space-y-3 text-[13px]">
      <div>
        <h1 className="select-text">{post.title}</h1>
        <p className="select-text">{[post.company, post.location].filter(Boolean).join(' · ')}</p>
        <p className="text-[12px] text-neutral-500">
          Nguồn: <b>{sourceLabel(post.source)}</b>{post.salary && ` · ${post.salary}`}{post.postedAt && ` · đăng ${day(post.postedAt)}`} · lấy {foundDay(post.foundAt)}
        </p>
        {post.url && (
          <a className="mt-1 inline-flex max-w-full items-center gap-1 text-brand underline" href={post.url} target="_blank" rel="noreferrer">
            <ExternalLink size={13} className="shrink-0" /><span className="truncate">{post.url}</span>
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {report
          ? <Action icon={ScanSearch} onClick={() => s.set({ view: 'analysis', reportId: report.id })}>
              Xem phân tích{report.cvNames.length > 0 && <b className={`rounded-full bg-white px-1.5 ${tone(report.analysis.hr.score)}`}>{report.analysis.hr.score}</b>}
            </Action>
          : post.jd
            ? <Action icon={ScanSearch} busy={busy} onClick={() => s.analyzePost(post.id)}>{busy ? 'Đang phân tích, 1–2 phút…' : 'So với CV'}</Action>
            : siteOf(post.url) && <Action icon={FileDown} busy={s.pending[`jd:${post.id}`]} onClick={() => s.fetchJd(post.id)}>Lấy JD</Action>}
        {tracked ? (
          <select aria-label="Trạng thái ứng tuyển" className="field" value={post.stage} onChange={(e) => s.setStage(post.id, e.target.value as TrackedStage)}>
            {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
          </select>
        ) : (
          <>
            <Action soft icon={Plus} onClick={() => s.setStage(post.id, 'saved')}>Theo dõi</Action>
            <Action soft icon={Send} onClick={() => s.setStage(post.id, 'applied')}>Đã nộp</Action>
          </>
        )}
        <button type="button" className="chip ml-auto inline-flex items-center gap-1" aria-pressed={post.starred} onClick={() => s.starPost(post.id, !post.starred)}>
          <Star size={13} className={post.starred ? 'fill-amber-400 text-amber-400' : ''} />{post.starred ? 'Đã Star' : 'Star'}
        </button>
        <button type="button" className="chip inline-flex items-center gap-1" onClick={() => s.setStage(post.id, 'hidden')}><EyeOff size={13} />Bỏ qua job này</button>
      </div>
      {!s.cvs.length && !report && <p className="text-[12px] text-neutral-500">Chưa có CV: upload ở tab Phân tích để được chấm điểm.</p>}

      {tracked && <Journal key={post.id} post={post} />}

      <div className="panel">
        <h2>JD</h2>
        <p className="break-words whitespace-pre-wrap select-text">
          {post.jd || (siteOf(post.url) ? 'Danh sách chỉ có thông tin ngắn. Bấm "Lấy JD": app mở tin trong cửa sổ riêng và tự đọc JD.' : 'Trang không trả nội dung JD: mở link ở trên để xem.')}
        </p>
      </div>
    </div>
    </Popup>
  )
}
