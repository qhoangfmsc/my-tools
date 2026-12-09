import { readableSize } from '../../../core/shared/storage'
import type { StorageBreakdown } from '../../../core/shared/types'
import { Block } from './Parts'

const GROUP_COLORS = ['#479fd8', '#3fae6a', '#b8c2cc'] as const

const share = (part: number, whole: number) => {
  const percent = whole > 0 ? (part / whole) * 100 : 0
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`
}

interface Group {
  title: string
  bytes: number
  rows: { label: string; bytes: number }[]
  note?: string
}

/** Splits the total into three parts adding up exactly to the figure in Settings: app bundle, mini app data, shared. */
function groups({ app, tools, shared }: StorageBreakdown): Group[] {
  const used = tools.filter((tool) => tool.total > 0)
  const empty = tools.filter((tool) => tool.total === 0).map((tool) => tool.name)
  return [
    {
      title: 'Phần mềm Our Globe',
      bytes: app ?? 0,
      rows: app === null ? [] : [{ label: 'Gói app đã cài', bytes: app }],
      note: app === null ? 'Bản chạy thử chưa cài thành app nên không có phần này.' : undefined
    },
    {
      title: 'Dữ liệu mini app',
      bytes: used.reduce((sum, tool) => sum + tool.total, 0),
      rows: used.map((tool) => ({ label: tool.name, bytes: tool.total })),
      note: empty.length > 0 ? `Chưa có dữ liệu: ${empty.join(', ')}.` : undefined
    },
    {
      title: 'Dùng chung',
      bytes: shared.reduce((sum, item) => sum + item.bytes, 0),
      rows: shared.filter((item) => item.bytes > 0).map((item) => ({ label: item.label, bytes: item.bytes }))
    }
  ]
}

export function MiniAppView({ data }: { data: StorageBreakdown }) {
  const parts = groups(data)
  return (
    <div className="space-y-3">
      <section className="card space-y-2 p-3">
        <div className="flex items-baseline justify-between">
          <p className="text-[11px] font-semibold text-neutral-400 uppercase">Our Globe chiếm</p>
          <p className="text-[22px] leading-none font-bold tabular-nums">{readableSize(data.total)}</p>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-neutral-200" aria-hidden>
          {parts.map((part, i) => <div key={part.title} style={{ width: `${(part.bytes / Math.max(1, data.total)) * 100}%`, background: GROUP_COLORS[i] }} />)}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500">
          {parts.map((part, i) => (
            <span key={part.title} className="flex items-center gap-1"><i className="size-2 rounded-full" style={{ background: GROUP_COLORS[i] }} />{part.title} {share(part.bytes, data.total)}</span>
          ))}
        </div>
      </section>
      {parts.map((part, i) => (
        <Block key={part.title} title={part.title}>
          <div className="-mt-1 flex items-center gap-1.5 text-[12px] font-semibold tabular-nums">
            <i className="size-2 rounded-full" style={{ background: GROUP_COLORS[i] }} />{readableSize(part.bytes)}
          </div>
          {part.rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3 text-[12px]">
              <span className="truncate">{row.label}</span>
              <span className="shrink-0 text-neutral-500 tabular-nums">{readableSize(row.bytes)} · {share(row.bytes, data.total)}</span>
            </div>
          ))}
          {part.note && <p className="text-[11px] text-neutral-400">{part.note}</p>}
        </Block>
      ))}
    </div>
  )
}
