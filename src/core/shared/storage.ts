/**
 * Luật nhận biết dữ liệu nào của mini app nào, theo quy ước đặt tên của dự án:
 * cài đặt có khoá `<mã>` hoặc `<mã>-…`, file/thư mục tên `<mã>-…`, bảng bắt đầu bằng từ đầu của mã (viết hoa chữ đầu).
 */

/** Trả về mã mini app sở hữu, hoặc null nếu là của chung. */
export function settingOwner(key: string, ids: string[]): string | null {
  return ids.find((id) => key === id || key.startsWith(`${id}-`)) ?? null
}

export const fileOwner = settingOwner

const pascal = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** `VoiceSession` thuộc `voice-assistant`; `AppSetting` hay bảng cũ không khớp mã nào thì là của chung. */
export function tableOwner(table: string, ids: string[]): string | null {
  return ids.find((id) => {
    const prefix = pascal(id.split('-')[0] ?? '')
    return table.startsWith(prefix) && (table.length === prefix.length || /[A-Z]/.test(table.charAt(prefix.length)))
  }) ?? null
}

/** Dung lượng theo kiểu Finder (1 GB = 1000 MB), cùng cách hiện ở Cài đặt: 1,09 GB · 478 MB · 3,5 MB · 339 KB. */
export function readableSize(bytes: number): string {
  const [value, unit, digits] = bytes >= 1e9 ? [bytes / 1e9, 'GB', 2] as const
    : bytes >= 1e7 ? [bytes / 1e6, 'MB', 0] as const
    : bytes >= 1e6 ? [bytes / 1e6, 'MB', 1] as const
    : bytes >= 1e3 ? [bytes / 1e3, 'KB', 0] as const
    : [bytes, 'B', 0] as const
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: digits })} ${unit}`
}
