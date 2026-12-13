import type { Found, Library, Playlist, Prefs, Track } from './types'

export interface MusicApi {
  tracks: {
    /** Everything, after bringing in what the other mini apps hold now. */
    list(): Promise<Library>
    /** Asks for audio files and copies them in; `errors` names the ones refused. */
    import(): Promise<{ added: Track[]; errors: string[] }>
    addLink(url: string, title: string): Promise<Track>
    addFound(found: Found): Promise<Track>
    update(id: string, patch: { title?: string; artist?: string; duration?: number }): Promise<Track>
    delete(id: string): Promise<void>
    /** The bytes of a `file` or `shared` song. */
    data(id: string): Promise<Uint8Array>
  }
  playlists: {
    list(): Promise<Playlist[]>
    create(name: string): Promise<Playlist>
    rename(id: string, name: string): Promise<Playlist>
    delete(id: string): Promise<void>
    add(id: string, trackId: string): Promise<Playlist>
    remove(id: string, trackId: string): Promise<Playlist>
  }
  search(query: string): Promise<Found[]>
  prefs: {
    get(): Promise<Prefs>
    update(patch: Partial<Prefs>): Promise<Prefs>
  }
}
