import type { ReactNode } from 'react'

/**
 * Shared web page shell: a phone is the base (full screen). From tablet up the content sits in a rounded card,
 * growing with the screen, on the brand gradient so the sides are not blank white.
 */
export function Shell({ children, fixed = false }: { children: ReactNode; fixed?: boolean }) {
  return (
    <div className="flex min-h-dvh justify-center md:p-6 lg:p-10">
      <div className={`flex w-full flex-col bg-white md:max-w-[760px] md:overflow-hidden md:rounded-[28px] md:shadow-[0_20px_60px_rgb(71_159_216/0.25)] lg:max-w-[960px] ${fixed ? 'h-dvh md:h-[calc(100dvh-3rem)] lg:h-[calc(100dvh-5rem)]' : 'md:min-h-[calc(100dvh-3rem)] lg:min-h-[calc(100dvh-5rem)]'}`}>
        {children}
      </div>
    </div>
  )
}
