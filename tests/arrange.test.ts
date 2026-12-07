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
  it('app chưa xếp nối vào cuối "Tất cả"', () => {
    expect(layout(['a', 'b', 'c'], { b: at(0) }, [])).toEqual({ a: at(1), b: at(0), c: at(2) })
  })

  it('không chừa ô trống: thứ tự đã lưu được dồn liền nhau', () => {
    expect(layout(['a', 'b'], { a: at(7), b: at(3) }, [])).toEqual({ a: at(1), b: at(0) })
  })

  it('thư mục không còn thì app về "Tất cả"', () => {
    expect(layout(['a', 'b'], { a: at(0, 'mat'), b: at(4, 'w') }, work)).toEqual({ a: at(0), b: at(0, 'w') })
  })

  const places: Places = { a: at(0), b: at(1), c: at(2), d: at(0, 'w') }

  it('kéo tới hoặc lùi đều đứng đúng chỗ thả', () => {
    expect(moveApp(places, 'a', ROOT, 2)).toEqual({ b: at(0), c: at(1), a: at(2), d: at(0, 'w') })
    expect(moveApp(places, 'c', ROOT, 0)).toEqual({ c: at(0), a: at(1), b: at(2), d: at(0, 'w') })
  })

  it('sang khung khác thì cả hai khung tự dồn lại', () => {
    expect(moveApp(places, 'a', 'w', 0)).toEqual({ a: at(0, 'w'), d: at(1, 'w'), b: at(0), c: at(1) })
  })

  it('xoá thư mục thì app về cuối "Tất cả"', () => {
    expect(emptyFolder(places, 'w')).toEqual({ a: at(0), b: at(1), c: at(2), d: at(3) })
  })
})
