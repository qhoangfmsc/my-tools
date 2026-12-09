/** Màu nền trang: phần thấy được khi khung chưa hiện và ở khe giữa các khung. */
import type { Page, Panel } from './types'

export const DEFAULT_PAPER = '#ffffff'
export const PAPERS = [
  { color: DEFAULT_PAPER, name: 'Trắng' },
  { color: '#000000', name: 'Đen' },
  { color: '#2b0a0e', name: 'Đỏ máu' },
  { color: '#0f1b3d', name: 'Xanh đêm' },
  { color: '#2a1a47', name: 'Tím mộng' },
  { color: '#12291f', name: 'Rừng tối' },
  { color: '#efe0bf', name: 'Giấy cũ' },
  { color: '#ffe3ec', name: 'Hồng phấn' }
]

export const paperName = (color: string): string => PAPERS.find((p) => p.color === color)?.name ?? 'Màu tự chọn'

/** Màu nền của từng khung: giữ màu đã chọn cho tới khung đổi màu kế tiếp. */
export function paperChoices(panels: Panel[]): string[] {
  let chosen = DEFAULT_PAPER
  return panels.map((panel) => (chosen = panel.paper ?? chosen))
}

/** Màu nền của từng trang khi đã hiện hết khung (cho ảnh thu nhỏ): màu của khung cuối trang. */
export function pagePapers(pages: Page[]): string[] {
  const choices = paperChoices(pages.flatMap((page) => page.panels))
  let end = 0
  return pages.map((page) => choices[(end += page.panels.length) - 1] ?? DEFAULT_PAPER)
}
