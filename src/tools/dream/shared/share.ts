/** Chia sẻ truyện cho thiết bị khác trong phòng: khách chỉ đọc ("Trình chiếu"), không sửa, không có ghi chú riêng hay ảnh gốc. */
import { paperChoices } from './paper'
import { fileId } from './sound'
import type { Dream, Page, Role, SoundFile } from './types'

/** Tên loại chia sẻ, dùng chung cho máy chủ và trang web. */
export const DREAM_SHARE_KIND = 'dream'

export interface SharedPage {
  key: string
  page: Page
  /** Ngoại hình nhân vật lúc vẽ trang này. */
  cast: Role[]
}

/** Những gì khách nhận: các trang và màu nền của từng khung (theo thứ tự khung nối liền cả truyện). */
export interface DreamShareView {
  title: string
  /** Lời giới thiệu do chủ truyện viết (không phải ghi chú riêng). */
  blurb?: string
  /** Ảnh bìa dạng data URL; bỏ trống thì trang web dùng logo. */
  cover?: string
  /** Nhạc của đoạn đầu truyện (nếu chủ truyện chọn). */
  music?: string
  /** File nhạc, tiếng của người dùng mà truyện dùng; khách tải qua `/file/<id>`. */
  files: SoundFile[]
  pages: SharedPage[]
  papers: string[]
}

/** Gom truyện thành dãy trang để chiếu; phần nào chưa vẽ thì bỏ qua. */
export function shareView(dream: Dream): DreamShareView {
  const pages = dream.parts.flatMap((part) => part.pages.map((page, i) => ({ key: `${part.id}-${i}`, page, cast: part.looks ?? [] })))
  return { title: dream.title, blurb: dream.blurb, music: dream.music, files: usedFiles(dream), pages, papers: paperChoices(pages.flatMap((p) => p.page.panels)) }
}

/** Mã các file âm thanh mà truyện đang dùng (nhạc cả truyện, nhạc và tiếng từng khung). Chỉ những file này được gửi cho khách. */
export function usedFileIds(dream: Dream): Set<string> {
  const refs = [dream.music, ...dream.parts.flatMap((p) => p.pages.flatMap((page) => page.panels.flatMap((panel) => [panel.audio?.music, ...(panel.audio?.sounds ?? [])])))]
  return new Set(refs.flatMap((ref) => (ref ? [fileId(ref) ?? []].flat() : [])))
}

const usedFiles = (dream: Dream): SoundFile[] => [...usedFileIds(dream)].map((id) => ({ id, name: '' }))
