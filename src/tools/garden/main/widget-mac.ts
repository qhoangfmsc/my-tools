/**
 * Bridge to the macOS widget through a shared folder (App Group): writes snapshot.json, reads plant-care commands
 * the widget leaves in commands/. Only runs in a build installed with the widget (scripts/widget-mac.sh).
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
/** A command left too long (clicked while the app was off) is dropped, so no surprise watering. */
const STALE_MS = 60_000

/** A full planting cycle; shopping and receiving gifts go into the app. */
const commandSchema = z.object({ type: z.enum(['water', 'fertilize', 'harvest', 'sow']) })

/** A build installed with the widget carries this file, which records the shared folder name. */
export function widgetGroup(): string | null {
  try {
    return z.object({ group: z.string() }).parse(JSON.parse(readFileSync(join(process.resourcesPath, 'widget.json'), 'utf8'))).group
  } catch {
    return null
  }
}

/**
 * Tells macOS to redraw the widget. Must be called from this very process (module loaded directly, see widget-mac/reload.swift):
 * otherwise the widget only refreshes by itself about every half hour.
 */
function loadReload(): () => void {
  const module = join(process.resourcesPath, 'garden-widget.node')
  if (!existsSync(module)) return () => {}
  try {
    return (createRequire(import.meta.url)(module) as { reload(): void }).reload
  } catch (error) {
    console.error('Could not load the widget reload module', error)
    return () => {}
  }
}

export function startMacWidget(): ToolInstance {
  // APP_WIDGET_DIR: so a trial run does not touch the real folder.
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
    // Write then rename: the widget never reads a half-written file.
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
        // E.g. soil still moist: the widget just needs to redraw correctly.
        console.error('Could not run the widget command', error)
        publish(service)
      }
      // Delete after writing is finished: the widget is waiting for exactly this sign.
      await rm(path, { force: true })
    }
  }

  const start = async () => {
    const service = await gardenService()
    if (disposed) return
    mkdirSync(commands, { recursive: true })
    // Batch by batch, so one command is not done twice.
    let queue = Promise.resolve()
    const drain = () => (queue = queue.then(() => handle(service)).catch((error) => console.error('Could not read the widget command', error)))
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
  void start().catch((error) => console.error('Could not run the macOS widget', error))

  return {
    dispose() {
      disposed = true
      watcher?.close()
      clearInterval(timer)
      unsubscribe?.()
      if (!latest) return
      // The app is about to quit: write immediately (no waiting) then nudge the widget.
      save({ ...latest, running: false })
      rmSync(commands, { recursive: true, force: true })
      reload()
    }
  }
}
