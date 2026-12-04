import appIcon from '../assets/app-icon.png'

/** Biểu tượng của app (sinh bởi scripts/make-icons.swift). */
export function BrandMark({ size = 18, className = '' }: { size?: number; className?: string }) {
  return <img src={appIcon} width={size} height={size} alt="" draggable={false} className={`shrink-0 ${className}`} />
}
