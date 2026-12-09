import type { Activity } from '../../../core/shared/types'

export type AudioSource = 'Microphone' | 'System' | 'File'
export type RecordingState = Activity

export interface Settings {
  /** Language code of the content being heard (all sources). */
  language: string
  /** Language code of the suggested reply. */
  outputLanguage: string
  autoReply: boolean
  /** How many seconds of silence before it suggests by itself (while recording). */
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
  // Only turned on after the user chooses the seconds.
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
  /** The Claude model and the session's own context. */
  model: string
  context: string
  updatedAt: string
  /** The first sentence heard or typed, to recognise the conversation in the list. */
  preview: string
}

export interface Message {
  id: string
  sessionId: string
  role: 'User' | 'Assistant'
  content: string
  inputType: 'Text' | 'Voice'
  /** Model that wrote the reply (Assistant messages only). */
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
  /** Vietnamese version; null when not translated or not needed. */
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
