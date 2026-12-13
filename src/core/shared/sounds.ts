/** Music the user imported into a mini app, offered to the rest of the app (the music library) without copying it. */
export interface KeptSound {
  /** Unique inside its mini app. */
  id: string
  title: string
  /** What it is, shown to the user. */
  detail: string
  /** A web page to open instead of audio the app holds. */
  url?: string
  seconds?: number
}

interface SharedSound extends KeptSound {
  /** `<mini app id>/<id>`. */
  key: string
  /** Name of the mini app it belongs to. */
  from: string
}

/** Locked, or (`failed`) unable to answer: the reason is in the log under its id. */
export interface HiddenSource {
  id: string
  name: string
  failed: boolean
}

export interface SoundShelf {
  sounds: SharedSound[]
  /** Mini apps that cannot be looked into right now: their music is not gone. */
  hidden: HiddenSource[]
}
