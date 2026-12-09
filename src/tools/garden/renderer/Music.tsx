/** Background music: plays the whole list in turn (or loops a chosen track) while on the garden screen; hiding the window or switching mini app stops it. */
import { useEffect } from 'react'
import { core } from '../../../core/renderer/api'
import { useGarden } from './store'

// Not embedded straight into the code (`no-inline`): the page's security policy blocks data: audio.
const files = import.meta.glob<string>('./assets/music/*.{mp3,m4a,ogg,wav}', { eager: true, query: '?url&no-inline', import: 'default' })

export const TRACKS = Object.entries(files).map(([path, url]) => ({ name: path.split('/').at(-1)!.replace(/\.\w+$/, ''), url }))

export function Music() {
  const { music, track } = useGarden((s) => s.options)
  useEffect(() => {
    if (!music || !TRACKS.length) return
    const chosen = TRACKS.findIndex((t) => t.name === track)
    let at = Math.max(chosen, 0)
    const audio = new Audio(TRACKS[at]!.url)
    // Choosing one track, or having only one, loops in place; otherwise at the end of a track go to the next.
    audio.loop = chosen >= 0 || TRACKS.length === 1
    audio.volume = useGarden.getState().options.volume
    const play = () => void audio.play().catch((error) => console.error('Could not play the background music', error))
    play()
    audio.onended = () => {
      at = (at + 1) % TRACKS.length
      audio.src = TRACKS[at]!.url
      play()
    }
    const offWindow = core.onEvent((event) => {
      if (event.type !== 'window') return
      if (!event.shown) audio.pause()
      else if (audio.paused) play()
    })
    // Dragging the volume bar changes it immediately, without replaying from the start.
    const offVolume = useGarden.subscribe((state) => (audio.volume = state.options.volume))
    return () => {
      offWindow()
      offVolume()
      audio.onended = null
      audio.pause()
      audio.removeAttribute('src')
    }
  }, [music, track])
  return null
}
