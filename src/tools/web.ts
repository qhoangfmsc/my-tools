/** Web UI (for other devices on the network) of the mini apps that can share. To add a new mini app: add one line here. */
import type { ComponentType } from 'react'
import type { ShareViewProps } from '../core/renderer/web/shareTypes'
import { DreamShare } from './dream/web/ShareView'
import { GardenShare } from './garden/web/ShareView'

interface ShareEntry {
  View: ComponentType<ShareViewProps>
  /** Takes the whole screen, without the shared frame and title bar (story slideshow). */
  immersive?: boolean
}

/** The key is the `kind` the mini app used when registering its share handler. */
export const shareViews: Record<string, ShareEntry> = { garden: { View: GardenShare, immersive: true }, dream: { View: DreamShare, immersive: true } }
