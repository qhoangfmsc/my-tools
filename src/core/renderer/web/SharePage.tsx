import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Lost } from './Lost'
import { Shell } from './Shell'
import { shareViews } from '../../../tools/web'
import type { LanShareInfo } from '../../shared/lan'

/** Máy chủ làm mới số liệu chừng này một lần (và ngay khi quay lại trang) để khách thấy cây lớn lên. */
const REFRESH_MS = 8000

interface Loaded {
  share: LanShareInfo
  view: unknown
}

/** Trang chia sẻ chung: lấy dữ liệu và gửi việc cho máy chủ, phần hiển thị giao cho giao diện riêng của mini app. */
export function SharePage({ id, device, onLost }: { id: string; device: string; onLost: () => void }) {
  const [data, setData] = useState<Loaded | null>(null)
  const [problem, setProblem] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/share/${id}?device=${device}`, { cache: 'no-store' })
      // Chưa đăng ký tên hoặc bị chặn: quay lại bước vào phòng để biết rõ là gì.
      if (res.status === 401 || res.status === 403) return onLost()
      if (res.status === 409) return setProblem(((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? 'Không mở được mục này.')
      if (res.status === 404) return setProblem('Mục chia sẻ này không còn nữa. Chủ phòng có thể đã dừng chia sẻ.')
      if (res.status === 503) return setProblem('Mini app này chưa sẵn sàng trên máy chủ. Thử lại sau nhé.')
      if (!res.ok) return
      setData((await res.json()) as Loaded)
      setProblem('')
    } catch {
      // Mất mạng chốc lát: giữ số liệu cũ, lần sau thử lại.
    }
  }, [id, device, onLost])

  useEffect(() => {
    void load()
    const timer = setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_MS)
    const wake = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', wake)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [load])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(timer)
  }, [message])

  const act = useCallback(async (action: unknown): Promise<boolean> => {
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch(`/api/share/${id}/act`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device, action }) })
      if (res.status === 401 || res.status === 403) {
        onLost()
        return false
      }
      const body = (await res.json().catch(() => null)) as (Loaded & { message?: string }) | null
      if (res.ok && body) {
        setData(body)
        return true
      }
      setMessage(res.status === 409 && body?.message ? body.message : 'Chưa làm được, thử lại sau nhé.')
      // Lý do thường là số liệu đã cũ (đang phải chờ…): lấy lại cho đúng.
      void load()
    } catch {
      setMessage('Mất kết nối với máy chủ.')
    } finally {
      setBusy(false)
    }
    return false
  }, [id, device, onLost, load])

  const entry = data ? shareViews[data.share.kind] : undefined
  const View = entry?.View
  const readFile = useCallback(async (fileId: string) => {
    const res = await fetch(`/api/share/${id}/file/${fileId}?device=${device}`)
    if (!res.ok) throw new Error('Không tải được file')
    return new Uint8Array(await res.arrayBuffer())
  }, [id, device])

  // Sau mọi hook: mục đã dừng chia sẻ thì hiện trang nhẹ nhàng thay vì báo lỗi.
  if (problem) return <Lost title="Ơ, mục này đi đâu mất rồi">{problem}</Lost>
  if (data && View && entry?.immersive) return <View title={data.share.title} view={data.view} busy={busy} message={message} act={act} readFile={readFile} />

  return (
    <Shell>
      <header className="flex items-center gap-2 border-b border-black/5 bg-petal px-3.5 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <a href="/" aria-label="Về phòng chat" className="grid size-9 place-items-center rounded-full text-brand active:bg-blush"><ArrowLeft size={20} /></a>
        <b className="min-w-0 flex-1 truncate">{data?.share.title ?? 'Our Globe'}</b>
      </header>
      <main className="flex flex-1 flex-col gap-3 p-3.5">
        {problem && <p className="m-auto max-w-80 text-center text-neutral-500" role="alert">{problem}</p>}
        {!problem && !data && <p className="m-auto text-neutral-500">Đang mở…</p>}
        {data && !View && <p className="m-auto max-w-80 text-center text-neutral-500">Thiết bị này chưa mở được loại chia sẻ “{data.share.kind}”.</p>}
        {data && View && <View title={data.share.title} view={data.view} busy={busy} message={message} act={act} readFile={readFile} />}
        {message && <p className="sticky bottom-3 rounded-2xl bg-amber-50 px-3 py-2.5 text-center text-[14px] text-amber-800 shadow-sm" role="alert">{message}</p>}
      </main>
    </Shell>
  )
}
