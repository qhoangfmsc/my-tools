import type { Action, Garden } from './game'
import type { Options } from './options'
import type { GardenShareInfo } from './help'
import type { Forecast } from './weather'

/** How ready the machine is for the macOS widget. */
export interface WidgetSetup {
  /** The running app build already includes the widget. */
  installed: boolean
  xcode: boolean
  /** `untrusted`: has the certificate but lacks Apple's intermediate certificate. */
  certificate: 'ok' | 'untrusted' | 'missing'
}

export interface GardenApi {
  /** The garden was just changed from the widget. */
  onChange(listener: (state: Garden) => void): () => void
  options: {
    get(): Promise<Options>
    set(patch: Partial<Options>): Promise<Options>
  }
  widget: {
    /** null: not macOS. */
    setup(): Promise<WidgetSetup | null>
  }
  state: {
    get(): Promise<Garden>
    act(action: Action): Promise<Garden>
  }
  share: {
    info(): Promise<GardenShareInfo>
    /** Shares the garden into a connected room (posts an invite card in the chat). */
    to(roomId: string): Promise<void>
    stop(shareId: string): Promise<void>
  }
  location: {
    /** Detects the current location from the network then switches the forecast there. */
    use(): Promise<Garden>
  }
  weather: {
    /** Forecast of the selected place; `fresh` skips the cached copy. */
    get(fresh: boolean): Promise<Forecast>
  }
}
