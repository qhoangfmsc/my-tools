import icon from '../assets/icon.png'

/** Biểu tượng của tool trợ lý giọng nói. */
export function ToolMark({ size = 18, className = '' }: { size?: number; className?: string }) {
  return <img src={icon} width={size} height={size} alt="" draggable={false} className={`shrink-0 ${className}`} />
}
