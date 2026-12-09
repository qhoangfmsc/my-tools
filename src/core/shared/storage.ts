/**
 * Rules to recognise which data belongs to which mini app, following the project naming convention:
 * a setting keyed `<id>` or `<id>-…`, a file/folder named `<id>-…`, a table starting with the first word of the id (capitalised).
 */

/** Returns the id of the owning mini app, or null if it is shared. */
export function settingOwner(key: string, ids: string[]): string | null {
  return ids.find((id) => key === id || key.startsWith(`${id}-`)) ?? null
}

/** @alias */
export const fileOwner = settingOwner

const pascal = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** `VoiceSession` belongs to `voice-assistant`; `AppSetting` or old tables that match no id are shared. */
export function tableOwner(table: string, ids: string[]): string | null {
  return ids.find((id) => {
    const prefix = pascal(id.split('-')[0] ?? '')
    return table.startsWith(prefix) && (table.length === prefix.length || /[A-Z]/.test(table.charAt(prefix.length)))
  }) ?? null
}

/** Sizes in Finder style (1 GB = 1000 MB), shown the same way in Settings: 1.09 GB · 478 MB · 3.5 MB · 339 KB. */
export function readableSize(bytes: number): string {
  const [value, unit, digits] = bytes >= 1e9 ? [bytes / 1e9, 'GB', 2] as const
    : bytes >= 1e7 ? [bytes / 1e6, 'MB', 0] as const
    : bytes >= 1e6 ? [bytes / 1e6, 'MB', 1] as const
    : bytes >= 1e3 ? [bytes / 1e3, 'KB', 0] as const
    : [bytes, 'B', 0] as const
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: digits })} ${unit}`
}
