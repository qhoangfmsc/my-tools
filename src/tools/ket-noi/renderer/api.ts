import type { KetNoiApi } from '../shared/api'

declare global {
  interface Window {
    ketNoi: KetNoiApi
  }
}

export const api = window.ketNoi
