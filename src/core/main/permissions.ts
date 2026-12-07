import { systemPreferences } from 'electron'

/** Hỏi quyền micro của macOS (chỉ lần đầu hiện hộp hỏi). Hệ khác coi như được phép. */
export const askMicrophone = (): Promise<boolean> =>
  process.platform === 'darwin' ? systemPreferences.askForMediaAccess('microphone') : Promise.resolve(true)
