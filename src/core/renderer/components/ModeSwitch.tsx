import { Rocket, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ModeStatus } from '../../shared/types'
import { core } from '../api'
import { isBusy, useCore } from '../store'
import { Tooltip } from './ui/Tooltip'

/**
 * User (the installed app) or Dev (the source running live: every edit shows within a second or two, no repackaging). Clicking
 * once asks to confirm, because the app closes for a few seconds while the other copy opens.
 */
export function ModeSwitch() {
  const [status, setStatus] = useState<ModeStatus | null>(null)
  const [armed, setArmed] = useState(false)
  const busy = useCore(isBusy)
  const report = useCore((s) => s.report)
  useEffect(() => {
    void core.mode.get().then(setStatus).catch(() => {})
  }, [])
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])
  if (!status?.canSwitch) return null
  const dev = status.mode === 'dev'
  const Icon = dev ? Wrench : Rocket
  const target = dev ? 'user' : 'dev'
  return (
    <Tooltip side="bottom" align="right" tip={dev
      ? { title: 'Đang ở chế độ Dev', hint: 'Sửa code là giao diện tự cập nhật. Bấm để về bản đã cài (User)' }
      : { title: 'Đang ở chế độ User', hint: 'Bản đã cài. Bấm để sang Dev: sửa code là thấy ngay, không phải chờ cài lại' }}>
      <button type="button" aria-label={dev ? 'Chế độ Dev' : 'Chế độ User'} aria-pressed={dev} disabled={busy} data-armed={armed || undefined}
        className={`mode-switch flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold transition-colors disabled:cursor-default disabled:opacity-50 ${armed ? 'bg-brand text-white' : dev ? 'bg-leaf-soft text-leaf' : 'bg-mist text-neutral-600 hover:text-ink'}`}
        onClick={() => {
          if (!armed) return setArmed(true)
          core.mode.switchTo(target).catch((error) => (setArmed(false), report(error)))
        }}>
        <Icon size={13} className="shrink-0" /><span className="mode-label">{armed ? `Sang ${dev ? 'User' : 'Dev'}?` : dev ? 'Dev' : 'User'}</span>
      </button>
    </Tooltip>
  )
}
