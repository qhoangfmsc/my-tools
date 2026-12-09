/** Contract between the shared share page and each mini app's own UI (`src/tools/<id>/web/`). */
export interface ShareViewProps {
  /** Name of the shared item (as set by the host). */
  title: string
  /** Data the server returned for this device (computed by the mini app's handler). */
  view: unknown
  /** Waiting for the server to do the action just sent. */
  busy: boolean
  /** Sends an action to the server; returns true if it worked (if not, the shared page has already shown the reason). */
  /** Why the action just sent could not be done (waiting…); empty if none. The shared page only shows it for UIs that use the shared shell. */
  message: string
  act(action: unknown): Promise<boolean>
  /** Fetches a file attached to the shared item (music…); on error it rejects so the caller can skip quietly. */
  readFile(fileId: string): Promise<Uint8Array>
}
