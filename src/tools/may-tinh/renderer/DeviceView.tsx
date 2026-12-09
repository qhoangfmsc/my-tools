import type { Devices } from '../shared/types'
import { Block, Row } from './Parts'

const Empty = ({ text }: { text: string }) => <p className="text-[12px] text-neutral-500">{text}</p>

export function DeviceView({ devices }: { devices: Devices }) {
  return (
    <div className="space-y-3">
      <Block title="Bluetooth">
        {devices.bluetooth.length === 0 && <Empty text="Không có thiết bị Bluetooth nào được ghép đôi." />}
        {devices.bluetooth.map((d) => (
          <Row key={d.name} label={d.name} value={`${d.kind || 'Thiết bị'} · ${d.connected ? 'đang kết nối' : 'chưa kết nối'}${d.battery !== null ? ` · pin ${d.battery}%` : ''}`} />
        ))}
      </Block>
      <Block title="USB">
        {devices.usb.length === 0 && <Empty text="Không có thiết bị USB nào đang cắm." />}
        {devices.usb.map((d, i) => (
          <Row key={`${d.name}${i}`} label={d.name} value={`${d.kind || 'Thiết bị'}${d.maker ? ` · ${d.maker}` : ''}`} />
        ))}
      </Block>
      <Block title="Âm thanh vào / ra">
        {devices.audio.length === 0 && <Empty text="Không đọc được thiết bị âm thanh." />}
        {devices.audio.map((d, i) => (
          <Row key={`${d.name}${i}`} label={d.name} value={`${d.kind}${d.isDefault ? ' · đang dùng' : ''}${d.online ? '' : ' · ngắt'}`} />
        ))}
      </Block>
    </div>
  )
}
