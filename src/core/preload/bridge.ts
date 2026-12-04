import { ipcRenderer, type IpcRendererEvent } from 'electron'

export const call = (channel: string, ...args: unknown[]): Promise<any> => ipcRenderer.invoke(channel, ...args)

export function subscribe<E>(channel: string, listener: (event: E) => void): () => void {
  const handler = (_: IpcRendererEvent, event: E) => listener(event)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}
