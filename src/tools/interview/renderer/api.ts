import type { InterviewApi } from '../shared/api'

declare global {
  interface Window {
    interview: InterviewApi
  }
}

export const api = window.interview
