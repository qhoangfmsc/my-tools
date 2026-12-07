import { toolChannel } from '../../shared/tool'
import type { Activity } from '../../shared/types'
import type { MainTool, ToolContext, ToolInstance } from './types'

export interface HostDeps {
  context(toolId: string, channel: (name: string) => string): Omit<ToolContext, 'setActivity'>
  onActivity(toolId: string, state: Activity): void
}

/** Giữ các tool đã mở. Tool sống tới khi thoát app, nên quay về Home không làm dừng việc đang chạy. */
export class ToolHost {
  readonly activity: Record<string, Activity> = {}
  private readonly opened = new Map<string, Promise<ToolInstance>>()

  constructor(private readonly tools: MainTool[], private readonly deps: HostDeps) {}

  async open(id: string): Promise<void> {
    const tool = this.tools.find((t) => t.info.id === id)
    if (!tool) throw new Error(`Không có mini app "${id}"`)
    let instance = this.opened.get(id)
    if (!instance) {
      instance = tool.activate({
        ...this.deps.context(id, (name) => toolChannel(id, name)),
        setActivity: (state) => {
          this.activity[id] = state
          this.deps.onActivity(id, state)
        }
      })
      this.opened.set(id, instance)
      // Lỗi thì lần mở sau thử lại.
      instance.catch(() => this.opened.delete(id))
    }
    await instance
  }

  /** Mức bận cao nhất trong tất cả tool. */
  get busiest(): Activity {
    const states = Object.values(this.activity)
    return states.includes('recording') ? 'recording' : states.includes('processing') ? 'processing' : 'idle'
  }

  dispose(): void {
    for (const instance of this.opened.values()) void instance.then((i) => i.dispose(), () => {})
    this.opened.clear()
  }
}
