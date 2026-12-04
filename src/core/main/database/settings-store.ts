import type { z } from 'zod'
import { db } from './client'

/** Cài đặt của app hoặc của một tool: mỗi nơi một dòng trong bảng AppSetting. */
export class SettingsStore<T extends object> {
  current: T

  constructor(
    private readonly key: string,
    private readonly schema: z.ZodObject<z.ZodRawShape>,
    private readonly defaults: T
  ) {
    this.current = defaults
  }

  async load(): Promise<T> {
    const stored = (await db().appSetting.findUnique({ where: { key: this.key } }))?.value
    const result = this.schema.safeParse({ ...this.defaults, ...(stored as object | undefined) })
    this.current = result.success ? (result.data as T) : this.defaults
    return this.current
  }

  async update(patch: unknown): Promise<T> {
    const next = this.schema.parse({ ...this.current, ...this.schema.partial().strict().parse(patch) }) as T
    const value = next as object
    await db().appSetting.upsert({ where: { key: this.key }, create: { key: this.key, value }, update: { value } })
    this.current = next
    return next
  }
}
