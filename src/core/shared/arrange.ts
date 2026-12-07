export const COLUMNS = 3
/** Khung mặc định "Tất cả": chứa mọi app chưa được bỏ vào thư mục. */
export const ROOT = ''

export interface Folder {
  id: string
  name: string
}

/** Chỗ của một app: thư mục nào, đứng thứ mấy trong đó (từ trái sang, trên xuống; luôn liền nhau từ 0). */
export interface Place {
  folder: string
  cell: number
}

export type Places = Record<string, Place>

/** Các app của một khung, theo thứ tự đang xếp. */
const inside = (places: Places, folder: string) =>
  Object.keys(places).filter((id) => places[id]!.folder === folder).sort((a, b) => places[a]!.cell - places[b]!.cell)

/** Ghi lại thứ tự của một khung thành dãy liền nhau, không chừa ô trống. */
const number = (places: Places, folder: string, ids: string[]) => ids.forEach((id, cell) => (places[id] = { folder, cell }))

/** Chỗ của mọi app: giữ thứ tự đã chọn, app chưa xếp (hoặc thư mục không còn) nối vào cuối "Tất cả" theo thứ tự ids. */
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

/** Chèn app vào vị trí thứ index của một khung (quá cuối thì đứng cuối); các app khác tự dồn lại. */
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

/** Xoá thư mục thì app bên trong về cuối "Tất cả". */
export function emptyFolder(places: Places, folder: string): Places {
  const next = { ...places }
  number(next, ROOT, [...inside(places, ROOT), ...inside(places, folder)])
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
