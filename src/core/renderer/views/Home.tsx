import { LoaderCircle, Lock, Star } from 'lucide-react'
import { ROOT } from '../../shared/arrange'
import { AppHeader } from '../components/AppHeader'
import { useAppLayout } from '../components/AppLayout'
import { useCore } from '../store'

const BUSY = { recording: ['Đang ghi', 'bg-red-500'], processing: ['Đang xử lý', 'bg-sky-500'] } as const

export function Home() {
  const { activity, opening, openTool, settings, lock } = useCore()
  const containers = useAppLayout().containers.filter((c) => c.cells.size > 0)
  return (
    <>
      <AppHeader title="Clove Help" />
      <div className="sheet scroll @container mx-auto w-full max-w-[920px]">
        <h1>Chào Sếp,</h1>
        <p className="mt-0.5 text-[12px] text-neutral-500">Clove có thể giúp gì cho Sếp ạ?</p>
        {containers.map(({ id: folder, name, cells }) => (
          <section key={folder} className="mt-4">
            {/* Chưa có thư mục nào thì không cần tên "Tất cả". */}
            {(folder !== ROOT || containers.length > 1) && <h2 className="mb-1.5">{name}</h2>}
            <ul className="grid auto-rows-[92px] grid-cols-3 gap-2">
              {Array.from({ length: Math.max(...cells.keys()) + 1 }, (_, cell) => {
                const app = cells.get(cell)
                // Ô người dùng chừa trống.
                if (!app) return <li key={cell} aria-hidden />
                const { info, icon } = app
                const state = activity[info.id]
                const busy = state && state !== 'idle' ? BUSY[state] : null
                return (
                  <li key={cell} className="min-w-0">
                    {/* Khung hẹp: icon trên tên. Đủ rộng: nằm ngang và có thêm mô tả. */}
                    <button type="button" disabled={opening !== null} onClick={() => openTool(info.id)} title={info.description}
                      className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] bg-petal p-2 text-center transition hover:bg-blush disabled:cursor-default @2xl:flex-row @2xl:gap-3 @2xl:p-3 @2xl:text-left">
                      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white shadow-sm">
                        {opening === info.id ? <LoaderCircle size={20} className="animate-spin text-brand" /> : <img src={icon} width={30} height={30} alt="" />}
                      </span>
                      <span className="w-full min-w-0 @2xl:flex-1">
                        <span className="block truncate text-[12px] font-semibold @2xl:text-[13px]">{info.name}</span>
                        {/* Luôn chiếm đúng hai dòng; dài hơn thì cắt bằng "…". */}
                        <span className="hidden h-[2lh] text-[11px] leading-snug text-neutral-500 @2xl:line-clamp-2">{info.description}</span>
                      </span>
                      <span className="absolute top-2 right-2 flex items-center gap-1">
                        {busy && <span role="img" aria-label={busy[0]} title={busy[0]} className={`size-2 animate-pulse rounded-full ${busy[1]}`} />}
                        {settings.starredTools.includes(info.id) && <Star size={12} fill="currentColor" aria-label="Đã đánh sao" className="text-amber-500" />}
                        {info.id in lock.tools && <Lock size={12} aria-label="Có khoá" className="text-neutral-400" />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
