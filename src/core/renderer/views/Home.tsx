import { ChevronRight, LoaderCircle } from 'lucide-react'
import { rendererTools } from '../../../tools/renderer'
import { AppHeader } from '../components/AppHeader'
import { useCore } from '../store'

const BUSY = { recording: ['Đang ghi', 'bg-red-500'], processing: ['Đang xử lý', 'bg-sky-500'] } as const

export function Home() {
  const { activity, opening, openTool } = useCore()
  return (
    <>
      <AppHeader title="Clove Help" />
      <div className="sheet scroll mx-auto w-full max-w-[920px]">
        <h1>Chào Sếp,</h1>
        <p className="mt-0.5 text-[12px] text-neutral-500">Clove có thể giúp gì cho Sếp ạ?</p>
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2">
          {rendererTools.map(({ info, icon }) => {
            const state = activity[info.id]
            const busy = state && state !== 'idle' ? BUSY[state] : null
            return (
              <li key={info.id}>
                <button type="button" disabled={opening !== null} onClick={() => openTool(info.id)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-petal p-3 text-left transition hover:bg-blush disabled:cursor-default">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white shadow-sm"><img src={icon} width={34} height={34} alt="" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{info.name}</span>
                    <span className="block text-[11px] leading-snug text-neutral-500">{info.description}</span>
                    {busy && (
                      <span className="mt-1 flex items-center gap-1.5 text-[11px] font-medium">
                        <span className={`size-1.5 animate-pulse rounded-full ${busy[1]}`} />{busy[0]}
                      </span>
                    )}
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
