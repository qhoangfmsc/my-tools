import type { Diagnostic } from '../../../core/shared/types'
import type { LookupResult } from './lookup'
import type { AudioSource, Segment, Session, SessionDetail, Settings, VoiceEvent } from './types'

export interface VoiceApi {
  sessions: {
    list(): Promise<Session[]>
    create(title?: string): Promise<Session>
    open(id: string): Promise<SessionDetail>
    rename(id: string, title: string): Promise<void>
    configure(id: string, patch: { model?: string; context?: string }): Promise<void>
    delete(id: string): Promise<void>
  }
  audio: {
    start(sessionId: string): Promise<void>
    push(source: AudioSource, samples: Float32Array): void
    stop(): Promise<void>
    importFile(sessionId: string): Promise<boolean>
    cancelImport(): Promise<void>
    updateSegment(id: string, content: string): Promise<Segment>
    deleteSegment(id: string): Promise<void>
    retranslate(id: string): Promise<void>
  }
  chat: {
    sendTranscript(sessionId: string): Promise<void>
    sendText(sessionId: string, text: string): Promise<void>
    retry(messageId: string): Promise<void>
    cancel(): Promise<void>
  }
  settings: {
    get(): Promise<Settings>
    update(patch: Partial<Settings>): Promise<Settings>
    models(): Promise<string[]>
  }
  lookup: {
    warm(): Promise<void>
    ask(term: string, sentence: string): Promise<LookupResult>
    /** Mở bảng Tra cứu của macOS cho đoạn đang bôi đen. */
    showSystem(): Promise<void>
    openDictionaryApp(): Promise<void>
  }
  diagnostics: { run(): Promise<Diagnostic[]> }
  onEvent(listener: (event: VoiceEvent) => void): () => void
}
