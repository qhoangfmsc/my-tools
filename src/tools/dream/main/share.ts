/** Chia sẻ truyện của Nhật ký giấc mơ: khách vào link chỉ xem (trình chiếu), mỗi truyện một link riêng. */
import { ShareDenied, type Lan } from '../../../core/main/lan'
import { DREAM_SHARE_KIND, shareView, usedFileIds } from '../shared/share'
import { dreams, images, sounds } from './repository'

/** Đăng ký lúc mở app để link đã chia sẻ vẫn mở được dù chưa vào mini app. Trả về hàm huỷ. */
export function dreamShare(lan: Lan): () => void {
  return lan.registerShare({
    kind: DREAM_SHARE_KIND,
    view: async (context) => {
      const dream = await dreams.get(context.key).catch(() => null)
      if (!dream) throw new ShareDenied('Truyện này không còn nữa.')
      const cover = dream.cover ? await images.read(dream.cover).catch(() => null) : null
      return { ...shareView(dream), ...(cover ? { cover: `data:image/jpeg;base64,${cover}` } : {}) }
    },
    file: async (context, id) => {
      const dream = await dreams.get(context.key).catch(() => null)
      // Chỉ file mà truyện này dùng; mã khác (nhạc của truyện khác, file bất kỳ) coi như không có.
      return dream && usedFileIds(dream).has(id) ? sounds.read(id) : null
    },
    act: async () => {
      throw new ShareDenied('Truyện chỉ để đọc thôi.')
    }
  })
}
