import type { TodayApi } from '../shared/api'

declare global {
  interface Window {
    today: TodayApi
  }
}

export const api = window.today
