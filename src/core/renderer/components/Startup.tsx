/** What mini apps show over the app once it is open and unlocked (`ToolInfo.startup`, `ToolModule.Startup`). */
import { useEffect } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { APP_LOCK, isLocked } from '../../shared/lock'
import { useCore } from '../store'

const startupTools = rendererTools.filter((tool) => tool.info.startup)

export function Startup() {
  const ready = useCore((s) => s.ready && !isLocked(s.lock, APP_LOCK))
  const modules = useCore((s) => s.modules)
  const lock = useCore((s) => s.lock)
  useEffect(() => {
    if (ready) startupTools.forEach((tool) => void useCore.getState().loadTool(tool.info.id))
  }, [ready])
  if (!ready) return null
  return startupTools.map(({ info }) => {
    const Card = modules[info.id]?.Startup
    return Card && !isLocked(lock, info.id) && <Card key={info.id} />
  })
}
