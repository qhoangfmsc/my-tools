/** Each mini app is a land; the name is randomly composed "place type + proper name" every time the home page is shown. */
const KINDS = [
  'Đảo', 'Quần đảo', 'Bán đảo', 'Thành phố', 'Thị trấn', 'Làng', 'Phố', 'Xứ', 'Vùng đất', 'Miền', 'Khung trời', 'Bầu trời',
  'Núi', 'Đồi', 'Đỉnh', 'Thung lũng', 'Cao nguyên', 'Thảo nguyên', 'Rừng', 'Vườn', 'Hồ', 'Suối', 'Thác', 'Sông',
  'Vịnh', 'Bến', 'Bãi', 'Ốc đảo', 'Sa mạc', 'Hang'
]

const NAMES = [
  'Gió', 'Mây', 'Nắng', 'Mưa', 'Sương', 'Tuyết', 'Trăng', 'Sao', 'Cầu Vồng', 'Bình Minh', 'Hoàng Hôn', 'Mặt Trời',
  'San Hô', 'Cá Voi', 'Sao Biển', 'Đom Đóm', 'Bướm Xanh', 'Thỏ Ngọc', 'Gấu Con', 'Mèo Lười', 'Cú Mèo', 'Sóc Nâu',
  'Dừa Xanh', 'Hoa Đào', 'Cỏ May', 'Lá Non', 'Nấm Lùn', 'Tre Ngà', 'Sen Hồng', 'Phong Đỏ',
  'Mật Ong', 'Kẹo Bông', 'Chanh Muối', 'Dâu Tây', 'Đèn Lồng', 'Pha Lê', 'Ngọc Bích', 'Chuông Gió'
]

/** Keep names short so the "Flying to…" sentence does not get long-winded. */
export const MAX_PLACE = 20

const QUESTIONS = [
  'Hôm nay bạn muốn đi tới vùng đất nào?',
  'Mình bay tới hòn đảo nào trước đây?',
  'Vé máy bay có rồi, bạn chọn nơi đến nha!',
  'Trời đẹp ghê, đi khám phá đâu đó không?',
  'Thành phố nào đang gọi tên bạn vậy?',
  'Thắt dây an toàn nha, mình đáp ở đâu nè?',
  'Hôm nay ghé thăm xứ nào cho vui đây?'
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const pool = [...items]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  return pool
}

/** Assigns each app a place; on one screen place types and proper names do not repeat while enough remain. */
export function pickPlaces(ids: string[], random: () => number = Math.random): Record<string, string> {
  const kinds = shuffle(KINDS, random)
  const names = shuffle(NAMES, random)
  const used = new Set<string>()
  return Object.fromEntries(ids.map((id, i) => {
    const kind = kinds[i % kinds.length]!
    const fits = (name: string) => !used.has(name) && kind.length + name.length < MAX_PLACE
    const name = names.find(fits) ?? names[i % names.length]!
    used.add(name)
    return [id, `${kind} ${name}`]
  }))
}

/** A question different from the one showing. */
export function nextQuestion(current = '', random: () => number = Math.random): string {
  const others = QUESTIONS.filter((q) => q !== current)
  return others[Math.floor(random() * others.length)]!
}
