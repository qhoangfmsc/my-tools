import { useCallback, useEffect, useRef, useState } from 'react'
import type { SongPatch } from '../shared/types'
import { cleanHtml } from './sanitize'
import { useCompose } from './store'

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

/**
 * Tự lưu bài đang soạn: gom thay đổi, lưu sau 0,7 giây ngừng gõ, lưu tiếp khi rời cửa sổ hoặc rời bài.
 * Các lần lưu nối đuôi nhau nên không bao giờ ghi đè bản mới bằng bản cũ.
 */
export function useAutosave(id: string) {
  const [state, setState] = useState<SaveState>('idle')
  const pending = useRef<SongPatch>({})
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const chain = useRef<Promise<void>>(Promise.resolve())

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    if (!Object.keys(pending.current).length) return chain.current
    const patch = pending.current
    pending.current = {}
    if (patch.content !== undefined) patch.content = cleanHtml(patch.content)
    setState('saving')
    chain.current = chain.current.then(async () => {
      if (await useCompose.getState().save(id, patch)) setState(Object.keys(pending.current).length ? 'dirty' : 'saved')
      else {
        // Giữ lại để lần lưu sau (hoặc nút Thử lại) gửi lại, trừ phần đã có bản sửa mới hơn.
        pending.current = { ...patch, ...pending.current }
        setState('error')
      }
    })
    return chain.current
  }, [id])

  const schedule = useCallback((patch: SongPatch) => {
    pending.current = { ...pending.current, ...patch }
    setState('dirty')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), 700)
  }, [flush])

  /** Bỏ phần chưa lưu, dùng khi bài sắp bị xóa. */
  const discard = useCallback(() => {
    clearTimeout(timer.current)
    pending.current = {}
  }, [])

  useEffect(() => {
    const out = () => void flush()
    window.addEventListener('blur', out)
    return () => {
      window.removeEventListener('blur', out)
      void flush()
    }
  }, [flush])

  return { state, schedule, flush, discard }
}
