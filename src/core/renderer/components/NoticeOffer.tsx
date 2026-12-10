import { BellRing } from 'lucide-react'
import { useState } from 'react'
import { useCore } from '../store'
import { Popup } from './ui/Popup'

/**
 * Opening a mini app that sends notifications while device notifications are off: offers to turn them on
 * (goes to the general settings). Once they are on, it never shows again.
 */
export function NoticeOffer({ name, notices }: { name: string; notices: string }) {
  const on = useCore((s) => s.settings.deviceNotices)
  const go = useCore((s) => s.go)
  const [closed, setClosed] = useState(false)
  if (on || closed) return null
  return (
    <Popup title="Bật thông báo trên máy?" onClose={() => setClosed(true)}>
      <div className="space-y-3 text-[13px]">
        <p className="flex gap-2.5"><BellRing size={18} className="mt-0.5 shrink-0 text-brand" /><span><b>{name}</b> có thông báo: {notices}. Trong Our Globe bạn luôn thấy thông báo; bật thông báo trên máy để nhận cả khi đang dùng app khác.</span></p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-soft" onClick={() => setClosed(true)}>Để sau</button>
          <button type="button" className="btn" onClick={() => go({ name: 'settings' })}>Vào cài đặt để bật</button>
        </div>
      </div>
    </Popup>
  )
}
