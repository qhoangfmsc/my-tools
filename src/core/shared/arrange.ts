export const COLUMNS = 3
/** Khung mặc định "Tất cả": chứa mọi app chưa được bỏ vào thư mục. */
export const ROOT = ''

export interface Folder {
  id: string
  name: string
}

/** Chỗ của một app: thư mục nào, ô thứ mấy (đếm từ trái sang, trên xuống). */
export interface Place {
  folder: string
  cell: number
}

export type Places = Record<string, Place>

function freeCell(places: Places, folder: string, from = 0): number {
  const taken = new Set(Object.values(places).filter((p) => p.folder === folder).map((p) => p.cell))
  let cell = from
  while (taken.has(cell)) cell++
  return cell
}

/** Chỗ của mọi app: giữ chỗ đã chọn nếu còn dùng được, còn lại điền vào ô trống của "Tất cả" theo thứ tự ids. */
export function layout(ids: string[], saved: Places, folders: Folder[]): Places {
  const places: Places = {}
  for (const id of ids) {
    const place = saved[id]
    if (!place || (place.folder !== ROOT && !folders.some((f) => f.id === place.folder))) continue
    if (freeCell(places, place.folder, place.cell) === place.cell) places[id] = place
  }
  for (const id of ids) places[id] ??= { folder: ROOT, cell: freeCell(places, ROOT) }
  return places
}

/** Đặt app vào một ô. Ô đã có app: cùng khung thì đổi chỗ, khác khung thì app kia lùi sang ô trống kế tiếp. */
export function moveApp(places: Places, id: string, folder: string, cell: number): Places {
  const from = places[id]
  if (!from) return places
  const other = Object.keys(places).find((key) => key !== id && places[key]!.folder === folder && places[key]!.cell === cell)
  const next = { ...places, [id]: { folder, cell } }
  if (other) next[other] = from.folder === folder ? from : { folder, cell: freeCell(next, folder, cell + 1) }
  return next
}

/** Xoá thư mục thì app bên trong về lại "Tất cả". */
export function emptyFolder(places: Places, folder: string): Places {
  const next = { ...places }
  const inside = Object.keys(places).filter((id) => places[id]!.folder === folder).sort((a, b) => places[a]!.cell - places[b]!.cell)
  for (const id of inside) next[id] = { folder: ROOT, cell: freeCell(next, ROOT) }
  return next
}

/** Thứ tự điền ban đầu cho app chưa có chỗ: app đánh sao trước, rồi theo thứ tự đã lưu từ bản cũ. */
export function arrange<T>(items: T[], id: (item: T) => string, order: string[], starred: string[]): T[] {
  const rank = (item: T) => {
    const index = order.indexOf(id(item))
    return index < 0 ? order.length : index
  }
  const star = (item: T) => (starred.includes(id(item)) ? 0 : 1)
  return [...items].sort((a, b) => star(a) - star(b) || rank(a) - rank(b))
}
