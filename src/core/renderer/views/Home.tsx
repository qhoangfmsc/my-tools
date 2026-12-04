import { ChevronRight, LoaderCircle, Lock, Star } from 'lucide-react'
import { AppHeader } from '../components/AppHeader'
import { useArrangedTools } from '../components/ToolArrangement'
import { useCore } from '../store'

const BUSY = { recording: ['Đang ghi', 'bg-red-500'], processing: ['Đang xử lý', 'bg-sky-500'] } as const

export function Home() {
  const { activity, opening, openTool, settings, lock } = useCore()
  const tools = useArrangedTools()
  return (
    <>
      <AppHeader title="Clove Help" />
      <div className="sheet scroll mx-auto w-full max-w-[920px]">
        <h1>Chào Sếp,</h1>
        <p className="mt-0.5 text-[12px] text-neutral-500">Clove có thể giúp gì cho Sếp ạ?</p>
        <ul className="mt-4 grid auto-rows-fr grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2">
          {tools.map(({ info, icon }) => {
            const state = activity[info.id]
            const busy = state && state !== 'idle' ? BUSY[state] : null
            return (
              <li key={info.id}>
                <button type="button" disabled={opening !== null} onClick={() => openTool(info.id)}
                  title={info.description}
                  className="flex h-[84px] w-full cursor-pointer items-center gap-3 rounded-[20px] bg-petal p-3 text-left transition hover:bg-blush disabled:cursor-default">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm"><img src={icon} width={34} height={34} alt="" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-semibold">{info.name}</span>
                      {settings.starredTools.includes(info.id) && <Star size={12} fill="currentColor" aria-label="Đã đánh sao" className="shrink-0 text-amber-500" />}
                      {info.id in lock.tools && <Lock size={12} aria-label="Có khoá" className="shrink-0 text-neutral-400" />}
                      {busy && (
                        <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium">
                          <span className={`size-1.5 animate-pulse rounded-full ${busy[1]}`} />{busy[0]}
                        </span>
                      )}
                    </span>
                    {/* Luôn chiếm đúng hai dòng; dài hơn thì cắt bằng "…". */}
                    <span className="line-clamp-2 h-[2lh] text-[11px] leading-snug text-neutral-500">{info.description}</span>
                  </span>
                  {opening === info.id ? <LoaderCircle size={16} className="shrink-0 animate-spin text-brand" /> : <ChevronRight size={16} className="shrink-0 text-neutral-400" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
