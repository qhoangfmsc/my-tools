export const PERMISSION_PANES = ['system-audio', 'microphone'] as const
export type PermissionPane = (typeof PERMISSION_PANES)[number]

/** Fixed addresses: the UI may only choose the pane name, never pass a URL. */
export const PERMISSION_URLS: Record<PermissionPane, string> = {
  'system-audio': 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  microphone: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone'
}
