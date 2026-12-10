import type { AssistantApi } from '../shared/api'

declare global {
  interface Window {
    assistant: AssistantApi
  }
}

export const api = window.assistant
