import { systemPreferences } from 'electron'

/** Asks for macOS microphone permission (the prompt only appears the first time). Other systems count as allowed. */
export const askMicrophone = (): Promise<boolean> =>
  process.platform === 'darwin' ? systemPreferences.askForMediaAccess('microphone') : Promise.resolve(true)
