/** Ngày giờ theo giờ máy, dùng chung cho điểm danh, nhắc giờ, thống kê. */

const two = (n: number) => String(n).padStart(2, '0')

/** Ngày dạng YYYY-MM-DD theo giờ máy. */
export const dateKey = (date: Date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

const utc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

/** Số ngày từ `from` tới `to`. Tính theo lịch, không theo 24 giờ, để không lệch khi đổi giờ mùa. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000)

/** Giờ hiện tại có nằm trong [from, to) không; nhận cả số lẻ, 12.5 là 12 giờ 30. */
export const within = (now: Date, from: number, to: number) => {
  const hour = now.getHours() + now.getMinutes() / 60
  return hour >= from && hour < to
}
