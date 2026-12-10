import { Notification } from 'electron'
import type { CoreEvent } from '../shared/types'
import { NoticeWindow } from './windows/notice-window'

/** Where a device notification ended up: the system's notification centre, or Our Globe's own corner card. */
export type NoticeRoute = 'system' | 'corner'

/**
 * Device notifications (shown over other apps). It tries the system notification first; if the system refuses
 * (macOS does so for apps without an Apple developer signature) it remembers that and uses the corner-of-screen card window.
 */
export function createDesktopNotifier(emit: (event: CoreEvent) => void) {
  const corner = new NoticeWindow()
  // Keep a reference to the notification, otherwise it is collected before it can be clicked.
  const live = new Set<Notification>()
  let refused = false

  function notify(message: { title: string; body: string }, { chime, onClick }: { chime: boolean; onClick: () => void }): Promise<NoticeRoute> {
    if (refused || !Notification.isSupported()) {
      corner.show({ ...message, chime }, onClick)
      return Promise.resolve('corner')
    }
    return new Promise((resolve) => {
      // The app plays its own sound, so the system one is muted.
      const notice = new Notification({ ...message, silent: chime })
      live.add(notice)
      notice.on('show', () => {
        if (chime) emit({ type: 'chime' })
        resolve('system')
      })
      notice.on('failed', () => {
        live.delete(notice)
        refused = true
        corner.show({ ...message, chime }, onClick)
        resolve('corner')
      })
      notice.on('click', () => {
        live.delete(notice)
        onClick()
      })
      notice.on('close', () => live.delete(notice))
      notice.show()
    })
  }

  return { notify, dispose: () => corner.dispose() }
}
