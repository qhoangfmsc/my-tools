import type { ChatRoomApi } from '../shared/api'

declare global {
  interface Window {
    chatRoom: ChatRoomApi
  }
}

export const api = window.chatRoom
