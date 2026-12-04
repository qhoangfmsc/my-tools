import type { ReactNode } from 'react'
import { Tooltip } from '../../../../../core/renderer/components/ui/Tooltip'

const short = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })
const day = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

/**
 * Chân tin nhắn, giống nhau ở cả hai bên: giờ gửi bên trái (rê chuột để xem đủ ngày giờ),
 * các nút thao tác bên phải.
 */
export function MessageFooter({ at, children }: { at: string; children?: ReactNode }) {
  const date = new Date(at)
  return (
    <div className="msg-foot">
      <Tooltip align="left" tip={{ title: day.format(date), hint: clock.format(date) }}>
        <time dateTime={at} tabIndex={0} className="cursor-default text-[10px] text-neutral-400 hover:text-neutral-700">{short.format(date)}</time>
      </Tooltip>
      {children && <span className="flex items-center">{children}</span>}
    </div>
  )
}
