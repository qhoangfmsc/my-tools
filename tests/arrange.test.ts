import { describe, expect, it } from 'vitest'
import { arrange, emptyFolder, layout, moveApp, ROOT, type Places } from '../src/core/shared/arrange'

const work = [{ id: 'w', name: 'Công việc' }]
const at = (cell: number, folder = ROOT) => ({ folder, cell })

describe('thứ tự ban đầu', () => {
  it('app đánh sao trước, rồi theo thứ tự cũ', () => {
    expect(arrange(['a', 'b', 'c'], (x) => x, ['c', 'a'], ['b']).join('')).toBe('bca')
  })
})

describe('bố cục', () => {
  it('app chưa có chỗ điền vào ô trống của "Tất cả"', () => {
    expect(layout(['a', 'b', 'c'], { b: at(0) }, [])).toEqual({ a: at(1), b: at(0), c: at(2) })
  })

  it('giữ ô đã chọn, kể cả khi chừa trống ở giữa', () => {
    expect(layout(['a'], { a: at(7) }, [])).toEqual({ a: at(7) })
  })

  it('thư mục không còn hoặc ô bị trùng thì về "Tất cả"', () => {
    expect(layout(['a', 'b', 'c'], { a: at(0, 'mat'), b: at(0, 'w'), c: at(0, 'w') }, work))
      .toEqual({ a: at(0), b: at(0, 'w'), c: at(1) })
  })

  const places: Places = { a: at(0), b: at(1), c: at(0, 'w') }

  it('cùng khung: thả lên app khác thì đổi chỗ', () => {
    expect(moveApp(places, 'a', ROOT, 1)).toEqual({ a: at(1), b: at(0), c: at(0, 'w') })
  })

  it('khác khung: app đang ở đó lùi sang ô kế, không bị đẩy ra khỏi thư mục', () => {
    expect(moveApp(places, 'a', 'w', 0)).toEqual({ a: at(0, 'w'), b: at(1), c: at(1, 'w') })
  })

  it('xoá thư mục thì app về "Tất cả"', () => {
    expect(emptyFolder(places, 'w')).toEqual({ a: at(0), b: at(1), c: at(2) })
  })
})
