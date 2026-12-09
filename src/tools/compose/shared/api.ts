import type { Song, SongPatch, Take } from './types'

/** Phrases rhyming with the highlighted text: same syllable count, each syllable rhyming with the syllable in the same position. Looked up in the dictionary built into the machine. */
export interface Suggestion {
  /** The rhyme of each syllable in the original text, e.g. ["ây", "ù"] for "mây mù". */
  van: string[]
  /** E.g. ["cây dù", "tây lù"…]; each syllable has been re-checked. */
  words: string[]
}

export interface ComposeApi {
  songs: {
    list(): Promise<Song[]>
    create(): Promise<Song>
    update(id: string, patch: SongPatch): Promise<Song>
    delete(id: string): Promise<void>
    /** Accepts YouTube links of all kinds (watch, youtu.be, shorts…); a wrong link reports an error. */
    setYoutube(id: string, url: string): Promise<Song>
    /** Opens a dialog to pick an audio file and copies it into the data folder. `null` if Cancel is pressed. */
    pickFile(id: string): Promise<Song | null>
    clearMedia(id: string): Promise<Song>
    /** Contents of the music file to decode in the UI. */
    readMedia(id: string): Promise<Uint8Array>
  }
  takes: {
    list(): Promise<Take[]>
    add(songId: string, label: string, seconds: number, wav: Uint8Array): Promise<Take>
    rename(id: string, label: string): Promise<Take>
    /** Picks (or unpicks) a line's best take; picking this take stops the other takes of that line being best. */
    setBest(id: string, best: boolean): Promise<Take[]>
    delete(id: string): Promise<void>
    read(id: string): Promise<Uint8Array>
  }
  rhymes: {
    /** Phrases rhyming with the highlighted text (at most a few syllables), looked up in the built-in dictionary; sends nothing outside. */
    find(selection: string): Promise<Suggestion>
  }
  mic: {
    /** Tells the app shell that recording is in progress (Home shows a label, no auto update midway). */
    recording(on: boolean): Promise<void>
  }
}
