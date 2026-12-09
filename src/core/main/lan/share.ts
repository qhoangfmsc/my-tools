/** Where a mini app plugs into the room server to share part of itself with other devices on the network. */
import type { ShareKind } from '../../shared/share-cards'

/** The calling device, as the share handler sees it. */
interface ShareDevice {
  /** Public id (hash), used for display. */
  id: string
  name: string
  address: string
  /** Marker identifying this very machine (see `deviceKeys`); waiting time must be counted across the whole group. */
  keys: string[]
}

export interface ShareContext {
  shareId: string
  /** The share item's own key (e.g. a dream id); leave empty if the mini app shares only one thing. */
  key: string
  roomId: string
  device: ShareDevice
  now: number
}

/** Thrown when a guest does something not allowed (waiting, out of turns…); `message` is shown to the guest verbatim. */
export class ShareDenied extends Error {}

/** Handler for one kind of share (`kind`), registered by the mini app at startup. */
export interface LanShareHandler {
  /** Must have a card in `core/shared/share-cards.ts`. */
  kind: ShareKind
  /** Data shown to the guest (JSON), computed per viewing device. */
  view(context: ShareContext): Promise<unknown>
  /** What the guest wants to do. Returns the new view data; throws `ShareDenied` if not allowed. The `action` data is not yet validated. */
  act(context: ShareContext, action: unknown): Promise<unknown>
  /** A file attached to a shared item (music…). Returns null if the item has no such file: the handler must check it itself, never read blindly by id. */
  file?(context: ShareContext, fileId: string): Promise<Uint8Array | null>
}

export interface StoredShare {
  id: string
  roomId: string
  kind: string
  /** Tells apart several items of the same kind in one room. */
  key: string
  title: string
  createdAt: number
}
