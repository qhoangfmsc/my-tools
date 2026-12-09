import type { MayTinhApi } from '../shared/api'

declare global {
  interface Window {
    mayTinh: MayTinhApi
  }
}

export const api = window.mayTinh
