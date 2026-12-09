import { Download, LoaderCircle, RotateCw } from 'lucide-react'
import { core } from '../api'
import { isBusy, useCore } from '../store'

/** Only shows when there is something to do: a new version, updating, or an update error. */
export function UpdateBanner() {
  const update = useCore((s) => s.update)
  const busy = useCore(isBusy)
  const report = useCore((s) => s.report)
  if (!update || update.state === 'current' || update.state === 'unsupported') return null
  const updating = update.state === 'updating'
  const failed = update.state === 'failed'
  return (
    <div role="status" className={`flex items-center gap-2 rounded-[20px] px-3 py-2 text-[12px] ${failed ? 'bg-rose-50 text-rose-900' : 'bg-brand text-white'}`}>
      {updating ? <LoaderCircle size={15} className="animate-spin" /> : <Download size={15} />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{updating ? 'Đang cập nhật…' : failed ? 'Cập nhật chưa thành công' : 'Có bản cập nhật mới'}</p>
        {updating && <p className="text-[11px] opacity-70">Khoảng một phút, app sẽ tự mở lại.</p>}
        {failed && <p className="text-[11px] break-all whitespace-pre-wrap select-text">{update.error}</p>}
      </div>
      {!updating && (
        <button type="button" disabled={busy} title={busy ? 'Dừng việc đang chạy trước khi cập nhật' : undefined}
          className="flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 font-semibold text-ink shadow disabled:cursor-default disabled:opacity-50"
          onClick={() => core.update.install().catch(report)}>
          {failed && <RotateCw size={12} />}{failed ? 'Thử lại' : 'Cập nhật ngay'}
        </button>
      )}
    </div>
  )
}
