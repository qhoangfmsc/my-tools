import { describe, expect, it } from 'vitest'
import { arrange, moveWithinGroup } from '../src/core/shared/arrange'

const run = (order: string[], starred: string[]) => arrange(['a', 'b', 'c'], (x) => x, order, starred).join('')

describe('thứ tự tool ở màn chào', () => {
  it('chưa chọn gì thì giữ thứ tự đăng ký', () => expect(run([], [])).toBe('abc'))
  it('theo thứ tự đã chọn, tool mới xếp cuối, mã đã bị gỡ thì bỏ qua', () => expect(run(['x', 'c', 'a'], [])).toBe('cab'))
  it('tool đánh sao đứng trước, trong nhóm vẫn giữ thứ tự đã chọn', () => {
    expect(run(['c', 'b', 'a'], ['a'])).toBe('acb')
    expect(run(['c', 'b', 'a'], ['a', 'b'])).toBe('bac')
  })
})

describe('kéo thả', () => {
  const move = (from: string, to: string, starred: string[] = []) => moveWithinGroup(['a', 'b', 'c'], from, to, starred).join('')
  it('kéo xuống và kéo lên đều tới đúng chỗ đích', () => {
    expect(move('a', 'c')).toBe('bca')
    expect(move('c', 'a')).toBe('cab')
  })
  it('không đổi chỗ giữa nhóm có sao và không sao', () => expect(move('c', 'a', ['a'])).toBe('abc'))
})
