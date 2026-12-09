/** Shares a story with other devices in the room: guests only read ("Slideshow"), cannot edit, and get no private notes or original photos. */
import { paperChoices } from './paper'
import { fileId } from './sound'
import type { Dream, Page, Role, SoundFile } from './types'

/** Name of the share kind, shared by the server and the web page. */
export const DREAM_SHARE_KIND = 'dream'

interface SharedPage {
  key: string
  page: Page
  /** The characters' appearance when this page was drawn. */
  cast: Role[]
}

/** What guests receive: the pages and the background colour of each frame (in frame order across the whole story). */
export interface DreamShareView {
  title: string
  /** Introduction written by the story's owner (not the private notes). */
  blurb?: string
  /** Cover image as a data URL; if empty the web page uses the logo. */
  cover?: string
  /** Music of the story's first segment (if the owner chose one). */
  music?: string
  /** Music and sound files of the user that the story uses; guests download them via `/file/<id>`. */
  files: SoundFile[]
  pages: SharedPage[]
  papers: string[]
}

/** Gathers the story into a sequence of pages to show; any part not yet drawn is skipped. */
export function shareView(dream: Dream): DreamShareView {
  const pages = dream.parts.flatMap((part) => part.pages.map((page, i) => ({ key: `${part.id}-${i}`, page, cast: part.looks ?? [] })))
  return { title: dream.title, blurb: dream.blurb, music: dream.music, files: usedFiles(dream), pages, papers: paperChoices(pages.flatMap((p) => p.page.panels)) }
}

/** Ids of the audio files the story uses (music for the whole story, music and sounds of each frame). Only these files are sent to guests. */
export function usedFileIds(dream: Dream): Set<string> {
  const refs = [dream.music, ...dream.parts.flatMap((p) => p.pages.flatMap((page) => page.panels.flatMap((panel) => [panel.audio?.music, ...(panel.audio?.sounds ?? [])])))]
  return new Set(refs.flatMap((ref) => (ref ? [fileId(ref) ?? []].flat() : [])))
}

const usedFiles = (dream: Dream): SoundFile[] => [...usedFileIds(dream)].map((id) => ({ id, name: '' }))
