import type { ReactNode } from 'react'

/**
 * Khung chung của trang web: điện thoại là gốc (tràn màn hình). Từ tablet trở lên nội dung nằm trong một thẻ
 * bo góc, to dần theo màn hình, trên nền gradient của thương hiệu nên hai bên không bị trắng trống.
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
