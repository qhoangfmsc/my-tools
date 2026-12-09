/** Guide to enabling the macOS widget: tick the steps done, and once eligible press one button to install. */
import { useEffect, useState, type ReactNode } from 'react'
import { core } from '../../../../core/renderer/api'
import { reportError, useCore } from '../../../../core/renderer/store'
import type { WidgetSetup } from '../../shared/api'
import { api } from '../api'

/** Intermediate certificate issued by Apple; Xcode does not always install it by itself. */
const G3_URL = 'https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer'

function Step({ done, title, children }: { done?: boolean; title: string; children?: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden>{done ? '✅' : '⬜️'}</span>
      <span className="sr-only">{done ? 'Đã xong:' : 'Chưa xong:'}</span>
      <span>
        <span className="font-semibold">{title}</span>
        {!done && children && <span className="block text-[11px] text-neutral-500">{children}</span>}
      </span>
    </li>
  )
}

export function MacWidgetGuide() {
  const [setup, setSetup] = useState<WidgetSetup | null>(null)
  const updating = useCore((s) => s.update?.state === 'updating')
  const check = () => void api.widget.setup().then(setSetup).catch(reportError)
  useEffect(check, [])
  if (!setup) return null
  const { installed, xcode, certificate } = setup
  const ready = xcode && certificate === 'ok'
  return (
    <details className="mb-2 rounded-2xl bg-white px-3 py-2.5 text-[12px] shadow-sm">
      <summary className="cursor-pointer font-bold">Widget macOS {installed ? '· đã cài' : '· hướng dẫn bật'}</summary>
      <ol className="mt-2 space-y-1.5">
        {!installed && (
          <>
            <Step done={xcode} title="Cài Xcode">Tải từ App Store rồi mở một lần để nó cài xong.</Step>
            <Step done={certificate !== 'missing'} title="Tạo chứng chỉ Apple (miễn phí)">
              Xcode → Settings → Accounts → thêm Apple ID → Manage Certificates → + → Apple Development.
            </Step>
            <Step done={certificate === 'ok'} title="Chứng chỉ trung gian Apple G3">
              Giúp máy tin chứng chỉ vừa tạo. <a href={G3_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand underline">Tải từ apple.com</a>, mở file vừa tải để thêm vào chuỗi khoá “đăng nhập”.
            </Step>
          </>
        )}
        <Step done={installed} title="Cài app kèm widget">App tự đóng, build lại rồi mở, mất vài phút.</Step>
        <Step title="Đưa widget ra desktop">Chuột phải vào desktop → Sửa tiện ích → tìm “Our Globe” → kéo “Vườn cây” ra.</Step>
      </ol>
      <div className="mt-2 flex gap-2">
        {!installed && (
          <button type="button" className="garden-button bg-leaf" disabled={!ready || updating} onClick={() => void core.update.install(true).catch(reportError)}>
            {updating ? 'Đang cài…' : 'Cài widget'}
          </button>
        )}
        <button type="button" className="garden-button bg-slate-400" onClick={check}>Kiểm tra lại</button>
      </div>
      <p className="mt-2 text-[11px] text-neutral-400">Mỗi máy Mac làm một lần. Widget là hình tĩnh; tưới, bón, thu hoạch, gieo ngay trên đó khi Our Globe đang chạy.</p>
    </details>
  )
}
