export const LANGUAGES: { code: string; label: string; whisper: string }[] = [
  { code: 'vi', label: 'Tiếng Việt', whisper: 'vietnamese' },
  { code: 'en', label: 'English', whisper: 'english' },
  { code: 'ja', label: '日本語', whisper: 'japanese' },
  { code: 'ko', label: '한국어', whisper: 'korean' },
  { code: 'zh', label: '中文', whisper: 'chinese' },
  { code: 'fr', label: 'Français', whisper: 'french' },
  { code: 'de', label: 'Deutsch', whisper: 'german' },
  { code: 'es', label: 'Español', whisper: 'spanish' },
  { code: 'th', label: 'ไทย', whisper: 'thai' },
  { code: 'id', label: 'Indonesia', whisper: 'indonesian' },
  { code: 'ru', label: 'Русский', whisper: 'russian' }
]

/** Whisper returns the English name ("english"); convert back to the code "en". */
export function languageCode(value: string | null): string | null {
  if (!value) return null
  return LANGUAGES.find((l) => l.code === value || l.whisper === value.toLowerCase())?.code ?? null
}

/** The English name of a language ("English"), used to remind the model to be sure. */
export const languageEnglishName = (code: string) => {
  const name = LANGUAGES.find((l) => l.code === code)?.whisper ?? code
  return name.charAt(0).toUpperCase() + name.slice(1)
}

