/** A notice shown in the corner-of-screen notice window. */
export interface DesktopNotice {
  id: number
  title: string
  body: string
  /** Ring the notice sound with it. */
  chime: boolean
}

/** Bridge of the corner-of-screen notice window (used when the system refuses notifications, e.g. an unsigned macOS build). */
export interface NoticeWindowApi {
  onNotice(listener: (notice: DesktopNotice) => void): void
  /** The notice was clicked: open the app at what it is about. */
  open(id: number): void
  /** The pointer is over a card (the window only catches clicks there; elsewhere they fall through to what is behind). */
  hover(over: boolean): void
  /** No cards left: the window can hide. */
  empty(): void
}
