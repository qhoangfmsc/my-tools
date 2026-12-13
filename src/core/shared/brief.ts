/** "Today": what the mini apps have that is new, gathered for the daily notice. */
import type { HiddenSource } from './sounds'

interface BriefItem {
  id: string
  title: string
  detail: string
  /** A short label such as where it was found. */
  tag: string
  url?: string
}

export interface BriefContent {
  title: string
  items: BriefItem[]
  /** What the user should know about these, e.g. why some are missing; may be empty. */
  note: string
}

export interface BriefSection extends BriefContent {
  /** The mini app it comes from. */
  id: string
}

export interface Brief {
  sections: BriefSection[]
  hidden: HiddenSource[]
}
