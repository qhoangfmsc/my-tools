import type { Activity } from '../../../core/shared/types'

export type AudioSource = 'Microphone' | 'System' | 'File'
export type RecordingState = Activity

export interface Settings {
  /** Mã ngôn ngữ của nội dung đang nghe (mọi nguồn). */
  language: string
  /** Mã ngôn ngữ của câu trả lời được gợi ý. */
  outputLanguage: string
  autoReply: boolean
  /** Ngừng nói bao nhiêu giây thì tự gợi ý (khi đang ghi). */
  autoReplyDelay: number
  useMicrophone: boolean
  useSystemAudio: boolean
  microphoneId: string
  shortcutRecord: string
  shortcutSend: string
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  outputLanguage: 'en',
  // Chỉ bật sau khi người dùng chọn số giây.
  autoReply: false,
  autoReplyDelay: 2,
  useMicrophone: true,
  useSystemAudio: true,
  microphoneId: '',
  shortcutRecord: 'Control+Shift+Space',
  shortcutSend: 'Control+Shift+Return'
}

export interface Session {
  id: string
  title: string
  claudeSessionId: string | null
  /** Model Claude và bối cảnh riêng của phiên. */
  model: string
  context: string
  updatedAt: string
  /** Câu đầu tiên nghe được hoặc gõ vào, để nhận ra cuộc trò chuyện trong danh sách. */
  preview: string
}

export interface Message {
  id: string
  sessionId: string
  role: 'User' | 'Assistant'
  content: string
  inputType: 'Text' | 'Voice'
  /** Model soạn câu trả lời (chỉ tin của Assistant). */
  model: string | null
  status: 'pending' | 'streaming' | 'done' | 'error' | 'cancelled'
  error: string | null
  createdAt: string
}

export interface Segment {
  id: string
  sessionId: string
  messageId: string | null
  source: AudioSource
  language: string | null
  content: string
  /** Bản tiếng Việt; null khi chưa dịch hoặc không cần. */
  vietnamese: string | null
  startMs: number
  endMs: number
  createdAt: string
}

export interface SessionDetail {
  session: Session
  messages: Message[]
  segments: Segment[]
}

export type ShortcutAction = 'record' | 'send'

export type VoiceEvent =
  | { type: 'recording'; state: RecordingState; sessionId: string | null }
  | { type: 'segment'; segment: Segment }
  | { type: 'segment-update'; segment: Segment }
  | { type: 'untranslated'; ids: string[] }
  | { type: 'partial'; sessionId: string; source: AudioSource; text: string }
  | { type: 'pending'; count: number }
  | { type: 'message'; message: Message }
  | { type: 'delta'; sessionId: string; messageId: string; text: string }
  | { type: 'sessions' }
  | { type: 'reload'; sessionId: string }
  | { type: 'shortcut'; action: ShortcutAction }
  | { type: 'error'; message: string }
