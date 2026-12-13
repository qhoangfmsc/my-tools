import { existsSync, readlinkSync, renameSync } from 'node:fs'
import { join } from 'node:path'

/** The app used to be called "my-tools": its data folder, database and Claude conversations move to the new name. */
const FORMER = 'my-tools'
const NAME = 'my-apps'

/**
 * Moves the data kept under the former name. Runs at every start before anything opens the data folder, and each step stands
 * alone, so a move cut short finishes at the next start. Returns what the user has to do when the data cannot be moved yet.
 */
export function adoptFormerData(appData: string, claudeProjects: string): string | null {
  const former = join(appData, FORMER)
  const current = join(appData, NAME)
  const database = join(current, `${NAME}.db`)
  try {
    if (!existsSync(database) && existsSync(join(former, `${FORMER}.db`))) {
      if (inUse(former)) return 'Một bản khác của app đang mở. Hãy thoát bản đó (biểu tượng trên thanh menu) rồi bấm "Thử lại".'
      // A folder without a database holds nothing of the user's; it is set aside rather than deleted.
      if (existsSync(current)) renameSync(current, `${current}.unused-${Date.now()}`)
      renameSync(former, current)
    }
    const kept = join(current, `${FORMER}.db`)
    // The database itself goes last: until then this step runs again.
    if (!existsSync(database) && existsSync(kept)) {
      for (const suffix of ['-wal', '-shm', '-journal', '']) if (existsSync(kept + suffix)) renameSync(kept + suffix, database + suffix)
    }
    // Claude Code files conversations by working folder: without this, earlier chats could not be resumed.
    for (const folder of ['claude-workdir', 'assistant-files']) {
      const from = join(claudeProjects, sessionFolder(join(former, folder)))
      const to = join(claudeProjects, sessionFolder(join(current, folder)))
      if (existsSync(database) && existsSync(from) && !existsSync(to)) renameSync(from, to)
    }
    return null
  } catch (error) {
    return `Chưa chuyển được dữ liệu sang tên mới. Hãy đóng cửa sổ đang mở thư mục "${former}" rồi bấm "Thử lại".\n\n${(error as Error).message}`
  }
}

/** The folder name Claude Code gives to the conversations of a working folder. */
const sessionFolder = (path: string) => path.replace(/[^a-zA-Z0-9]/g, '-')

/** Chromium keeps a "host-pid" link in the data folder while the app is open. */
function inUse(folder: string): boolean {
  try {
    process.kill(Number(readlinkSync(join(folder, 'SingletonLock')).split('-').pop()), 0)
    return true
  } catch {
    return false
  }
}
