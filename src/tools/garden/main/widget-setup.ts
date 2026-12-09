/** Whether this machine is ready to install the macOS widget, so Garden settings guide the missing step correctly. */
import { execFile } from 'node:child_process'
import type { WidgetSetup } from '../shared/api'
import { widgetGroup } from './widget-mac'

const run = (command: string, args: string[]) => new Promise<string>((resolve) => {
  execFile(command, args, { timeout: 10_000 }, (error, out) => resolve(error ? '' : out))
})

export async function widgetSetup(): Promise<WidgetSetup | null> {
  if (process.platform !== 'darwin') return null
  const [xcode, valid, all] = await Promise.all([
    run('/usr/bin/xcodebuild', ['-version']),
    run('/usr/bin/security', ['find-identity', '-v', '-p', 'codesigning']),
    run('/usr/bin/security', ['find-identity', '-p', 'codesigning'])
  ])
  const has = (list: string) => list.includes('"Apple Development:')
  return { installed: widgetGroup() !== null, xcode: xcode.startsWith('Xcode'), certificate: has(valid) ? 'ok' : has(all) ? 'untrusted' : 'missing' }
}
