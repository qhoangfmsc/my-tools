import { describe, expect, it } from 'vitest'
import { emptyFolder, layout, moveApp, ROOT, type Places } from '../src/core/shared/arrange'

const work = [{ id: 'w', name: 'Công việc' }]
const at = (cell: number, folder = ROOT) => ({ folder, cell })

describe('layout', () => {
  it('apps not yet arranged are appended to the end of "All"', () => {
    expect(layout(['a', 'b', 'c'], { b: at(0) }, [])).toEqual({ a: at(1), b: at(0), c: at(2) })
  })

  it('no empty slots: the saved order is packed together', () => {
    expect(layout(['a', 'b'], { a: at(7), b: at(3) }, [])).toEqual({ a: at(1), b: at(0) })
  })

  it('when a folder no longer exists its apps go back to "All"', () => {
    expect(layout(['a', 'b'], { a: at(0, 'mat'), b: at(4, 'w') }, work)).toEqual({ a: at(0), b: at(0, 'w') })
  })

  const places: Places = { a: at(0), b: at(1), c: at(2), d: at(0, 'w') }

  it('dragging forward or backward both land exactly where dropped', () => {
    expect(moveApp(places, 'a', ROOT, 2)).toEqual({ b: at(0), c: at(1), a: at(2), d: at(0, 'w') })
    expect(moveApp(places, 'c', ROOT, 0)).toEqual({ c: at(0), a: at(1), b: at(2), d: at(0, 'w') })
  })

  it('moving to another folder repacks both folders', () => {
    expect(moveApp(places, 'a', 'w', 0)).toEqual({ a: at(0, 'w'), d: at(1, 'w'), b: at(0), c: at(1) })
  })

  it('deleting a folder sends its apps to the end of "All"', () => {
    expect(emptyFolder(places, 'w')).toEqual({ a: at(0), b: at(1), c: at(2), d: at(3) })
  })
})
