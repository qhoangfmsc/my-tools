import { BrandMark } from './BrandMark'

/** Màn chờ có Clove nhún nhảy và một dòng chữ; phủ kín khung app để chuyển cảnh gọn. */
export function Splash({ text }: { text: string }) {
  return (
    <div role="status" aria-live="polite" className="splash absolute inset-0 z-50 grid place-items-center bg-[#f5f6f8]">
      <div className="grid justify-items-center gap-4">
        <BrandMark size={88} className="hop drop-shadow-[0_8px_16px_rgb(0_0_0/0.12)]" />
        <p className="text-[14px] font-medium text-neutral-600">{text}</p>
        <div className="flex gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => <span key={i} className="dot size-2 rounded-full bg-brand" style={{ animationDelay: `${i * 0.15}s` }} />)}
        </div>
      </div>
    </div>
  )
}
