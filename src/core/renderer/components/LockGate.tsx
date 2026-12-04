import { useEffect } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { isLocked } from '../../shared/lock'
import { core } from '../api'
import { useCore } from '../store'
import { AppHeader } from './AppHeader'
import { LockScreen } from './LockForms'

const TOUCH_EVERY_MS = 3000

/**
 * Màn của một tool. Khi khoá thì giao diện tool chỉ bị giấu chứ không gỡ,
 * nên chữ đang gõ dở và việc đang chạy vẫn còn nguyên.
 */
export function ToolScreen({ id }: { id: string }) {
  const Tool = useCore((s) => s.modules[id]?.Screen)
  const locked = useCore((s) => isLocked(s.lock, id))
  const protectedTool = useCore((s) => id in s.lock.tools)
  const name = rendererTools.find((t) => t.info.id === id)?.info.name ?? id

  // Rời tool: phiên "mỗi lần mở" kết thúc.
  useEffect(() => () => void core.lock.leave(id).then((lock) => useCore.setState({ lock })), [id])

  // Còn thao tác thì phiên còn được gia hạn.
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
    </>
  )
}
