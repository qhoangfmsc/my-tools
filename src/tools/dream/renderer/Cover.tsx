import { useEffect, useState } from 'react'
import defaultCover from './assets/default-cover.jpg'
import { reportError } from '../../../core/renderer/store'
import { api } from './api'

const cache = new Map<string, string>()

/** The story's cover image; if none, the default cover (Globe reading a ghost story). */
export function Cover({ id, className = 'size-12' }: { id?: string; className?: string }) {
  const [source, setSource] = useState(id ? (cache.get(id) ?? '') : '')
  useEffect(() => {
    if (!id) return setSource('')
    const hit = cache.get(id)
    if (hit) return setSource(hit)
    let live = true
    api.images.read(id).then((data) => {
      const url = `data:image/jpeg;base64,${data}`
      cache.set(id, url)
      if (live) setSource(url)
    }, reportError)
    return () => {
      live = false
    }
  }, [id])
  return <img src={source || defaultCover} alt="" className={`shrink-0 rounded-xl bg-white object-cover ${className}`} />
}
