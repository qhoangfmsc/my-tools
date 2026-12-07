import type { ComposeApi } from '../shared/api'

declare global {
  interface Window {
    compose: ComposeApi
  }
}

export const api = window.compose
