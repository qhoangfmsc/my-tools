/** Page background colour: the part seen before a frame appears and in the gutters between frames. */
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

/** Background colour of each frame: keeps the chosen colour until the next frame that changes colour. */
export function paperChoices(panels: Panel[]): string[] {
  let chosen = DEFAULT_PAPER
  return panels.map((panel) => (chosen = panel.paper ?? chosen))
}

/** Background colour of each page once all frames are shown (for thumbnails): the colour of the page's last frame. */
export function pagePapers(pages: Page[]): string[] {
  const choices = paperChoices(pages.flatMap((page) => page.panels))
  let end = 0
  return pages.map((page) => choices[(end += page.panels.length) - 1] ?? DEFAULT_PAPER)
}
