/** Sharing stories of the Dream Diary: guests opening the link only view (slideshow), each story has its own link. */
import { ShareDenied, type Lan } from '../../../core/main/lan'
import { DREAM_SHARE_KIND, shareView, usedFileIds } from '../shared/share'
import { dreams, images, sounds } from './repository'

/** Registered at app launch so shared links still open even before entering the mini app. Returns an unregister function. */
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
      // Only files this story uses; any other id (another story's music, an arbitrary file) counts as nonexistent.
      return dream && usedFileIds(dream).has(id) ? sounds.read(id) : null
    },
    act: async () => {
      throw new ShareDenied('Truyện chỉ để đọc thôi.')
    }
  })
}
