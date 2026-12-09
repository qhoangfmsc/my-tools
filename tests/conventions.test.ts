/** Giữ cả dự án đi cùng một lối, khỏi phải soát bằng mắt. Quy ước viết ở `.claude/skills/mini-app/`. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')
const read = (file: string) => readFileSync(join(root, file), 'utf8')
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`
    return statSync(join(root, path)).isDirectory() ? walk(path) : [path]
  })

// Thư mục rỗng còn sót lại (git không theo dõi) thì không tính là app.
const tools = readdirSync(join(root, 'src/tools')).filter((name) => statSync(join(root, 'src/tools', name)).isDirectory() && walk(`src/tools/${name}`).length > 0)
const sources = walk('src/tools').filter((file) => /\.tsx?$/.test(file))

/** Chỗ mượn chéo đã chấp nhận: nhân vật Globe của app Nhân vật được app Tiếng Anh dùng lại. */
const BORROWED = ['avatar/renderer/Globe', 'avatar/shared/types']

describe('quy ước chung của mini app', () => {
  it('app nào cũng được đăng ký đủ', () => {
    for (const tool of tools) {
      expect(read('src/tools/main.ts'), tool).toContain(`'./${tool}/main'`)
      expect(read('src/tools/renderer.ts'), tool).toContain(`'./${tool}/renderer'`)
      if (existsSync(join(root, 'src/tools', tool, 'preload.ts'))) expect(read('src/tools/preload.ts'), tool).toContain(`'./${tool}/preload'`)
    }
  })

  it.each([
    ['openMic thay cho getUserMedia', /\.getUserMedia\(/],
    ['askMicrophone/openMic thay cho askForMediaAccess', /askForMediaAccess/],
    ['startReminder thay cho new Notification', /new Notification\(/],
    ['nhịp chung (core/renderer/motion) thay cho requestAnimationFrame', /requestAnimationFrame\(/]
  ])('dùng đồ chung: %s', (_, pattern) => {
    expect(sources.filter((file) => pattern.test(read(file)))).toEqual([])
  })

  it('useEffect không trả về kết quả của scrollIntoView (Chromium mới trả Promise, React tưởng là hàm dọn dẹp và sập màn)', () => {
    const risky = /use(?:Layout)?Effect\(\(\)\s*=>\s*[^{\s][^\n]*scrollIntoView/
    const files = [...walk('src/tools'), ...walk('src/core/renderer')].filter((file) => /\.tsx?$/.test(file))
    expect(files.filter((file) => risky.test(read(file)))).toEqual([])
  })

  it('mini app không import lẫn nhau', () => {
    const crossed = sources.flatMap((file) => {
      const own = file.split('/')[2]!
      return [...read(file).matchAll(/from '(\.[^']+)'/g)].flatMap(([, path]) => {
        const target = relative(join(root, 'src/tools'), resolve(root, file, '..', path!))
        const other = target.split('/')[0]!
        return tools.includes(other) && other !== own && file.split('/').length > 3 && !BORROWED.includes(target) ? [`${file} → ${target}`] : []
      })
    })
    expect(crossed).toEqual([])
  })

  it('đồ dùng chung nào cũng được ghi vào skill', () => {
    const docs = walk('.claude/skills/mini-app').map(read).join('\n')
    const shared = [
      ...walk('src/core/renderer/components/ui'), ...walk('src/core/renderer/audio'), ...walk('src/core/main/speech'), ...walk('src/core/renderer/motion'),
      'src/core/main/reminder.ts', 'src/core/main/usage.ts', 'src/core/shared/date.ts', 'src/core/shared/audio.ts', 'src/core/shared/wav.ts'
    ].filter((file) => /\.tsx?$/.test(file))
    expect(shared.map((file) => file.split('/').at(-1)!).filter((name) => !docs.includes(name))).toEqual([])
  })
})
