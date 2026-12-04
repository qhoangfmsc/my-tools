import type { CoreApi } from '../shared/api'

declare global {
  interface Window {
    core: CoreApi
  }
}

export const core = window.core
