import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { EdgeApi, EdgeState } from '../shared/edge'

const api: EdgeApi = {
  press: () => ipcRenderer.send('edge:press'),
  release: () => ipcRenderer.send('edge:release'),
  onState(listener) {
    ipcRenderer.on('edge:state', (_: IpcRendererEvent, state: EdgeState) => listener(state))
  }
}

contextBridge.exposeInMainWorld('edge', api)
