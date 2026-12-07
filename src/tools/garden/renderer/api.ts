import type { GardenApi } from '../shared/api'

declare global {
  interface Window {
    garden: GardenApi
  }
}

export const api = window.garden
