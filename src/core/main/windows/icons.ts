import { app, nativeImage, type NativeImage } from 'electron'
import appIconPath from '../../../../build/icon.png?asset'
import splashPath from '../../../../resources/icons/splash.png?asset'
import trayPath from '../../../../resources/icons/tray.png?asset'

/** Hình Clove trong suốt, không lót nền, cho màn khởi động. */
export const splashImage = () => nativeImage.createFromPath(splashPath)

export const appIcon = () => nativeImage.createFromPath(appIconPath)

/** Icon màu trên menu bar: ảnh 36px dùng làm bản @2x của icon 18pt. */
export function trayIcon(): NativeImage {
  const image = nativeImage.createEmpty()
  image.addRepresentation({ scaleFactor: 2, buffer: nativeImage.createFromPath(trayPath).toPNG() })
  return image
}

/** Bản đóng gói lấy icon từ .icns; khi chạy dev thì Dock vẫn là icon Electron nên phải đặt tay. */
export function applyDockIcon(): void {
  if (!app.isPackaged) app.dock?.setIcon(appIcon())
}
