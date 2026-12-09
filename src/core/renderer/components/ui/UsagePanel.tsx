import { useEffect, useState } from 'react'
import { LEVEL_NAMES, levelFor, LIMITS, type Level, type Usage } from '../../../shared/usage'
import { core } from '../../api'

export const LEVEL_COLORS = ['#22a05a', '#d9a400', '#ee7a1a', '#dc3b3b'] as const
const PARTS = [['ui', 'Giao diện, hiệu ứng'], ['graphics', 'Dựng hình'], ['background', 'Chạy nền, dữ liệu']] as const

function Meter({ name, text, level }: { name: string; text: string; level: Level | null }) {
  return (
    <div className="rounded-2xl bg-white p-2 text-center">
      <p className="text-[10px] font-semibold text-neutral-400 uppercase">{name}</p>
      <p className="text-[15px] font-bold tabular-nums" style={{ color: level === null ? '#9ca3af' : LEVEL_COLORS[level] }}>{text}</p>
      <p className="flex items-center justify-center gap-1 text-[10px] text-neutral-500">
        {level === null ? 'đang đo…' : <><i className="size-1.5 rounded-full" style={{ background: LEVEL_COLORS[level] }} />{LEVEL_NAMES[level]}</>}
      </p>
    </div>
  )
}

/** The panel "how much machine the app is using". Only measures while visible, once every 2 seconds. */
export function UsagePanel() {
  const [usage, setUsage] = useState<Usage | null>(null)
  useEffect(() => {
    let alive = true
    const read = () => void core.system.usage().then((next) => alive && setUsage(next)).catch(() => {})
    read()
    // The second pass comes early to get CPU numbers right away.
    const first = setTimeout(read, 700)
    const timer = setInterval(read, 2000)
    return () => {
      alive = false
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])
  const { cpu, memory, gpu } = usage ?? { cpu: null, memory: null, gpu: null }
  return (
    <div aria-label="Tài nguyên đang dùng" className="space-y-1.5">
      <div className="grid grid-cols-3 gap-1.5">
        <Meter name="CPU" text={cpu ? `${cpu.total}%` : '–'} level={cpu && levelFor(cpu.total, LIMITS.cpu)} />
        <Meter name="GPU cả máy" text={gpu === null ? '–' : `${gpu}%`} level={gpu === null ? null : levelFor(gpu, LIMITS.gpu)} />
        <Meter name="RAM" text={memory ? `${memory.total} MB` : '–'} level={memory && levelFor(memory.total, LIMITS.memory)} />
      </div>
      <table className="w-full text-[11px] text-neutral-500 tabular-nums">
        <tbody>
          {PARTS.map(([id, label]) => (
            <tr key={id}>
              <td>{label}</td>
              <td className="text-right">{cpu ? `${cpu[id]}% CPU` : '–'}</td>
              <td className="text-right">{memory ? `${memory[id]} MB` : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
