/**
 * Cầu nối với widget macOS qua thư mục dùng chung (App Group): ghi snapshot.json, đọc lệnh chăm cây
 * mà widget để lại trong commands/. Chỉ chạy ở bản cài có kèm widget (scripts/widget-mac.sh).
 */
import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, watch, writeFileSync, type FSWatcher } from 'node:fs'
import { readdir, readFile, rm, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { z } from 'zod'
import type { ToolInstance } from '../../../core/main/tools/types'
import type { Forecast } from '../shared/weather'
import { widgetSnapshot, type WidgetSnapshot } from '../shared/widget'
import { gardenService, type GardenService } from './service'

const REFRESH_MS = 30 * 60_000
/** Lệnh để quá lâu (bấm lúc app đang tắt) thì bỏ, không tự tưới bất ngờ. */
const STALE_MS = 60_000

/** Đủ một vòng trồng cây; mua sắm, nhận quà thì vào app. */
const commandSchema = z.object({ type: z.enum(['water', 'fertilize', 'harvest', 'sow']) })

/** Bản cài có widget mang theo file này, ghi tên thư mục dùng chung. */
export function widgetGroup(): string | null {
  try {
    return z.object({ group: z.string() }).parse(JSON.parse(readFileSync(join(process.resourcesPath, 'widget.json'), 'utf8'))).group
  } catch {
    return null
  }
}

/**
 * Bảo macOS vẽ lại widget. Phải gọi từ chính tiến trình này (module nạp thẳng, xem widget-mac/reload.swift):
 * không được thì widget chỉ tự làm mới khoảng nửa tiếng một lần.
 */
function loadReload(): () => void {
  const module = join(process.resourcesPath, 'garden-widget.node')
  if (!existsSync(module)) return () => {}
  try {
    return (createRequire(import.meta.url)(module) as { reload(): void }).reload
  } catch (error) {
    console.error('Không nạp được phần vẽ lại widget', error)
    return () => {}
  }
}

export function startMacWidget(): ToolInstance {
  // APP_WIDGET_DIR: để chạy thử không đụng thư mục thật.
  const group = process.platform === 'darwin' ? widgetGroup() : null
  const folder = process.env.APP_WIDGET_DIR ?? (group && join(app.getPath('home'), 'Library/Group Containers', group, 'garden'))
  if (!folder) return { dispose() {} }
  const commands = join(folder, 'commands')
  const file = join(folder, 'snapshot.json')
  const reload = loadReload()

  let latest: WidgetSnapshot | null = null
  let forecast: Forecast | null = null
  let watcher: FSWatcher | undefined
  let timer: NodeJS.Timeout | undefined
  let unsubscribe: (() => void) | undefined
  let disposed = false

  const save = (snapshot: WidgetSnapshot) => {
    latest = snapshot
    // Ghi rồi đổi tên: widget không bao giờ đọc phải file viết dở.
    writeFileSync(`${file}.tmp`, JSON.stringify(snapshot))
    renameSync(`${file}.tmp`, file)
  }
  const publish = (service: GardenService) => {
    save(widgetSnapshot(service.current, forecast, Date.now(), true))
    reload()
  }

  const handle = async (service: GardenService) => {
    for (const name of await readdir(commands)) {
      if (!name.endsWith('.json')) continue
      const path = join(commands, name)
      try {
        if (Date.now() - (await stat(path)).mtimeMs < STALE_MS) {
          await service.apply(commandSchema.parse(JSON.parse(await readFile(path, 'utf8'))), 'widget')
        }
      } catch (error) {
        // Ví dụ đất còn ẩm: widget chỉ cần vẽ lại cho đúng.
        console.error('Không làm được lệnh từ widget', error)
        publish(service)
      }
      // Xoá sau khi đã ghi xong: widget đang đợi đúng dấu hiệu này.
      await rm(path, { force: true })
    }
  }

  const start = async () => {
    const service = await gardenService()
    if (disposed) return
    mkdirSync(commands, { recursive: true })
    // Lần lượt từng đợt, để một lệnh không bị làm hai lần.
    let queue = Promise.resolve()
    const drain = () => (queue = queue.then(() => handle(service)).catch((error) => console.error('Không đọc được lệnh của widget', error)))
    unsubscribe = service.subscribe(() => publish(service))
    watcher = watch(commands, () => void drain())
    const refresh = async () => {
      forecast = await service.weather(false).catch(() => forecast)
      publish(service)
    }
    publish(service)
    void drain()
    void refresh()
    timer = setInterval(() => void refresh(), REFRESH_MS)
  }
  void start().catch((error) => console.error('Không chạy được widget macOS', error))

  return {
    dispose() {
      disposed = true
      watcher?.close()
      clearInterval(timer)
      unsubscribe?.()
      if (!latest) return
      // App sắp thoát: ghi ngay (không đợi) rồi nhắc widget.
      save({ ...latest, running: false })
      rmSync(commands, { recursive: true, force: true })
      reload()
    }
  }
}
