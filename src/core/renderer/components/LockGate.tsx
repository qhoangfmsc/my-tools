import { useEffect } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { isLocked } from '../../shared/lock'
import { core } from '../api'
import { useCore } from '../store'
import { AppHeader } from './AppHeader'
import { UnlockPopup } from './LockForms'
import { NoticeOffer } from './NoticeOffer'

const TOUCH_EVERY_MS = 3000

const touched = new Map<string, number>()

/** The user is using what `id` locks: its time without use starts over. Cheap to call on every movement. */
export function keepAlive(id: string) {
  if (Date.now() - (touched.get(id) ?? 0) < TOUCH_EVERY_MS) return
  touched.set(id, Date.now())
  void core.lock.touch(id)
}

/** Watching or listening to something in the page is use too, though nothing is pressed. */
const watching = () => [...document.querySelectorAll<HTMLMediaElement>('audio, video')].some((media) => !media.paused)

/** While there is activity the open session keeps being extended. */
export function useKeepSession(id: string, on: boolean) {
  useEffect(() => {
    if (!on) return
    const touch = () => keepAlive(id)
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, touch, true))
    const media = setInterval(() => watching() && touch(), TOUCH_EVERY_MS)
    return () => {
      clearInterval(media)
      events.forEach((e) => window.removeEventListener(e, touch, true))
    }
  }, [id, on])
}

/**
 * A tool's screen. When locked the tool UI is only hidden, not removed,
 * so half-typed text and running work stay intact.
 */
export function ToolScreen({ id }: { id: string }) {
  const Tool = useCore((s) => s.modules[id]?.Screen)
  const locked = useCore((s) => isLocked(s.lock, id))
  const protectedTool = useCore((s) => id in s.lock.tools)
  const info = rendererTools.find((t) => t.info.id === id)?.info
  const name = info?.name ?? id

  // Leaving the tool: a "every time it opens" session ends.
  useEffect(() => () => void core.lock.leave(id).then((lock) => useCore.setState({ lock })), [id])

  useKeepSession(id, protectedTool && !locked)

  return (
    <>
      {locked && (
        <>
          <AppHeader title={name} />
          <div className="sheet mx-auto w-full max-w-[920px]" />
          <UnlockPopup id={id} onClose={() => useCore.getState().back()} />
        </>
      )}
      {Tool && <div className={locked ? 'hidden' : 'contents'}><Tool /></div>}
      {Tool && !locked && info?.notices && <NoticeOffer name={name} notices={info.notices} />}
    </>
  )
}
