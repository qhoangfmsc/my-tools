import { useEffect } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { isLocked } from '../../shared/lock'
import { core } from '../api'
import { useCore } from '../store'
import { AppHeader } from './AppHeader'
import { LockScreen } from './LockForms'
import { NoticeOffer } from './NoticeOffer'

const TOUCH_EVERY_MS = 3000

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

  // While there is activity the session keeps being extended.
  useEffect(() => {
    if (!protectedTool || locked) return
    let last = 0
    const touch = () => {
      if (Date.now() - last < TOUCH_EVERY_MS) return
      last = Date.now()
      void core.lock.touch(id)
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, touch, true))
    return () => events.forEach((e) => window.removeEventListener(e, touch, true))
  }, [id, protectedTool, locked])

  return (
    <>
      {locked && (
        <>
          <AppHeader title={name} />
          <LockScreen id={id} name={name} />
        </>
      )}
      {Tool && <div className={locked ? 'hidden' : 'contents'}><Tool /></div>}
      {Tool && !locked && info?.notices && <NoticeOffer name={name} notices={info.notices} />}
    </>
  )
}
