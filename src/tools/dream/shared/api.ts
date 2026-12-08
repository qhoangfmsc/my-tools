import type { UsageWindow } from '../../../core/shared/claude-usage'
import type { Dream, Settings } from './types'

export interface DrawProgress { partId: string; panels: number }

export interface DreamApi {
  dreams: {
    list(): Promise<Dream[]>
    create(): Promise<Dream>
    rename(id: string, title: string): Promise<Dream>
    pin(id: string, pinned: boolean): Promise<Dream>
    delete(id: string): Promise<void>
  }
  parts: {
    add(dreamId: string): Promise<Dream>
    setText(dreamId: string, partId: string, text: string): Promise<Dream>
    remove(dreamId: string, partId: string): Promise<Dream>
    draw(dreamId: string, partId: string, fix: string): Promise<Dream>
    cancel(): Promise<void>
  }
  images: {
    /** `data` là JPEG dạng base64. */
    add(dreamId: string, partId: string, data: string): Promise<Dream>
    note(dreamId: string, partId: string, imageId: string, note: string): Promise<Dream>
    remove(dreamId: string, partId: string, imageId: string): Promise<Dream>
    read(imageId: string): Promise<string>
  }
  settings: {
    get(): Promise<Settings>
    update(patch: Partial<Settings>): Promise<Settings>
  }
  usage(): Promise<UsageWindow[]>
  onProgress(listener: (progress: DrawProgress) => void): () => void
}
