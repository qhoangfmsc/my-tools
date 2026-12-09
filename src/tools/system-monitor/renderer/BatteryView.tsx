import { batteryLevel, duration } from '../shared/format'
import type { Battery } from '../shared/types'
import { Bar, Block, Card, GRID, Row } from './Parts'

/** Around 80% and above is still good; below 70% consider replacing. */
const healthText = (health: number) => (health >= 80 ? 'Còn tốt' : health >= 70 ? 'Đã chai' : 'Chai nhiều, nên thay')

/** Desktop machines (Mac mini, iMac…): still show every cell, easier to compare with machines that have a battery. */
function NoBattery() {
  return (
    <div className="space-y-3">
      <div className={GRID}>
        <Card title="Mức pin" value="Không có" level={null} note="Máy này không có pin" />
        <Card title="Độ chai pin" value="Không có" level={null} note="Máy này không có pin" />
      </div>
      <Block title="Chi tiết">
        <Row label="Trạng thái" value="Không có pin (dùng điện trực tiếp)" />
        <Row label="Số lần sạc đầy" value="Không có" />
        <Row label="Điện áp" value="Không có" />
      </Block>
    </div>
  )
}

export function BatteryView({ battery }: { battery: Battery | null }) {
  if (!battery) return <NoBattery />
  const level = batteryLevel(battery.percent, battery.charging)
  return (
    <div className="space-y-3">
      <div className={GRID}>
        <Card title="Mức pin" value={`${battery.percent}%`} level={level} note={battery.charging ? 'Đang sạc' : battery.minutesLeft ? `Dùng được thêm ~${duration(battery.minutesLeft * 60)}` : 'Đang dùng pin'}>
          <Bar value={battery.percent} level={level} />
        </Card>
        {battery.health !== null ? (
          <Card title="Độ chai pin" value={`${battery.health}%`} level={battery.health >= 80 ? 0 : battery.health >= 70 ? 2 : 3} note={`${healthText(battery.health)} · dung lượng so với lúc mới`}>
            <Bar value={battery.health} level={battery.health >= 80 ? 0 : battery.health >= 70 ? 2 : 3} />
          </Card>
        ) : (
          <Card title="Độ chai pin" value="Không đọc được" level={null} note="Máy không công bố dung lượng pin" />
        )}
      </div>
      <Block title="Chi tiết">
        <Row label="Trạng thái" value={battery.charging ? 'Đang sạc' : 'Dùng pin'} />
        <Row label="Số lần sạc đầy" value={battery.cycles ?? 'Không đọc được'} />
        <Row label="Điện áp" value={battery.voltage !== null ? `${battery.voltage.toFixed(2)} V` : 'Không đọc được'} />
      </Block>
    </div>
  )
}
