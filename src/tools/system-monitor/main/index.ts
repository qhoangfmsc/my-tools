import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { systemMonitor } from '../info'
import { startAlerts } from './alerts'
import { createReader } from './reader'

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const reader = createReader()
  tool.ipc.handle('stats:read', [], () => reader.read())
  tool.ipc.handle('stats:processes', [], () => reader.processes())
  tool.ipc.handle('stats:connections', [], () => reader.connections())
  tool.ipc.handle('stats:machine', [], () => reader.machine())
  tool.ipc.handle('stats:devices', [], () => reader.devices())
  return { dispose() {} }
}

export const systemMonitorMain: MainTool = { info: systemMonitor, activate, background: startAlerts }
