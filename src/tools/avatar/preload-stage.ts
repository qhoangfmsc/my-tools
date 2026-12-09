// Preload of the character window: only receives state, cannot call anything into the app.
// Imports no other project file, because a sandboxed preload must be a single file.
import { contextBridge, ipcRenderer } from 'electron'

let last: unknown = null
let listener: ((state: unknown) => void) | null = null
ipcRenderer.on('avatar:stage', (_, state) => {
  last = state
  listener?.(state)
})

contextBridge.exposeInMainWorld('avatarStage', {
  onState(next: (state: unknown) => void) {
    listener = next
    if (last) next(last)
  }
})
