import { useEffect, useRef, useState } from 'react'
import type { Effect } from '../../shared/types'
import { nextQuestion } from '../places'
import { useCore } from '../store'
import { SCENES } from './effects'
import { GlobeLogo } from './GlobeLogo'

/** Top of the home page: the scene for the chosen effect and the Globe greeting. Click the Globe and it answers and asks another question. */
export function Scenery({ effect }: { /** Previews an effect other than the one in use. */ effect?: Effect }) {
  const selected = useCore((s) => s.settings.effect)
  const scene = SCENES[effect ?? selected]
  const [question, setQuestion] = useState(() => nextQuestion())
  // On click: the Globe pops up, squeezes its eyes shut smiling for a moment, then returns to normal.
  const [happy, setHappy] = useState(false)
  const calm = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(calm.current), [])
  const poke = () => {
    setQuestion(nextQuestion(question))
    setHappy(true)
    clearTimeout(calm.current)
    calm.current = setTimeout(() => setHappy(false), 400)
  }
  return (
    <header className={`relative h-[168px] overflow-hidden rounded-[22px] bg-linear-to-b ${scene.sky}`}>
      {scene.backdrop}
      <div className="relative flex h-full items-center gap-3 pr-[84px] pl-4">
        <button type="button" aria-label="Hỏi Globe câu khác" title="Bấm để Globe hỏi câu khác"
          className="scene-bob shrink-0 cursor-pointer" onClick={poke}>
          <span className={`block transition-transform duration-200 ease-out motion-reduce:transition-none ${happy ? '-translate-y-1.5 scale-108' : ''}`}>
            <GlobeLogo size={74} happy={happy} back={scene.back} front={scene.front} className="block drop-shadow-[0_6px_10px_rgb(30_80_130/0.25)]" />
          </span>
        </button>
        <div className="relative w-[290px] min-w-0 rounded-[20px] bg-white/95 px-4 py-2.5 shadow-sm">
          <span aria-hidden className="absolute top-1/2 -left-1.5 size-3.5 -translate-y-1/2 rotate-45 bg-white/95" />
          <h1 className="leading-tight text-balance">{scene.title}</h1>
          <p aria-live="polite" className="mt-0.5 h-[3lh] text-[12px] leading-snug text-neutral-600 @2xl:h-[2lh]"><span key={question} className="scene-say block">{question}</span></p>
        </div>
      </div>
    </header>
  )
}
