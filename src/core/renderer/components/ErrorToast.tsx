import { Settings, X } from 'lucide-react'
import type { PermissionPane } from '../../shared/permissions'
import { core } from '../api'
import { useCore } from '../store'

/** When an error mentions a macOS permission pane, attach a button that opens that pane directly. */
const PANES: [PermissionPane, string, string][] = [
  ['system-audio', 'Screen & System Audio Recording', 'Mở cài đặt âm thanh hệ thống'],
  ['microphone', 'Privacy & Security → Microphone', 'Mở cài đặt micro']
]

export function ErrorToast({ message, onClose }: { message: string; onClose: () => void }) {
  const report = useCore((s) => s.report)
  const panes = PANES.filter(([, marker]) => message.includes(marker))
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-900 shadow-xl">
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-wrap select-text">{message}</p>
        {panes.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {panes.map(([pane, , label]) => (
              <button key={pane} type="button" className="flex cursor-pointer items-center gap-1.5 rounded-full bg-brand text-white px-3 py-1.5 font-semibold"
                onClick={() => core.permissions.openSettings(pane).catch(report)}>
                <Settings size={13} />{label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" aria-label="Đóng" className="cursor-pointer text-rose-400 hover:text-rose-700" onClick={onClose}><X size={14} /></button>
    </div>
  )
}
