import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { DesktopNotice, NoticeWindowApi } from '../shared/notice-window'

const api: NoticeWindowApi = {
  onNotice(listener) {
    ipcRenderer.on('notice:show', (_: IpcRendererEvent, notice: DesktopNotice) => listener(notice))
  },
  open: (id) => ipcRenderer.send('notice:open', id),
  hover: (over) => ipcRenderer.send('notice:hover', over),
  empty: () => ipcRenderer.send('notice:empty')
}

contextBridge.exposeInMainWorld('noticeWindow', api)
