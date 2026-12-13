import type { UsageWindow } from '../../../core/shared/claude-usage'
import type { FrameRef } from './story'
import type { Dream, DreamMode, PanelAudio, PanelText, Portrait, Settings, SoundKind } from './types'

import type { LanShareChoices } from '../../../core/shared/lan'

interface DrawProgress { partId: string; panels: number }

export interface DreamApi {
  dreams: {
    list(): Promise<Dream[]>
    create(): Promise<Dream>
    rename(id: string, title: string): Promise<Dream>
    pin(id: string, pinned: boolean): Promise<Dream>
    /** Sets the cover image (base64 JPEG) or `null` to go back to the default logo. */
    cover(id: string, data: string | null): Promise<Dream>
    note(id: string, note: string): Promise<Dream>
    plot(id: string, plot: string): Promise<Dream>
    mode(id: string, mode: DreamMode): Promise<Dream>
    /** Claude splits the plot into parts, replacing the existing parts. Stop with `parts.cancel`. */
    split(id: string): Promise<Dream>
    /** Claude writes the whole plot, taking the current plot as the idea; replaces the plot. Stop with `parts.cancel`. */
    invent(id: string): Promise<Dream>
    delete(id: string): Promise<void>
  }
  parts: {
    add(dreamId: string): Promise<Dream>
    setText(dreamId: string, partId: string, text: string): Promise<Dream>
    remove(dreamId: string, partId: string): Promise<Dream>
    setWho(dreamId: string, partId: string, who: string[]): Promise<Dream>
    /** An empty `frames` draws the whole part. */
    draw(dreamId: string, partId: string, fix: string, frames: FrameRef[]): Promise<Dream>
    cancel(): Promise<void>
  }
  /** Draws a character from a photo (base64 JPEG); saves nothing yet. Stop with `parts.cancel`. */
  portrait(image: string, note: string): Promise<Portrait>
  images: {
    /** `data` is a base64 JPEG. */
    add(dreamId: string, partId: string, data: string): Promise<Dream>
    note(dreamId: string, partId: string, imageId: string, note: string): Promise<Dream>
    remove(dreamId: string, partId: string, imageId: string): Promise<Dream>
    read(imageId: string): Promise<string>
  }
  settings: {
    get(): Promise<Settings>
    update(patch: Partial<Settings>): Promise<Settings>
  }
  /** Hand-edits a frame's text: narration, dialogue, onomatopoeia. Empty lines are dropped. */
  text: {
    panel(dreamId: string, partId: string, page: number, panel: number, text: PanelText): Promise<Dream>
  }
  audio: {
    panel(dreamId: string, partId: string, page: number, panel: number, audio: PanelAudio): Promise<Dream>
    /** Replaces all background music segments: each entry is a frame starting a new segment. */
    music(dreamId: string, markers: { partId: string; page: number; index: number; music: string }[]): Promise<Dream>
  }
  /** Replaces all background colour segments: each entry is a frame starting a new colour. */
  paper(dreamId: string, markers: { partId: string; page: number; index: number; paper: string }[]): Promise<Dream>
  files: {
    add(name: string, bytes: Uint8Array, kind: SoundKind): Promise<Settings>
    remove(id: string): Promise<Settings>
    read(id: string): Promise<Uint8Array>
  }
  share: {
    /** The rooms that can be shared to and where this story has already been shared. */
    info(dreamId: string): Promise<LanShareChoices>
    to(dreamId: string, roomId: string): Promise<void>
  }
  usage(): Promise<UsageWindow[]>
  onProgress(listener: (progress: DrawProgress) => void): () => void
}
