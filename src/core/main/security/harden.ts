/** Rules that hold for every window of the app, whichever mini app opened it. */
import { app } from 'electron'

/**
 * No window may embed another browser or open new ones unless its owner says so, and the installed app refuses to run with
 * a debugging port, which would let another program drive it and read the user's data. Returns false when the app must quit.
 */
export function hardenApp(): boolean {
  app.on('web-contents-created', (_, contents) => {
    contents.on('will-attach-webview', (event) => event.preventDefault())
    // An owner that needs popups sets its own handler right after, which replaces this one.
    contents.setWindowOpenHandler(() => ({ action: 'deny' }))
    // The console of the installed app would walk around its locks. Development and test copies keep it.
    if (app.isPackaged && !process.env.APP_USER_DATA) contents.on('devtools-opened', () => contents.closeDevTools())
  })
  const debugged = ['remote-debugging-port', 'remote-debugging-pipe'].some((name) => app.commandLine.hasSwitch(name))
  // Test copies run on their own data folder (APP_USER_DATA) and may be driven.
  return !(app.isPackaged && debugged && !process.env.APP_USER_DATA)
}
