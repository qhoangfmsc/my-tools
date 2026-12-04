export const PERMISSION_PANES = ['system-audio', 'microphone'] as const
export type PermissionPane = (typeof PERMISSION_PANES)[number]

/** Địa chỉ cố định: giao diện chỉ được chọn tên mục, không truyền URL. */
export const PERMISSION_URLS: Record<PermissionPane, string> = {
  'system-audio': 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  microphone: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone'
}
