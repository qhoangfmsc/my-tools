import { globalShortcut } from 'electron'
import type { ShortcutStatus } from '../shared/types'

export interface ShortcutBinding {
  action: string
  accelerator: string
  run: () => void
}

/** Phím tắt toàn hệ thống, gom theo nhóm (khung app và từng tool). Nhóm đăng ký trước được ưu tiên. */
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
