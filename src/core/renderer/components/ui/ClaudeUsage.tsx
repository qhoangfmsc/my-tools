import { RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { UsageWindow } from '../../../shared/claude-usage'

/** Usage bar of the Claude plan. Change `version` to re-read (e.g. after each AI call). */
export function ClaudeUsage({ load, version = 0 }: { load: () => Promise<UsageWindow[]>; version?: number }) {
  const [windows, setWindows] = useState<UsageWindow[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const refresh = useCallback(() => {
    setState('loading')
    load().then((next) => (setWindows(next), setState('ready')), () => setState('failed'))
  }, [load])
  useEffect(refresh, [refresh, version])
  return (
    <div className="space-y-1.5 text-[11px] text-neutral-500">
      <div className="flex items-center justify-between">
        <b className="text-ink">Gói Claude</b>
        <button type="button" aria-label="Đọc lại mức đã dùng" className="cursor-pointer hover:text-ink" onClick={refresh}>
          <RefreshCw size={12} className={state === 'loading' ? 'animate-spin' : ''} />
        </button>
      </div>
      {state === 'failed' && (
        <p>Chưa đọc được mức đã dùng. <button type="button" className="cursor-pointer font-semibold text-brand underline" onClick={refresh}>Thử lại</button></p>
      )}
      {windows.map((w) => (
        <div key={w.label}>
          <div className="flex justify-between gap-2"><span>{w.label}</span><span>đã dùng {w.percent}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-mist">
            <div className={`h-full rounded-full ${w.percent >= 90 ? 'bg-rose-500' : 'bg-brand'}`} style={{ width: `${Math.min(100, w.percent)}%` }} />
          </div>
          {w.resets && <p className="text-[10px] text-neutral-400">Làm mới {w.resets}</p>}
        </div>
      ))}
    </div>
  )
}
