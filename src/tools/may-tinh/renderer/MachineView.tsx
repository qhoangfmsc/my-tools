import { bytes } from '../shared/format'
import type { Machine } from '../shared/types'
import { Block, Row } from './Parts'

export function MachineView({ machine }: { machine: Machine }) {
  return (
    <div className="space-y-3">
      <Block title="Máy">
        <Row label="Tên máy" value={machine.model} />
        <Row label="Hệ điều hành" value={machine.os || 'Không đọc được'} />
        <Row label="Chip / CPU" value={machine.chip ? `${machine.chip}${machine.cores ? ` · ${machine.cores} nhân` : ''}` : 'Không đọc được'} />
        <Row label="Đồ hoạ" value={machine.gpu ?? 'Không đọc được'} />
        <Row label="RAM" value={machine.memory > 0 ? bytes(machine.memory) : 'Không đọc được'} />
      </Block>
      <Block title="Màn hình">
        {machine.displays.length === 0 && <p className="text-[12px] text-neutral-500">Không đọc được thông tin màn hình.</p>}
        {machine.displays.map((d, i) => (
            <Row key={`${d.name}${i}`} label={d.name || `Màn hình ${i + 1}`} value={`${d.width}×${d.height}${d.hz ? ` · ${d.hz} Hz` : ''}`} />
        ))}
      </Block>
    </div>
  )
}
