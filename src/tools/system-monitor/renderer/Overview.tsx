import { levelFor } from '../../../core/shared/usage'
import { LEVEL_COLORS } from '../../../core/renderer/components/ui/UsagePanel'
import { batteryLevel, bytes, duration, HEAT_TEXT, heatLevel, percent, rate, THRESHOLDS } from '../shared/format'
import type { Stats } from '../shared/types'
import { Bar, Block, Card, color, GRID } from './Parts'
import { Spark } from './Spark'
import { useSystemMonitor } from './store'

export function Overview({ stats }: { stats: Stats }) {
  const history = useSystemMonitor((s) => s.history)
  const { cpu, memory, disks, network, battery, heat, gpu } = stats
  const memoryPercent = percent(memory.used, memory.total)
  const hot = heatLevel(heat)
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-neutral-500">{cpu.name}{cpu.cores ? ` · ${cpu.cores} nhân` : ''} · bật máy được {duration(stats.uptime)}</p>
      <div className={GRID}>
        <Card title="CPU" value={`${cpu.load}%`} level={levelFor(cpu.load, THRESHOLDS.cpu)} note={cpu.perCore.length ? `Nhân nặng nhất ${Math.max(...cpu.perCore)}%` : undefined}>
          <Spark values={history.cpu} max={100} color={color(levelFor(cpu.load, THRESHOLDS.cpu))} />
        </Card>
        <Card title="RAM" value={`${memoryPercent}%`} level={levelFor(memoryPercent, THRESHOLDS.memory)} note={`${bytes(memory.used)} / ${bytes(memory.total)}${memory.swapUsed > 0 ? ` · swap ${bytes(memory.swapUsed)}` : ''}`}>
          <Spark values={history.memory} max={100} color={color(levelFor(memoryPercent, THRESHOLDS.memory))} />
        </Card>
        {hot === null ? (
          <Card title="Độ nóng" value="Không đọc được" level={null} note="Máy này không cho đọc độ nóng" />
        ) : (
          <Card
            title="Độ nóng"
            value={heat.celsius !== null ? `${heat.celsius}°C` : HEAT_TEXT[hot]}
            level={hot}
            note={heat.celsius !== null ? HEAT_TEXT[hot] : `Không đọc được số °C · ${heat.speedLimit !== null && heat.speedLimit < 100 ? `máy đang tự hạ tốc độ còn ${heat.speedLimit}%` : 'máy chưa phải hạ tốc độ vì nóng'}`}
          />
        )}
        {gpu === null ? (
          <Card title="GPU" value="Không đọc được" level={null} note="Máy này không cho đọc mức dùng GPU" />
        ) : (
          <Card title="GPU" value={`${gpu}%`} level={levelFor(gpu, THRESHOLDS.cpu)} note="Cả máy" />
        )}
        {battery ? (
          <Card title="Pin" value={`${battery.percent}%`} level={batteryLevel(battery.percent, battery.charging)} note={battery.charging ? 'Đang sạc' : 'Dùng pin'}>
            <Bar value={battery.percent} level={batteryLevel(battery.percent, battery.charging)} />
          </Card>
        ) : (
          <Card title="Pin" value="Không có" level={null} note="Máy này không có pin" />
        )}
        {network ? (
          <Card title="Mạng" value={`↓ ${rate(network.down)}`} level={0} note={`↑ ${rate(network.up)}`}>
            <Spark values={history.down} color={LEVEL_COLORS[0]} />
          </Card>
        ) : (
          <Card title="Mạng" value="Đang đo…" level={null} note="Cần hai lần đo mới tính được tốc độ" />
        )}
      </div>
      <Block title="Ổ đĩa">
        {disks.length === 0 && <p className="text-[12px] text-neutral-500">Không đọc được thông tin ổ đĩa.</p>}
        {disks.map((disk) => {
            const used = percent(disk.used, disk.size)
            return (
              <div key={disk.mount} className="space-y-1">
                <div className="flex justify-between gap-3 text-[12px]">
                  <span className="truncate font-medium">{disk.mount === '/System/Volumes/Data' ? 'Máy này' : disk.name}</span>
                  <span className="shrink-0 text-neutral-500 tabular-nums">Còn trống {bytes(disk.size - disk.used)} · đã dùng {used}% của {bytes(disk.size)}</span>
                </div>
                <Bar value={used} level={levelFor(used, THRESHOLDS.disk)} />
              </div>
            )
        })}
      </Block>
    </div>
  )
}
