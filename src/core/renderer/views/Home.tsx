import { LoaderCircle, Lock, Star } from 'lucide-react'
import { useEffect } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { ROOT } from '../../shared/arrange'
import { AppHeader } from '../components/AppHeader'
import { useAppLayout } from '../components/AppLayout'
import { Scenery } from '../components/Scenery'
import { pickPlaces } from '../places'
import { useCore } from '../store'

const BUSY = { recording: ['Đang ghi', 'bg-red-500'], processing: ['Đang xử lý', 'bg-sky-500'] } as const

export function Home() {
  const { activity, opening, openTool, settings, lock } = useCore()
  // Every return to the home page is a new trip: reset the land names for the flight screen.
  useEffect(() => useCore.setState({ places: pickPlaces(rendererTools.map((t) => t.info.id)) }), [])
  const containers = useAppLayout().containers.filter((c) => c.apps.length > 0)
  return (
    <>
      <AppHeader title="Our Globe" />
      <div className="sheet scroll @container mx-auto w-full max-w-[920px]">
        <Scenery />
        {containers.map(({ id: folder, name, apps }) => (
          <section key={folder} className="mt-4">
            {/* With no folder yet there is no need for the "All" name. */}
            {(folder !== ROOT || containers.length > 1) && <h2 className="mb-1.5">{name}</h2>}
            <ul className="grid auto-rows-[92px] grid-cols-3 gap-2">
              {apps.map(({ info, icon }) => {
                const state = activity[info.id]
                const busy = state && state !== 'idle' ? BUSY[state] : null
                return (
                  <li key={info.id} className="min-w-0">
                    {/* Narrow frame: icon above the name. Wide enough: horizontal with an extra description. */}
                    <button type="button" disabled={opening !== null} onClick={() => openTool(info.id)} title={info.description}
                      className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] bg-petal p-2 text-center transition hover:bg-blush disabled:cursor-default @2xl:flex-row @2xl:gap-3 @2xl:p-3 @2xl:text-left">
                      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white shadow-sm">
                        {opening === info.id ? <LoaderCircle size={20} className="animate-spin text-brand" /> : <img src={icon} width={30} height={30} alt="" />}
                      </span>
                      <span className="w-full min-w-0 @2xl:flex-1">
                        <span className="block truncate text-[12px] font-semibold @2xl:text-[13px]">{info.name}</span>
                        {/* Always takes exactly two lines; longer is cut with "…". */}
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
