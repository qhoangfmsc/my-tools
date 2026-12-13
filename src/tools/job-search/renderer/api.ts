import type { JobSearchApi } from '../shared/api'

declare global {
  interface Window {
    jobSearch: JobSearchApi
  }
}

export const api = window.jobSearch
