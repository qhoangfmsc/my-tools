import type { UsageWindow } from '../../../core/shared/claude-usage'
import type { FrameRef } from './story'
import type { Dream, PanelAudio, PanelText, Portrait, Settings } from './types'

export interface DrawProgress { partId: string; panels: number }

export interface DreamApi {
  dreams: {
    list(): Promise<Dream[]>
    create(): Promise<Dream>
    rename(id: string, title: string): Promise<Dream>
    pin(id: string, pinned: boolean): Promise<Dream>
    note(id: string, note: string): Promise<Dream>
    delete(id: string): Promise<void>
  }
  parts: {
    add(dreamId: string): Promise<Dream>
    setText(dreamId: string, partId: string, text: string): Promise<Dream>
    remove(dreamId: string, partId: string): Promise<Dream>
    setWho(dreamId: string, partId: string, who: string[]): Promise<Dream>
    /** `frames` rỗng là vẽ cả phần. */
    draw(dreamId: string, partId: string, fix: string, frames: FrameRef[]): Promise<Dream>
    cancel(): Promise<void>
  }
  /** Vẽ nhân vật theo ảnh (JPEG base64); chưa lưu gì. Dừng bằng `parts.cancel`. */
  portrait(image: string, note: string): Promise<Portrait>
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
  /** Sửa tay chữ của một khung: lời dẫn, thoại, chữ tượng thanh. Dòng trống bị bỏ. */
  text: {
    panel(dreamId: string, partId: string, page: number, panel: number, text: PanelText): Promise<Dream>
  }
  audio: {
    panel(dreamId: string, partId: string, page: number, panel: number, audio: PanelAudio): Promise<Dream>
    /** Thay toàn bộ các đoạn nhạc nền: mỗi mục là một khung bắt đầu đoạn mới. */
    music(dreamId: string, markers: { partId: string; page: number; index: number; music: string }[]): Promise<Dream>
  }
  /** Thay toàn bộ các đoạn màu nền: mỗi mục là một khung bắt đầu màu mới. */
  paper(dreamId: string, markers: { partId: string; page: number; index: number; paper: string }[]): Promise<Dream>
  files: {
    add(name: string, bytes: Uint8Array): Promise<Settings>
    remove(id: string): Promise<Settings>
    read(id: string): Promise<Uint8Array>
  }
  usage(): Promise<UsageWindow[]>
  onProgress(listener: (progress: DrawProgress) => void): () => void
}
