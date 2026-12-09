import { LEVEL_COLORS } from '../../../core/renderer/components/ui/UsagePanel'
import { bytes, rate, wifiText } from '../shared/format'
import type { Connections } from '../shared/types'
import { Block, Card, GRID, Row } from './Parts'
import { Spark } from './Spark'
import { useSystemMonitor } from './store'

export function ConnectionView({ data }: { data: Connections }) {
  const history = useSystemMonitor((s) => s.history)
  const { wifi, io } = data
  return (
    <div className="space-y-3">
      <div className={GRID}>
        {io ? (
          <Card title="Ổ cứng đọc / ghi" value={`↓ ${rate(io.read)}`} level={0} note={`↑ ${rate(io.write)}`}>
            <Spark values={history.read} color={LEVEL_COLORS[0]} />
          </Card>
        ) : (
          <Card title="Ổ cứng đọc / ghi" value="Đang đo…" level={null} note="Cần hai lần đo mới tính được tốc độ" />
        )}
        {wifi ? (
          <Card title="Wi-Fi" value={wifiText(wifi.quality)} level={wifi.quality >= 70 ? 0 : wifi.quality >= 40 ? 1 : 3} note={`${wifi.quality}% · ${wifi.dbm} dBm · ${wifi.band} GHz`} />
        ) : (
          <Card title="Wi-Fi" value="Không có" level={null} note="Không kết nối Wi-Fi (hoặc máy không có Wi-Fi)" />
        )}
      </div>
      <Block title="Mạng đang dùng">
        {data.links.length === 0 && <p className="text-[12px] text-neutral-500">Chưa kết nối mạng.</p>}
        {data.links.map((link) => (
          <Row key={link.name} label={`${link.name} (${link.kind})`} value={`${link.ip}${link.speed ? ` · ${link.speed} Mbit/s` : ''}`} />
        ))}
        <Row label="Chuẩn Wi-Fi" value={wifi ? `${wifi.standard} · tối đa ${wifi.rate} Mbit/s` : 'Không có'} />
        <Row label="Đã tải xuống từ lúc bật máy" value={bytes(data.totals.down)} />
        <Row label="Đã tải lên từ lúc bật máy" value={bytes(data.totals.up)} />
      </Block>
      <Block title="Ổ cứng">
        {data.disks.length === 0 && <p className="text-[12px] text-neutral-500">Không đọc được thông tin ổ cứng.</p>}
        {data.disks.map((disk) => (
          <Row key={disk.name} label={disk.name} value={`${disk.kind} · ${bytes(disk.size)} · sức khoẻ ${disk.health ?? 'không đọc được'}`} />
        ))}
      </Block>
    </div>
  )
}
