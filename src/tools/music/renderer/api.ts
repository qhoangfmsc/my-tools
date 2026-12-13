import type { MusicApi } from '../shared/api'

declare global {
  interface Window {
    music: MusicApi
  }
}

export const api = window.music
