import type { DreamApi } from '../shared/api'

declare global {
  interface Window {
    dream: DreamApi
  }
}

export const api = window.dream
