/*
 * Thứ áp cho từng đoạn khung nối tiếp nhau trên cả truyện (nhạc nền, màu nền). Mỗi khung chỉ thuộc một đoạn nên
 * không bao giờ chồng nhau. `choices[i]` là lựa chọn của khung i.
 */
export interface Segment { from: number; to: number; value: string }

/** Đặt một lựa chọn cho đoạn từ khung `from` đến `to` (tính cả hai đầu), phần cũ trong đó bị thay. */
export const applyRange = (choices: string[], from: number, to: number, value: string): string[] =>
  choices.map((c, i) => (i >= from && i <= to ? value : c))

export function segments(choices: string[]): Segment[] {
  const found: Segment[] = []
  choices.forEach((value, i) => {
    const last = found.at(-1)
    if (last?.value === value) last.to = i
    else found.push({ from: i, to: i, value })
  })
  return found
}

/** Chỗ cần ghi dấu "đổi từ đây" để dựng lại đúng các đoạn: [số khung, lựa chọn]. `fallback` là mặc định đầu truyện. */
export const markersOf = (choices: string[], fallback: string): [number, string][] =>
  segments(choices).filter((s) => s.from > 0 || s.value !== fallback).map((s) => [s.from, s.value])
