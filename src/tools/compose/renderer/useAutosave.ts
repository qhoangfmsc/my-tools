import { useCallback, useEffect, useRef, useState } from 'react'
import type { SongPatch } from '../shared/types'
import { cleanHtml } from './sanitize'
import { useCompose } from './store'

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

/**
 * Autosaves the song being composed: batches changes, saves 0.7 seconds after typing stops, saves again when leaving the window or the song.
 * Saves queue up one after another so an old version never overwrites a new one.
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
        // Kept so the next save (or the Retry button) sends it again, except for parts that have a newer edit.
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

  /** Drops the unsaved part, used when the song is about to be deleted. */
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
