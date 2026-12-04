// Preload của cửa sổ nhân vật: chỉ nhận trạng thái, không gọi được gì vào app.
// Không import file khác của dự án, vì preload trong sandbox phải là một file duy nhất.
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
