import { useEffect, useRef, useState } from 'react'

/** A text box that autosaves when typing stops and saves the last bit when leaving the screen. Returns [text, change text, save now]. */
export function useSavedText(initial: string, write: (value: string) => Promise<unknown>) {
  const [value, setValue] = useState(initial)
  const saved = useRef(initial)
  const latest = useRef(value)
  latest.current = value
  const save = async () => {
    if (latest.current === saved.current) return
    saved.current = latest.current
    await write(latest.current)
  }
  useEffect(() => {
    const timer = setTimeout(() => void save(), 600)
    return () => clearTimeout(timer)
  }, [value])
  useEffect(() => () => void save(), [])
  return [value, setValue, save] as const
}
