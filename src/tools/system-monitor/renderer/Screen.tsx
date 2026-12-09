import { Activity, BatteryMedium, Gauge, HardDrive, LayoutGrid, Monitor, Usb } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppHeader, type HeaderTab } from '../../../core/renderer/components/AppHeader'
import { MiniAppView } from './MiniAppView'
import { DeviceView } from './DeviceView'
import { BatteryView } from './BatteryView'
import { ConnectionView } from './ConnectionView'
import { MachineView } from './MachineView'
import { Overview } from './Overview'
import { ProcessView } from './ProcessView'
import { useSystemMonitor, type Kind } from './store'

type TabId = 'overview' | 'battery' | 'processes' | 'storage' | 'miniapps' | 'devices' | 'machine'

const TABS: (HeaderTab & { id: TabId })[] = [
  { id: 'overview', label: 'Tổng quan', hint: 'CPU, RAM, độ nóng, ổ đĩa', icon: Gauge },
  { id: 'battery', label: 'Pin', hint: 'Mức pin, độ chai, số lần sạc', icon: BatteryMedium },
  { id: 'processes', label: 'Tiến trình', hint: 'App nào đang tốn máy nhất', icon: Activity },
  { id: 'storage', label: 'Ổ cứng & mạng', hint: 'Tốc độ ổ cứng, Wi-Fi, mạng', icon: HardDrive },
  { id: 'miniapps', label: 'Dung lượng mini app', hint: 'Mỗi mini app trong Our Globe chiếm bao nhiêu dữ liệu', icon: LayoutGrid },
  { id: 'devices', label: 'Thiết bị', hint: 'Bluetooth, USB, âm thanh', icon: Usb },
  { id: 'machine', label: 'Thông tin máy', hint: 'Tên máy, chip, màn hình', icon: Monitor }
]

/** Each tab reads its own group of figures at its own rhythm (milliseconds); null = read once. */
const SOURCE: Record<TabId, [Kind, number | null]> = {
  overview: ['stats', 1500], battery: ['stats', 3000], processes: ['processes', 3000], storage: ['connections', 2000], miniapps: ['miniapps', 15_000], devices: ['devices', 5000], machine: ['machine', null]
}

/** Only reads while the window is showing and on the tab being viewed; switching tabs or leaving the screen stops it. */
function usePolling(tab: TabId) {
  const refresh = useSystemMonitor((s) => s.refresh)
  useEffect(() => {
    const [kind, every] = SOURCE[tab]
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const loop = async () => {
      if (!document.hidden) await refresh(kind)
      if (!stopped && every !== null) timer = setTimeout(() => void loop(), every)
    }
    void loop()
    // The second pass comes early to get the speed figure right away (two measurements are needed to compute it).
    const early = every === null ? undefined : setTimeout(() => void refresh(kind), 700)
    return () => {
      stopped = true
      clearTimeout(timer)
      clearTimeout(early)
    }
  }, [tab, refresh])
}

export function Screen() {
  const [chosen, setChosen] = useState<TabId>('overview')
  const { stats, processes, connections, machine, devices, miniapps } = useSystemMonitor()
  const tab = chosen
  usePolling(tab)
  return (
    <>
      <AppHeader tabs={TABS} current={tab} onSelect={(id) => setChosen(id as TabId)} />
      <div className="sheet scroll min-h-0 text-[13px]">
        {tab === 'overview' && (stats ? <Overview stats={stats} /> : <Loading />)}
        {tab === 'battery' && (stats ? <BatteryView battery={stats.battery} /> : <Loading />)}
        {tab === 'processes' && (processes ? <ProcessView processes={processes} /> : <Loading />)}
        {tab === 'storage' && (connections ? <ConnectionView data={connections} /> : <Loading />)}
        {tab === 'miniapps' && (miniapps ? <MiniAppView data={miniapps} /> : <Loading text="Đang tính dung lượng dữ liệu các mini app…" />)}
        {tab === 'devices' && (devices ? <DeviceView devices={devices} /> : <Loading />)}
        {tab === 'machine' && (machine ? <MachineView machine={machine} /> : <Loading />)}
      </div>
    </>
  )
}

const Loading = ({ text = 'Đang đọc số liệu máy…' }: { text?: string }) => <p className="text-neutral-500">{text}</p>
