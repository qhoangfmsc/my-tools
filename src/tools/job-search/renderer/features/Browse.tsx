import { Globe } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { Popup } from '../../../../core/renderer/components/ui/Popup'
import { reportError } from '../../../../core/renderer/store'
import { SITES, sourceLabel, type SiteId } from '../../shared/posts'
import { api } from '../api'
import { useJobSearch } from '../store'

/** Opening a site by hand in the app's own window; LinkedIn asks about signing in first. */
export function Browse({ keyword }: { keyword: string }) {
  const s = useJobSearch()
  const [asking, setAsking] = useState(false)
  const open = async (site: SiteId) => {
    try {
      if (site === 'linkedin' && !(await api.browser.signedIn(site))) return setAsking(true)
      await s.browse(site, keyword, false)
    } catch (error) {
      reportError(error)
    }
  }
  const signIn = (yes: boolean) => {
    setAsking(false)
    void s.browse('linkedin', keyword, yes)
  }
  const news = s.browsing
  return (
    <>
      <p className="text-neutral-500">Muốn lấy thêm ngay: mở trang bên dưới, job đang hiện trên trang sẽ vào danh sách.</p>
      <div className="flex flex-wrap items-center gap-2">
        {SITES.map((site) => <Action soft key={site.id} icon={Globe} busy={s.pending[`browse:${site.id}`]} onClick={() => void open(site.id)}>{site.label}</Action>)}
      </div>
      {news && (
        <p className={`font-medium ${news.failed || news.loginNeeded ? 'text-rose-600' : 'text-leaf'}`}>
          {news.failed ? `Không mở được ${sourceLabel(news.site)}, hãy kiểm tra mạng rồi bấm lại.`
            : news.loginNeeded ? 'LinkedIn cần đăng nhập: đăng nhập trong cửa sổ vừa mở, app sẽ lấy job sau đó.'
              : news.closed && !news.added && !news.updated ? `Chưa lấy được job nào từ ${sourceLabel(news.site)}. Mở lại và đợi trang hiện danh sách; vẫn không có thì báo Claude sửa cách đọc.`
                : `${sourceLabel(news.site)}: đã thêm ${news.added} job${news.updated ? `, bổ sung ${news.updated} job` : ''}`}
        </p>
      )}
      {asking && (
        <Popup title="Đăng nhập LinkedIn?" onClose={() => setAsking(false)}>
          <div className="space-y-3 text-[13px]">
            <p>Đăng nhập thì thấy đủ job và chi tiết hơn. Mật khẩu nhập thẳng trên trang LinkedIn, phiên đăng nhập lưu trên máy này.</p>
            <p className="text-[12px] text-neutral-500">LinkedIn không cho phép công cụ tự lấy dữ liệu; lướt vừa phải để tránh tài khoản bị hạn chế.</p>
            <div className="flex flex-wrap gap-2">
              <Action onClick={() => signIn(true)}>Đăng nhập</Action>
              <Action soft onClick={() => signIn(false)}>Xem không đăng nhập</Action>
            </div>
          </div>
        </Popup>
      )}
    </>
  )
}
