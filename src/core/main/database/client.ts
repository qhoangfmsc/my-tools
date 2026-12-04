import { PrismaClient } from '@prisma/client'
import { app, dialog } from 'electron'
import { join } from 'node:path'

/** SQLite nằm trong thư mục dữ liệu của app; scripts/migrate.sh tạo và nâng cấp file này. */
export const databaseFile = () => join(app.getPath('userData'), 'my-tools.db')

let client: PrismaClient | null = null

export function db(): PrismaClient {
  client ??= new PrismaClient({ datasourceUrl: `file:${databaseFile()}` })
  return client
}

export const disconnect = () => client?.$disconnect()

/** Trả về false nếu cơ sở dữ liệu chưa dùng được. */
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
