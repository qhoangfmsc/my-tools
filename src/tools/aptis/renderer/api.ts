import type { AptisApi } from '../shared/api'

declare global {
  interface Window {
    aptis: AptisApi
  }
}

export const api = window.aptis
