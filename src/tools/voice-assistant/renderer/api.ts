import type { VoiceApi } from '../shared/api'

declare global {
  interface Window {
    voice: VoiceApi
  }
}

export const api = window.voice
