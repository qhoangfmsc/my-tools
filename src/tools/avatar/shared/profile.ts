import type { AvatarSettings, CharacterId } from './types'

/** Những mục mỗi nhân vật giữ riêng: mức giọng, phản ứng và khung hình. Micro và "luôn nổi" dùng chung. */
export const PROFILE_KEYS = ['sensitivity', 'auto', 'rules', 'linger', 'idleAfter', 'idleFace', 'background', 'scale'] as const
export type Profile = Pick<AvatarSettings, (typeof PROFILE_KEYS)[number]>

/**
 * Bản lưu: các mục riêng ở ngoài cùng là cài đặt từ trước khi tách, làm điểm xuất phát
 * cho nhân vật chưa chỉnh lần nào; nhân vật đã chỉnh thì có mục riêng trong profiles.
 */
export type StoredSettings = AvatarSettings & { profiles: Partial<Record<CharacterId, Profile>> }

/** Cài đặt đang có hiệu lực của nhân vật được chọn. */
export function effective({ profiles, ...settings }: StoredSettings): AvatarSettings {
  return { ...settings, ...profiles[settings.character] }
}

/** Đổi cài đặt: mục riêng ghi vào nhân vật đang chọn, mục chung ghi ở ngoài. Trả về phần cần lưu. */
export function toStored(stored: StoredSettings, patch: Record<string, unknown>): Record<string, unknown> {
  const isOwn = (key: string) => (PROFILE_KEYS as readonly string[]).includes(key)
  const own = Object.entries(patch).filter(([key]) => isOwn(key))
  const shared = Object.fromEntries(Object.entries(patch).filter(([key]) => !isOwn(key)))
  if (!own.length) return shared
  const character = (patch.character as CharacterId | undefined) ?? stored.character
  const now = effective({ ...stored, character })
  const profile = { ...Object.fromEntries(PROFILE_KEYS.map((key) => [key, now[key]])), ...Object.fromEntries(own) }
  return { ...shared, profiles: { ...stored.profiles, [character]: profile } }
}
