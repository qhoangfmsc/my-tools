import { PrismaClient } from '@prisma/client'
import { app, dialog } from 'electron'
import { join } from 'node:path'

/** SQLite lives in the app's data folder; scripts/migrate.sh creates and upgrades this file. */
export const databaseFile = () => join(app.getPath('userData'), 'my-tools.db')

let client: PrismaClient | null = null

export function db(): PrismaClient {
  client ??= new PrismaClient({ datasourceUrl: `file:${databaseFile()}` })
  return client
}

export const disconnect = () => client?.$disconnect()

/** Returns false if the database is not usable yet. */
export async function ensureDatabase(): Promise<boolean> {
  try {
    await db().appSetting.count()
    return true
  } catch (error) {
    await dialog.showMessageBox({
      type: 'error',
      message: 'Chưa mở được cơ sở dữ liệu',
      detail: `Chạy "npm run db:migrate" trong thư mục dự án rồi mở lại app.\n\n${(error as Error).message.split('\n').pop()}`
    })
    return false
  }
}
