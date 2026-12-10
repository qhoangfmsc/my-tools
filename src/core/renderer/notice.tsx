import { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import type { NoticeWindowApi } from '../shared/notice-window'
import { useNotices } from './notice/notices'
import { NoticeStack } from './notice/NoticeStack'
import './styles/notice-window.css'

declare global {
  interface Window {
    noticeWindow: NoticeWindowApi
  }
}

/** The corner-of-screen notice window: the same cards as inside the app, floating over other apps. */
function Corner() {
  const count = useNotices((s) => s.shown.length)
  // Only "empty" after cards were shown: the first render (before any notice) must not hide the window being opened.
  const shown = useRef(false)
  useEffect(() => {
    window.noticeWindow.onNotice((notice) => {
      useNotices.getState().push([{ title: notice.title, body: notice.body, open: () => window.noticeWindow.open(notice.id) }], notice.chime)
    })
  }, [])
  useEffect(() => {
    if (count > 0) shown.current = true
    else if (shown.current) {
      window.noticeWindow.hover(false)
      window.noticeWindow.empty()
    }
  }, [count])
  return (
    <div onMouseEnter={() => window.noticeWindow.hover(true)} onMouseLeave={() => window.noticeWindow.hover(false)}>
      <NoticeStack className="p-3" />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Corner />)
