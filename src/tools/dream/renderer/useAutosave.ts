import { useEffect, useRef, useState } from 'react'

/** Ô chữ tự lưu khi ngừng gõ và lưu nốt khi rời màn. Trả về [chữ, đổi chữ, lưu ngay]. */
export function useAutosave(initial: string, write: (value: string) => Promise<unknown>) {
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
