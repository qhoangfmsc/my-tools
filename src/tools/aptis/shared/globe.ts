/** Globe's lines: greeting on the main screen and study reminders via notifications. */
const pick = <T>(list: readonly T[], seed: number) => list[Math.abs(seed) % list.length]!

const REMIND = [
  'Sếp ơi, Globe đợi nãy giờ rồi đó. Vào học 15 phút thôi nha!',
  'Mấy từ hôm qua đang rủ nhau bỏ trốn kìa. Ôn liền cho nóng!',
  'Không cần học nhiều, chỉ cần đừng nghỉ. Làm một bài với Globe nha?',
  'Hello hello! Hôm nay mình chưa nói câu tiếng Anh nào với nhau hết trơn.',
  'Globe soạn đề ôn xong rồi nè, nóng hổi vừa thổi vừa làm.',
  'Một ly nước, mười lăm phút, một ngôi sao cho hôm nay. Chơi không?'
]
const STREAK = [
  (n: number) => `Chuỗi ${n} ngày đang chờ được nối tiếp. Đừng để nó đứt tối nay nha!`,
  (n: number) => `${n} ngày liên tiếp rồi đó, xịn quá. Hôm nay làm cái nữa cho tròn!`,
  (n: number) => `Globe đếm được ${n} ngày. Mất công đếm lại từ đầu mệt lắm á…`
]

export function remindLine(streak: number, seed: number) {
  return streak > 1 && seed % 2 === 0 ? pick(STREAK, seed / 2)(streak) : pick(REMIND, seed)
}

export function greeting(state: { streak: number; studied: boolean; allDone: boolean; hour: number; seed: number }) {
  if (state.allDone) return pick(['Xong hết rồi! Hôm nay Sếp đỉnh thiệt sự.', 'Đủ chỉ tiêu rồi nha. Rảnh thì nói chuyện với Globe tiếp!'], state.seed)
  if (state.studied) return pick(['Ngon, đã điểm danh hôm nay. Làm nốt phần còn lại nha?', 'Đang có đà, đi tiếp thôi!'], state.seed)
  if (state.streak > 1) return STREAK[state.seed % STREAK.length]!(state.streak)
  const hello = state.hour < 11 ? 'Good morning!' : state.hour < 18 ? 'Good afternoon!' : 'Good evening!'
  return `${hello} Bấm ô màu xanh là mình bắt đầu luôn.`
}
