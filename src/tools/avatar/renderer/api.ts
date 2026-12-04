import type { AvatarApi } from '../shared/api'

declare global {
  interface Window {
    avatar: AvatarApi
  }
}

export const api = window.avatar
