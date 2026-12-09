export const COLUMNS = 3
/** The default "All" folder: holds every app not yet put in a folder. */
export const ROOT = ''

export interface Folder {
  id: string
  name: string
}

/** An app's place: which folder, and its position in it (left to right, top to bottom; always contiguous from 0). */
interface Place {
  folder: string
  cell: number
}

export type Places = Record<string, Place>

/** The apps of one folder, in their current order. */
const inside = (places: Places, folder: string) =>
  Object.keys(places).filter((id) => places[id]!.folder === folder).sort((a, b) => places[a]!.cell - places[b]!.cell)

/** Rewrites one folder's order as a contiguous sequence, with no empty slots. */
const number = (places: Places, folder: string, ids: string[]) => ids.forEach((id, cell) => (places[id] = { folder, cell }))

/** Everyone's place: keeps the chosen order; apps not yet placed (or whose folder is gone) are appended to the end of "All" in ids order. */
export function layout(ids: string[], saved: Places, folders: Folder[]): Places {
  const known: Places = {}
  for (const id of ids) {
    const place = saved[id]
    if (place && (place.folder === ROOT || folders.some((f) => f.id === place.folder))) known[id] = place
  }
  const places: Places = {}
  for (const folder of [ROOT, ...folders.map((f) => f.id)]) {
    const rest = folder === ROOT ? ids.filter((id) => !known[id]) : []
    number(places, folder, [...inside(known, folder), ...rest])
  }
  return places
}

/** Inserts an app at position index of a folder (past the end puts it last); other apps shift automatically. */
export function moveApp(places: Places, id: string, folder: string, index: number): Places {
  const from = places[id]
  if (!from) return places
  const next = { ...places }
  const target = inside(places, folder).filter((other) => other !== id)
  target.splice(index, 0, id)
  number(next, folder, target)
  if (from.folder !== folder) number(next, from.folder, inside(places, from.folder).filter((other) => other !== id))
  return next
}

/** Deleting a folder sends its apps to the end of "All". */
export function emptyFolder(places: Places, folder: string): Places {
  const next = { ...places }
  number(next, ROOT, [...inside(places, ROOT), ...inside(places, folder)])
  return next
}
