export const LANGUAGES: { code: string; label: string; whisper: string; vi: string }[] = [
  { code: 'vi', label: 'Tiếng Việt', whisper: 'vietnamese', vi: 'tiếng Việt' },
  { code: 'en', label: 'English', whisper: 'english', vi: 'tiếng Anh' },
  { code: 'ja', label: '日本語', whisper: 'japanese', vi: 'tiếng Nhật' },
  { code: 'ko', label: '한국어', whisper: 'korean', vi: 'tiếng Hàn' },
  { code: 'zh', label: '中文', whisper: 'chinese', vi: 'tiếng Trung' },
  { code: 'fr', label: 'Français', whisper: 'french', vi: 'tiếng Pháp' },
  { code: 'de', label: 'Deutsch', whisper: 'german', vi: 'tiếng Đức' },
  { code: 'es', label: 'Español', whisper: 'spanish', vi: 'tiếng Tây Ban Nha' },
  { code: 'th', label: 'ไทย', whisper: 'thai', vi: 'tiếng Thái' },
  { code: 'id', label: 'Indonesia', whisper: 'indonesian', vi: 'tiếng Indonesia' },
  { code: 'ru', label: 'Русский', whisper: 'russian', vi: 'tiếng Nga' }
]

/** Whisper trả về tên tiếng Anh ("english"); đổi về mã "en". */
export function languageCode(value: string | null): string | null {
  if (!value) return null
  return LANGUAGES.find((l) => l.code === value || l.whisper === value.toLowerCase())?.code ?? null
}

/** Tên tiếng Anh của ngôn ngữ ("English"), dùng để nhắc model cho chắc. */
export const languageEnglishName = (code: string) => {
  const name = LANGUAGES.find((l) => l.code === code)?.whisper ?? code
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export const languageName = (code: string) => LANGUAGES.find((l) => l.code === code)?.vi ?? code
