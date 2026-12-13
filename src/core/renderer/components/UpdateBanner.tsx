import { ChevronDown, Download, LoaderCircle, RotateCw, ShieldAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { UpdateStatus } from '../../shared/types'
import { core } from '../api'
import { isBusy, useCore } from '../store'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-1">
    <h3 className="font-semibold">{title}</h3>
    {children}
  </section>
)

/** Everything the update button is about to do: what is new, where it changed, what to watch for and the steps it runs. */
function Overview({ update }: { update: UpdateStatus }) {
  const { notes, areas, data } = update.changes
  return (
    <div className="scroll mt-1.5 max-h-72 space-y-2.5 overflow-y-auto rounded-xl bg-white p-2.5 text-[11px] text-ink select-text">
      {update.review.length > 0 && (
        <Section title={`⚠️ Cần chú ý (${update.review.length})`}>
          <p className="text-neutral-500">Không phải bạn hay Claude vừa sửa những chỗ này thì đừng cập nhật.</p>
          <ul className="list-disc pl-4 break-all">{update.review.map((item) => <li key={item}>{item}</li>)}</ul>
        </Section>
      )}
      {notes.length > 0 && (
        <Section title="Có gì mới">
          <ul className="list-disc pl-4">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
        </Section>
      )}
      {areas.length > 0 && (
        <Section title="Phần bị thay đổi">
          {areas.map((area) => (
            <details key={area.name}>
              <summary className="cursor-pointer">{area.name} <span className="text-neutral-500">· {area.files.length} file</span></summary>
              <ul className="pl-3 break-all text-neutral-600">
                {area.files.map((file) => <li key={file.path}><span className="inline-block w-7 text-neutral-400">{file.mark}</span>{file.path}</li>)}
              </ul>
            </details>
          ))}
        </Section>
      )}
      <Section title="Khi bấm nút, app sẽ">
        <ol className="list-decimal pl-4">
          <li>Kiểm tra code và đóng gói bản mới (lỗi thì dừng, giữ nguyên bản đang dùng)</li>
          <li>{data ? <b>Nâng cấp cơ sở dữ liệu (bản này có thay đổi dữ liệu)</b> : 'Giữ nguyên cấu trúc dữ liệu'}</li>
          <li>Đóng app, cài bản mới rồi tự mở lại</li>
        </ol>
      </Section>
    </div>
  )
}

/**
 * Only shows when there is something to do: a new version, updating, an update error, or code to read before anything is
 * rebuilt (new libraries, commands run at install, code that reaches outside).
 */
export function UpdateBanner() {
  const update = useCore((s) => s.update)
  const busy = useCore(isBusy)
  const report = useCore((s) => s.report)
  const [open, setOpen] = useState(false)
  /** The warning list the user has had on screen. */
  const [read, setRead] = useState('')
  if (!update || update.state === 'unsupported' || (update.state === 'current' && !update.review.length)) return null
  const updating = update.state === 'updating'
  const failed = update.state === 'failed'
  const unread = update.review.length > 0 && read !== update.reviewId
  const title = updating ? 'Đang cập nhật…' : failed ? 'Cập nhật chưa thành công'
    : update.state === 'current' ? 'File chạy khi cài đã đổi' : 'Có bản cập nhật mới'
  const changed = update.changes.areas.reduce((total, area) => total + area.files.length, 0)
  const toggle = () => {
    if (!open) setRead(update.reviewId)
    setOpen(!open)
  }
  const press = () => {
    // Warnings are shown before anything runs.
    if (unread) {
      setRead(update.reviewId)
      return setOpen(true)
    }
    void core.update.install(update.state === 'current', update.reviewId).catch(report)
  }
  return (
    <div role="status" className={`rounded-[20px] px-3 py-2 text-[12px] ${failed ? 'bg-rose-50 text-rose-900' : 'bg-brand text-white'}`}>
      <div className="flex items-center gap-2">
        {updating ? <LoaderCircle size={15} className="animate-spin" /> : update.review.length ? <ShieldAlert size={15} /> : <Download size={15} />}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          {updating && <p className="text-[11px] opacity-70">Khoảng một phút, app sẽ tự mở lại.</p>}
          {failed && <p className="text-[11px] break-all whitespace-pre-wrap select-text">{update.error}</p>}
          {!updating && (
            <button type="button" aria-expanded={open} onClick={toggle} className="flex cursor-pointer items-center gap-0.5 text-[11px] underline">
              {open ? 'Thu gọn' : `Xem thay đổi (${changed} file${update.review.length ? `, ${update.review.length} cần chú ý` : ''})`}
              <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
            </button>
          )}
        </div>
        {!updating && (
          <button type="button" disabled={busy} title={busy ? 'Dừng việc đang chạy trước khi cập nhật' : undefined}
            className="flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 font-semibold text-ink shadow disabled:cursor-default disabled:opacity-50"
            onClick={press}>
            {failed && <RotateCw size={12} />}{unread ? 'Xem trước khi cập nhật' : update.review.length ? 'Đã xem, cập nhật' : failed ? 'Thử lại' : 'Cập nhật ngay'}
          </button>
        )}
      </div>
      {open && !updating && <Overview update={update} />}
    </div>
  )
}
