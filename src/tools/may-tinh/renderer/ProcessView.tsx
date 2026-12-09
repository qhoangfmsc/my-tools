import { useState } from 'react'
import { bytes } from '../shared/format'
import type { ProcessRow, Processes } from '../shared/types'
import { Block } from './Parts'

function Table({ rows, by }: { rows: ProcessRow[]; by: 'cpu' | 'memory' }) {
  const top = Math.max(1, ...rows.map((r) => r[by]))
  return (
    <div className="space-y-1.5">
      {rows.map((row) => (
        <div key={row.name} className="space-y-0.5">
          <div className="flex justify-between gap-3 text-[12px]">
            <span className="truncate font-medium">{row.name}{row.count > 1 && <span className="font-normal text-neutral-400"> ×{row.count}</span>}</span>
            <span className="shrink-0 text-neutral-500 tabular-nums">{by === 'cpu' ? `${row.cpu}% CPU` : bytes(row.memory)}</span>
          </div>
          <div className="h-1 rounded-full bg-neutral-200"><div className="h-full rounded-full bg-[#479fd8]" style={{ width: `${(row[by] / top) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  )
}

export function ProcessView({ processes }: { processes: Processes }) {
  const [by, setBy] = useState<'cpu' | 'memory'>('cpu')
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {([['cpu', 'Tốn CPU nhất'], ['memory', 'Tốn RAM nhất']] as const).map(([id, label]) => (
          <button key={id} type="button" className={`chip ${by === id ? 'chip-on' : ''}`} onClick={() => setBy(id)}>{label}</button>
        ))}
        <span className="ml-auto text-[12px] text-neutral-500">{processes.total} tiến trình đang chạy</span>
      </div>
      <Block title="Cùng tên được gộp lại; % CPU tính theo một nhân (có thể trên 100%)">
        <Table rows={by === 'cpu' ? processes.byCpu : processes.byMemory} by={by} />
      </Block>
    </div>
  )
}
