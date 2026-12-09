import { globalShortcut } from 'electron'
import type { ShortcutStatus } from '../shared/types'

export interface ShortcutBinding {
  action: string
  accelerator: string
  run: () => void
}

/** System-wide shortcuts, grouped (app shell and each tool). Groups registered earlier take priority. */
export class ShortcutManager {
  status: ShortcutStatus[] = []
  private readonly groups = new Map<string, ShortcutBinding[]>()

  set(group: string, bindings: ShortcutBinding[]): void {
    this.groups.set(group, bindings)
    this.apply()
  }

  private apply() {
    globalShortcut.unregisterAll()
    const used = new Set<string>()
    this.status = [...this.groups].flatMap(([group, bindings]) =>
      bindings.map(({ action, accelerator, run }) => {
        let ok = false
        if (!used.has(accelerator.toLowerCase())) {
          try {
            ok = globalShortcut.register(accelerator, run)
          } catch {
            ok = false
          }
        }
        used.add(accelerator.toLowerCase())
        return { group, action, accelerator, ok }
      }))
  }

  dispose() {
    this.groups.clear()
    globalShortcut.unregisterAll()
  }
}
