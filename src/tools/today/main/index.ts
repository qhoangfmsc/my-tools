import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { today } from '../info'
import { hideToday, isDue, readNews } from './news'
import { startNewsNotice } from './notice'

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const { handle } = tool.ipc
  handle('news', [], () => readNews())
  handle('brief', [], () => tool.brief())
  handle('due', [], () => isDue(new Date()))
  handle('hide-today', [], () => hideToday(new Date()))
  return { dispose() {} }
}

export const todayMain: MainTool = { info: today, activate, background: startNewsNotice }
