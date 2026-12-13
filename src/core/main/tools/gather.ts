import type { HiddenSource } from '../../shared/sounds'
import type { MainTool } from './types'

/**
 * Asks every mini app that offers something (`pick`). A locked one is not asked, and a failing one is named (and logged)
 * instead of breaking the rest.
 */
export async function gather<T>(tools: MainTool[], isLocked: (id: string) => boolean, pick: (tool: MainTool) => (() => Promise<T>) | undefined, what: string) {
  const found: { id: string; name: string; value: T }[] = []
  const hidden: HiddenSource[] = []
  for (const tool of tools) {
    const ask = pick(tool)
    if (!ask) continue
    const { id, name } = tool.info
    if (isLocked(id)) {
      hidden.push({ id, name, failed: false })
      continue
    }
    try {
      found.push({ id, name, value: await ask() })
    } catch (error) {
      console.error(`Could not list the ${what} of ${id}`, error)
      hidden.push({ id, name, failed: true })
    }
  }
  return { found, hidden }
}
