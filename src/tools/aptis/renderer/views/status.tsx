/** The Learned / Learning / Not learned flag and how dates are written, shared by the Path and the review screen. */
import { addDays, type Status } from '../../shared/progress'

const LABEL: Record<Status, string> = { done: 'Đã học', doing: 'Đang học', new: 'Chưa học' }
const TONE: Record<Status, string> = { done: 'bg-emerald-100 text-emerald-800', doing: 'bg-amber-100 text-amber-800', new: 'bg-white text-neutral-500' }

export const Badge = ({ status }: { status: Status }) => <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${TONE[status]}`}>{LABEL[status]}</span>

export function shortDate(day: string, today: string) {
  if (day === today) return 'Hôm nay'
  if (day === addDays(today, -1)) return 'Hôm qua'
  const [y, m, d] = day.split('-')
  return `Ngày ${d}/${m}${today.startsWith(`${y}-`) ? '' : `/${y}`}`
}
