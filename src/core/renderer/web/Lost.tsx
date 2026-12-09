import appIcon from '../assets/app-icon.png'
import { BUTTON } from './styles'

/** The "lost" page: gentle, cheerful, shows no error code. Used for unknown addresses and stopped shares. */
export function Lost({ title = 'Ối, bạn đi lạc rồi!', children = 'Trang này không có ở đây. Thử quét lại mã QR hoặc xin link mới nhé.' }: { title?: string; children?: string }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-3 p-6 text-center">
      <img src={appIcon} width={96} height={96} alt="" className="animate-bounce" />
      <p aria-hidden className="text-[28px] tracking-widest">🌱 ✨ 🌱</p>
      <h1 className="text-[22px] font-semibold">{title}</h1>
      <p className="max-w-80 text-neutral-500">{children}</p>
      <a href="/" className={`${BUTTON} no-underline`}>Về phòng chat</a>
    </main>
  )
}
