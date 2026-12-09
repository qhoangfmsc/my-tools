import { ipcRenderer, type IpcRendererEvent } from 'electron'
import { toolChannel } from '../shared/tool'

// IPC is the boundary between two processes: the result type is decided by each mini app's `shared/api.ts`, so it is any here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const call = (channel: string, ...args: unknown[]): Promise<any> => ipcRenderer.invoke(channel, ...args)

/** A mini app's `invoke('group:action', …args)`: calls the action registered with `ipc.handle` in that app's background part. */
export const toolInvoke = (toolId: string) => (name: string, ...args: unknown[]) => call(toolChannel(toolId, name), ...args)

export function subscribe<E>(channel: string, listener: (event: E) => void): () => void {
  const handler = (_: IpcRendererEvent, event: E) => listener(event)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}
