import { useEffect, useRef, useState } from 'react'
import { nextQuestion } from '../places'
import { GlobeLogo } from './GlobeLogo'

const CLOUD = 'M12 20a10 10 0 0 1 2-19.8A14 14 0 0 1 40 4a9 9 0 0 1 2 16z'

function Sun() {
  return (
    <svg viewBox="0 0 80 80" className="absolute top-2 right-3 size-[68px]" aria-hidden>
      <g className="scene-rays" stroke="#ffc94d" strokeWidth="5" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M40 5v7" transform={`rotate(${i * 45} 40 40)`} />)}
      </g>
      <circle cx="40" cy="40" r="22" fill="#ffd966" />
      <g stroke="#9a6412" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M29 38q4 -5 8 0M43 38q4 -5 8 0M33 47q7 7 14 0" />
      </g>
      <g fill="#ff9f80" opacity="0.7"><circle cx="27" cy="46" r="3.5" /><circle cx="53" cy="46" r="3.5" /></g>
    </svg>
  )
}

/** Cây tròn hoặc cây thông, gốc đặt ở mép dưới. */
function Tree({ className, pine }: { className: string; pine?: boolean }) {
  return (
    <svg viewBox="0 0 40 56" className={`absolute ${className}`} aria-hidden>
      <path d="M20 56V34" stroke="#a9785a" strokeWidth="5" strokeLinecap="round" />
      {pine
        ? <path d="M6 40L20 4l14 36z" fill="#4fb477" stroke="#4fb477" strokeWidth="5" strokeLinejoin="round" />
        : <><circle cx="20" cy="22" r="17" fill="#6cc779" /><circle cx="13" cy="16" r="5" fill="#9fe0a3" /></>}
    </svg>
  )
}

/** Đầu trang chủ: trời, mặt trời, mây, đồi cây và Globe hỏi thăm. Bấm vào Globe để nó đáp lại và hỏi câu khác. */
export function Scenery() {
  const [question, setQuestion] = useState(() => nextQuestion())
  // Bấm vào: Globe nhô lên, cười tít mắt một lát rồi trở lại bình thường.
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
    <header className="relative h-[168px] overflow-hidden rounded-[22px] bg-linear-to-b from-[#bfe4fb] to-[#eef9ff]">
      <Sun />
      {[[14, 1, 38, 4], [58, 0.7, 52, 30]].map(([top, scale, seconds, delay]) => (
        <svg key={top} viewBox="0 0 50 22" className="scene-cloud absolute left-0 h-[22px] w-[50px]" aria-hidden
          style={{ top, scale: `${scale}`, animationDuration: `${seconds}s`, animationDelay: `-${delay}s` }}>
          <path d={CLOUD} fill="#fff" />
        </svg>
      ))}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[60px] w-full" aria-hidden>
        <path d="M0 34Q70 2 160 30T330 22Q370 14 400 24V60H0z" fill="#bfe8a8" />
        <path d="M0 48Q90 26 200 46T400 40V60H0z" fill="#9bd987" />
      </svg>
      <Tree className="right-[18%] bottom-3 h-[44px]" />
      <Tree pine className="right-[11%] bottom-4 h-[54px]" />
      <Tree className="right-3 bottom-2 h-[62px]" />
      <div className="relative flex h-full items-center gap-3 pr-[84px] pl-4">
        <button type="button" aria-label="Hỏi Globe câu khác" title="Bấm để Globe hỏi câu khác"
          className="scene-bob shrink-0 cursor-pointer" onClick={poke}>
          <span className={`block transition-transform duration-200 ease-out motion-reduce:transition-none ${happy ? '-translate-y-1.5 scale-108' : ''}`}>
            <GlobeLogo size={74} happy={happy} className="block drop-shadow-[0_6px_10px_rgb(30_80_130/0.25)]" />
          </span>
        </button>
        <div className="relative w-[290px] min-w-0 rounded-[20px] bg-white/95 px-4 py-2.5 shadow-sm">
          <span aria-hidden className="absolute top-1/2 -left-1.5 size-3.5 -translate-y-1/2 rotate-45 bg-white/95" />
          <h1>Chào bạn!</h1>
          <p aria-live="polite" className="mt-0.5 h-[3lh] text-[12px] leading-snug text-neutral-600 @2xl:h-[2lh]"><span key={question} className="scene-say block">{question}</span></p>
        </div>
      </div>
    </header>
  )
}
