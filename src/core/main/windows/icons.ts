import { app, nativeImage, type NativeImage } from 'electron'
import appIconPath from '../../../../build/icon.png?asset'
import trayPath from '../../../../resources/icons/tray.png?asset'

export const appIcon = () => nativeImage.createFromPath(appIconPath)

/** Colour icon in the menu bar: a 36px image used as the @2x version of the 18pt icon. */
export function trayIcon(): NativeImage {
  const image = nativeImage.createEmpty()
  image.addRepresentation({ scaleFactor: 2, buffer: nativeImage.createFromPath(trayPath).toPNG() })
  return image
}

/** The packaged build takes its icon from the .icns; in dev the Dock still shows the Electron icon so it must be set by hand. */
export function applyDockIcon(): void {
  if (!app.isPackaged) app.dock?.setIcon(appIcon())
}
