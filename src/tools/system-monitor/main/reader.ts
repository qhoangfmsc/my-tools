import { uptime } from 'node:os'
import si from 'systeminformation'
import { gpuBusy } from '../../../core/main/usage'
import { batteryHealth, groupProcesses, visibleDisks } from '../shared/format'
import type { Connections, Devices, Disk, Heat, Machine, Processes, Stats } from '../shared/types'
import { speedLimit } from './heat'

/** Each group is only re-read after this many milliseconds: slow-changing things need not ask the machine every second. */
const SLOW_MS = { disks: 20_000, battery: 8_000, heat: 4_000 }

/** Read tentatively, returns null on failure: a machine without it makes the UI hide that cell by itself. */
const safe = async <T>(job: () => Promise<T>): Promise<T | null> => {
  try {
    return await job()
  } catch {
    return null
  }
}

function cached<T>(ttl: number, job: () => Promise<T>) {
  let value: T | undefined
  let at = -Infinity
  return async () => {
    if (performance.now() - at >= ttl) {
      value = await job()
      at = performance.now()
    }
    return value as T
  }
}

export function createReader() {
  let cpuInfo: { name: string; cores: number } | null = null

  const disks = cached<Disk[]>(SLOW_MS.disks, async () => {
    const list = (await safe(() => si.fsSize())) ?? []
    return visibleDisks(list.map((d) => ({ name: d.mount, mount: d.mount, size: d.size, used: d.used })), process.platform)
  })

  const battery = cached<Stats['battery']>(SLOW_MS.battery, async () => {
    const b = await safe(() => si.battery())
    if (!b?.hasBattery) return null
    return { percent: Math.round(b.percent), charging: b.isCharging, cycles: b.cycleCount > 0 ? b.cycleCount : null, minutesLeft: b.timeRemaining > 0 ? b.timeRemaining : null, health: batteryHealth(b.maxCapacity, b.designedCapacity), voltage: b.voltage > 0 ? b.voltage : null }
  })

  const heat = cached<Heat>(SLOW_MS.heat, async () => {
    const temperature = await safe(() => si.cpuTemperature())
    const celsius = temperature?.main && temperature.main > 0 ? Math.round(temperature.main) : null
    return { celsius, speedLimit: await speedLimit() }
  })

  let machine: Machine | null = null

  return {
    async processes(): Promise<Processes> {
      const found = await safe(() => si.processes())
      const list = (found?.list ?? []).map((p) => ({ name: p.name, cpu: p.cpu, memory: p.memRss * 1024 }))
      return { total: found?.all ?? list.length, byCpu: groupProcesses(list, 'cpu', 8), byMemory: groupProcesses(list, 'memory', 8) }
    },

    async connections(): Promise<Connections> {
      const [layout, io, interfaces, wifi, net] = await Promise.all([
        safe(() => si.diskLayout()), safe(() => si.fsStats()), safe(() => si.networkInterfaces()),
        safe(() => si.wifiConnections()), safe(() => si.networkStats())
      ])
      const w = wifi?.[0]
      return {
        disks: (layout ?? []).map((d) => ({ name: d.name, kind: d.type, size: d.size, health: d.smartStatus && d.smartStatus !== 'unknown' ? d.smartStatus : null })),
        io: io && io.rx_sec !== null && io.wx_sec !== null ? { read: io.rx_sec, write: io.wx_sec } : null,
        links: (Array.isArray(interfaces) ? interfaces : []).filter((i) => i.operstate === 'up' && !i.internal && i.ip4)
          .map((i) => ({ name: i.iface, kind: i.type, ip: i.ip4, speed: i.speed && i.speed > 0 ? i.speed : null })),
        wifi: w ? { quality: w.quality, dbm: w.signalLevel, band: Math.round(w.frequency / 100) / 10, standard: w.type, rate: w.txRate } : null,
        totals: { down: net?.reduce((sum, n) => sum + n.rx_bytes, 0) ?? 0, up: net?.reduce((sum, n) => sum + n.tx_bytes, 0) ?? 0 }
      }
    },

    async devices(): Promise<Devices> {
      const [bluetooth, usb, audio] = await Promise.all([safe(() => si.bluetoothDevices()), safe(() => si.usb()), safe(() => si.audio())])
      return {
        bluetooth: (bluetooth ?? []).map((d) => ({ name: d.name || d.device || 'Không tên', kind: d.type, connected: d.connected, battery: d.batteryPercent ?? null })),
        usb: (usb ?? []).map((d) => ({ name: d.name, kind: d.type, maker: d.manufacturer, removable: d.removable })),
        audio: (audio ?? []).map((d) => ({ name: d.name, kind: d.type, isDefault: Boolean(d.default), online: d.status === 'online' }))
      }
    },

    /** Machine info does not change so read it once. */
    async machine(): Promise<Machine> {
      if (machine) return machine
      const [system, os, cpu, graphics, mem] = await Promise.all([
        safe(() => si.system()), safe(() => si.osInfo()), safe(() => si.cpu()), safe(() => si.graphics()), safe(() => si.mem())
      ])
      machine = {
        model: system?.version && system.version !== 'Not Specified' ? system.version : system?.model ?? 'Máy tính',
        os: os ? `${os.distro} ${os.release}` : '',
        chip: cpu ? `${cpu.manufacturer} ${cpu.brand}`.trim() : '',
        cores: cpu?.cores ?? 0,
        gpu: graphics?.controllers[0]?.model ?? null,
        memory: mem?.total ?? 0,
        displays: (graphics?.displays ?? []).map((d) => ({ name: d.model, width: d.resolutionX ?? 0, height: d.resolutionY ?? 0, hz: d.currentRefreshRate ?? null }))
      }
      return machine
    },

    async read(): Promise<Stats> {
      cpuInfo ??= await safe(async () => {
        const c = await si.cpu()
        return { name: `${c.manufacturer} ${c.brand}`.trim(), cores: c.cores }
      }) ?? { name: 'CPU', cores: 0 }
      const [load, mem, net, diskList, batteryInfo, heatInfo, gpu] = await Promise.all([
        safe(() => si.currentLoad()), safe(() => si.mem()), safe(() => si.networkStats()),
        disks(), battery(), heat(), gpuBusy()
      ])
      const measured = net?.some((n) => n.rx_sec !== null && n.tx_sec !== null)
      return {
        cpu: { ...cpuInfo, load: Math.round(load?.currentLoad ?? 0), perCore: load?.cpus.map((c) => Math.round(c.load)) ?? [] },
        memory: { total: mem?.total ?? 0, used: mem?.active ?? 0, swapTotal: mem?.swaptotal ?? 0, swapUsed: mem?.swapused ?? 0 },
        disks: diskList,
        network: net && measured ? { down: net.reduce((sum, n) => sum + (n.rx_sec ?? 0), 0), up: net.reduce((sum, n) => sum + (n.tx_sec ?? 0), 0) } : null,
        battery: batteryInfo,
        heat: heatInfo,
        gpu,
        uptime: uptime()
      }
    }
  }
}
