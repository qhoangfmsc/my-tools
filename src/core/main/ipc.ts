import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import type { z } from 'zod'

/** IPC only accepts calls from the main window, and every argument goes through a schema. */
export function createIpc(window: () => BrowserWindow, channel: (name: string) => string = (name) => name) {
  const trusted = (event: { sender: Electron.WebContents }) => event.sender === window().webContents
  return {
    handle<A extends z.ZodType[]>(name: string, schemas: [...A], fn: (...args: { [K in keyof A]: z.infer<A[K]> }) => unknown) {
      ipcMain.handle(channel(name), (event: IpcMainInvokeEvent, ...raw: unknown[]) => {
        if (!trusted(event)) throw new Error('IPC bị từ chối')
        const args = schemas.map((s, i) => s.parse(raw[i]))
        return fn(...(args as { [K in keyof A]: z.infer<A[K]> }))
      })
    },
    /** One-way data stream, no reply needed. */
    on(name: string, fn: (...args: unknown[]) => void) {
      ipcMain.on(channel(name), (event, ...args: unknown[]) => {
        if (trusted(event)) fn(...args)
      })
    }
  }
}

export type Ipc = ReturnType<typeof createIpc>
