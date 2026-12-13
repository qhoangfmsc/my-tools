import { KeyRound, Mail } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { Popup } from '../../../../core/renderer/components/ui/Popup'
import { formatStamp } from '../../../../core/shared/text'
import { api } from '../api'
import { useJobSearch } from '../store'

const Link = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="text-brand underline" href={href} target="_blank" rel="noreferrer">{children}</a>
)

const Step = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => (
  <li className="flex gap-2.5 rounded-2xl bg-petal p-3">
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">{n}</span>
    <div className="min-w-0 flex-1 space-y-1"><b className="block">{title}</b>{children}</div>
  </li>
)

/** Signing in waits for the browser; this is the way out when the user changes their mind there. */
const Waiting = () => (
  <p className="text-neutral-500">
    Đang chờ bạn đăng nhập trên trình duyệt… <button type="button" className="cursor-pointer text-brand underline" onClick={() => void api.mail.cancel()}>Huỷ</button>
  </p>
)

/** The things to do once, in order. */
function Guide({ done }: { done: () => void }) {
  const s = useJobSearch()
  const [id, setId] = useState('')
  const [secret, setSecret] = useState('')
  const typed = !!(id.trim() && secret.trim())
  const connect = async () => {
    if (await s.connectMail(typed ? { id, secret } : null)) done()
  }
  return (
    <ol className="space-y-2">
      <Step n={1} title="Bật email việc làm trên 3 trang (gửi về Gmail của bạn)">
        <p><Link href="https://itviec.com">ITviec</Link>: đăng nhập → mục đăng ký nhận việc làm qua email (Email Subscription / Job Robot) → nhập kỹ năng, thành phố → tạo.</p>
        <p><Link href="https://www.topcv.vn">TopCV</Link>: đăng nhập → Cài đặt gợi ý việc làm / thông báo email → chọn vị trí mong muốn và bật nhận email.</p>
        <p><Link href="https://www.linkedin.com/jobs/">LinkedIn</Link>: tìm theo từ khoá → bật công tắc “Set alert” → chọn gửi qua email, hằng ngày.</p>
      </Step>
      <Step n={2} title="Tạo chìa khoá chỉ đọc trên Google Cloud (miễn phí)">
        <p>Đăng nhập đúng Gmail nhận job ở mọi trang dưới đây.</p>
        <p>a. <Link href="https://console.cloud.google.com/projectcreate">Tạo project</Link>, đặt tên “Our World”.</p>
        <p>b. <Link href="https://console.cloud.google.com/apis/library/gmail.googleapis.com">Bật Gmail API</Link> cho project đó (Enable).</p>
        <p>c. <Link href="https://console.cloud.google.com/auth/overview">Google Auth Platform</Link> → Get started. Audience chọn <b>Personal</b> nếu có. Không có thì chọn <b>External</b>, rồi vào mục Audience bấm <b>Publish app</b> (để ở Testing thì 7 ngày phải đăng nhập lại).</p>
        <p>d. Mục <Link href="https://console.cloud.google.com/auth/clients">Clients</Link> → Create client → <b>Desktop app</b> → copy Client ID và Client secret.</p>
      </Step>
      <Step n={3} title="Đăng nhập Google">
        <input aria-label="Client ID" className="field w-full" placeholder={s.mail.hasClient ? 'Client ID (đã lưu)' : 'Client ID'} value={id} onChange={(e) => setId(e.target.value)} />
        <input aria-label="Client secret" type="password" className="field w-full" placeholder={s.mail.hasClient ? 'Client secret (đã lưu)' : 'Client secret'} value={secret} onChange={(e) => setSecret(e.target.value)} />
        <Action icon={KeyRound} busy={s.pending.mail} disabled={!typed && !s.mail.hasClient} onClick={connect}>Đăng nhập Google</Action>
        {s.pending.mail && <Waiting />}
        <p className="text-[11px] text-neutral-500">Google chỉ cấp quyền <b>xem thư</b>: app không gửi, sửa hay xoá được. Nếu Google cảnh báo app chưa xác minh thì đó là app bạn vừa tạo: bấm Advanced để đi tiếp.</p>
        <p className="text-[11px] text-neutral-500">Từng tạo mật khẩu ứng dụng cho Our World? Hãy <Link href="https://myaccount.google.com/apppasswords">xoá nó</Link>, vì mật khẩu đó có toàn quyền.</p>
      </Step>
    </ol>
  )
}

export function MailAuth() {
  const s = useJobSearch()
  const [open, setOpen] = useState(false)
  const { address, checkedAt, rejected, sites } = s.mail
  const connected = address && !rejected
  const unread = Object.values(sites).some((site) => site.emails > 0 && !site.jobs)
  return (
    <div className="space-y-1.5">
      {rejected ? (
        <>
          <p className="text-rose-600">Phiên đăng nhập Google đã hết, hãy đăng nhập lại.</p>
          <Action icon={KeyRound} busy={s.pending.mail} onClick={() => void s.connectMail(null)}>Đăng nhập lại</Action>
          {s.pending.mail && <Waiting />}
        </>
      ) : (
        <Action soft={!!connected} icon={connected ? Mail : KeyRound} onClick={() => setOpen(true)}>
          {connected ? 'Gmail đã kết nối (chỉ đọc)' : 'Kết nối Gmail'}
        </Action>
      )}
      {connected && checkedAt && (
        <p className="text-neutral-500">
          Đọc thư lần cuối {formatStamp(new Date(checkedAt))}.
          {unread && ' Có trang gửi thư mà chưa đọc được job: hãy tải một thư đó về (.eml) gửi Claude để sửa cách đọc.'}
        </p>
      )}
      {open && (
        <Popup title={connected ? 'Gmail nhận job' : 'Kết nối Gmail: 3 bước'} width="max-w-[560px]" onClose={() => setOpen(false)}>
          <div className="space-y-3 text-[13px]">
            {connected ? (
              <>
                <p>Đang đọc email việc làm của <b>{address}</b> mỗi ngày một lần, quyền chỉ đọc.</p>
                <p className="text-neutral-500">Xem hoặc thu hồi quyền ở <Link href="https://myaccount.google.com/permissions">tài khoản Google</Link>.</p>
                <Action soft busy={s.pending.mail} onClick={() => void s.disconnectMail()}>Ngắt kết nối</Action>
              </>
            ) : <Guide done={() => setOpen(false)} />}
          </div>
        </Popup>
      )}
    </div>
  )
}
