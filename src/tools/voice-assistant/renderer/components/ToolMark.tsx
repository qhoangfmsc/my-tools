import icon from '../assets/icon.png'

/** Symbol of the voice assistant tool. */
export function ToolMark({ size = 18, className = '' }: { size?: number; className?: string }) {
  return <img src={icon} width={size} height={size} alt="" draggable={false} className={`shrink-0 ${className}`} />
}
