/** Keeps the whole project moving in one direction, without checking by eye. Conventions are written in `.claude/skills/mini-app/`. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { SHARE_CARDS, shareImage, type ShareKind } from '../src/core/shared/share-cards'
import { tableOwner } from '../src/core/shared/storage'

const root = resolve(__dirname, '..')
const read = (file: string) => readFileSync(join(root, file), 'utf8')
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`
    return statSync(join(root, path)).isDirectory() ? walk(path) : [path]
  })

// A leftover empty folder (git does not track it) does not count as an app.
const tools = readdirSync(join(root, 'src/tools')).filter((name) => statSync(join(root, 'src/tools', name)).isDirectory() && walk(`src/tools/${name}`).length > 0)
const sources = walk('src/tools').filter((file) => /\.tsx?$/.test(file))

/** Mini app ids whose IPC bridge uses an old naming, not following `camelCase(id)`. New mini apps must follow the convention. */
const LEGACY_BRIDGE: Record<string, string> = { 'voice-assistant': 'voice' }
/** Files that must keep the old accent-less Vietnamese names because they upgrade data stored under them. */
const LEGACY_VIETNAMESE: string[] = ['src/tools/dream/shared/upgrade.ts']
/** Accent-less Vietnamese words that often slip into names (not English). If found in code, file names or table names they must be changed to English. */
const VIETNAMESE_WORDS: string[] = JSON.parse(read('scripts/vietnamese-words.json')).words
/** A file longer than this must be split (content data does not count). */
const MAX_LINES = 800

const words = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
const vietnameseIn = (name: string) => words(name).filter((word) => VIETNAMESE_WORDS.includes(word))
const camel = (id: string) => id.replace(/-(.)/g, (_, c: string) => c.toUpperCase())
/** Every name set in code (variables, functions, types, object keys): read with TypeScript so strings, comments and UI text do not mix in. */
const identifiers = (file: string): Set<string> => {
  const names = new Set<string>()
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node)) names.add(node.text)
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS))
  return names
}

/** An accepted cross-borrow: the Globe character of the Avatar app is reused by the English-learning app. */
const BORROWED = ['avatar/renderer/Globe', 'avatar/shared/types']

describe('no test buttons in the interface', () => {
  it('mini apps only show resource numbers: no "try the measurement" button and no self-running benchmark (measuring is done outside the app, see the performance skill)', () => {
    const found = sources.filter((file) => /Đo thử|Do thu|Benchmark|PoseBench/.test(read(file)))
    expect(found).toEqual([])
  })
})

describe('imported music reaches the music library', () => {
  /** Apps that take audio files in for something other than music the user keeps. */
  const NOT_MUSIC = ['music', 'voice-assistant']
  it('an app that takes audio in declares its music in main/sounds.ts and registers it', () => {
    for (const tool of tools) {
      const takes = walk(`src/tools/${tool}`).some((file) => /\.tsx?$/.test(file) && /accept="audio|extensions: \[[^\]]*'mp3'|AUDIO_TYPES/.test(read(file)))
      const declares = existsSync(join(root, `src/tools/${tool}/main/sounds.ts`))
      if (takes && !NOT_MUSIC.includes(tool)) expect(declares, `${tool}: add main/sounds.ts (mini-app skill, structure.md)`).toBe(true)
      if (declares) expect(read(`src/tools/${tool}/main/index.ts`), tool).toMatch(/sounds: \w+Sounds/)
    }
  })
})

describe('shared mini app conventions', () => {
  it('every app is fully registered', () => {
    for (const tool of tools) {
      expect(read('src/tools/main.ts'), tool).toContain(`'./${tool}/main'`)
      expect(read('src/tools/renderer.ts'), tool).toContain(`'./${tool}/renderer'`)
      if (existsSync(join(root, 'src/tools', tool, 'preload.ts'))) expect(read('src/tools/preload.ts'), tool).toContain(`'./${tool}/preload'`)
    }
  })

  it.each([
    ['openMic instead of getUserMedia', /\.getUserMedia\(/],
    ['askMicrophone/openMic instead of askForMediaAccess', /askForMediaAccess/],
    ['startReminder instead of new Notification', /new Notification\(/],
    ['the shared frame loop (core/renderer/motion) instead of requestAnimationFrame', /requestAnimationFrame\(/]
  ])('uses the shared helper: %s', (_, pattern) => {
    expect(sources.filter((file) => pattern.test(read(file)))).toEqual([])
  })

  it('useEffect does not return the result of scrollIntoView (newer Chromium returns a Promise, React takes it for a cleanup function and crashes the screen)', () => {
    const risky = /use(?:Layout)?Effect\(\(\)\s*=>\s*[^{\s][^\n]*scrollIntoView/
    const files = [...walk('src/tools'), ...walk('src/core/renderer')].filter((file) => /\.tsx?$/.test(file))
    expect(files.filter((file) => risky.test(read(file)))).toEqual([])
  })

  it('mini apps do not import each other', () => {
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

  it('every shared helper is recorded in the skill', () => {
    const docs = walk('.claude/skills/mini-app').map(read).join('\n')
    const shared = [
      ...walk('src/core/renderer/components/ui'), ...walk('src/core/renderer/audio'), ...walk('src/core/main/speech'), ...walk('src/core/renderer/motion'),
      'src/core/main/reminder.ts', 'src/core/main/usage.ts', 'src/core/main/ai/recovery.ts', 'src/core/main/ai/locate.ts', 'src/core/main/ai/claude-setup.ts', 'src/core/renderer/components/ClaudeHelp.tsx', 'src/core/shared/date.ts', 'src/core/shared/audio.ts', 'src/core/shared/wav.ts', 'src/core/shared/share-cards.ts'
    ].filter((file) => /\.tsx?$/.test(file))
    expect(shared.map((file) => file.split('/').at(-1)!).filter((name) => !docs.includes(name))).toEqual([])
  })
  it('mini app ids are English by function and match the folder name', () => {
    for (const tool of tools) {
      expect(tool, tool).toMatch(/^[a-z]+(-[a-z0-9]+)*$/)
      expect(vietnameseIn(tool), `tool id "${tool}" contains Vietnamese words, name it after its function in English (chat-room, system-monitor)`).toEqual([])
      expect(read(`src/tools/${tool}/info.ts`), tool).toContain(`id: '${tool}'`)
    }
  })

  it('file and folder names have no accents and no Vietnamese words', () => {
    const files = [...walk('src'), ...walk('tests'), ...walk('scripts'), ...walk('prisma/schema').filter((f) => !f.includes('/migrations/'))]
    const bad = files.filter((file) => /[^\x00-\x7F\s]/.test(file) || file.split('/').some((part) => vietnameseIn(part.replace(/\.[a-z]+$/, '')).length > 0) )
    expect(bad.filter((file) => !LEGACY_VIETNAMESE.some((prefix) => file.startsWith(prefix)))).toEqual([])
  })

  it('names in code (variables, functions, types, keys) are English: no accented letters, no accent-less Vietnamese words', () => {
    const files = [...walk('src'), ...walk('tests')].filter((file) => /\.tsx?$/.test(file) && !LEGACY_VIETNAMESE.some((prefix) => file.startsWith(prefix)))
    const bad = files.flatMap((file) => {
      return [...identifiers(file)].filter((name) => /[^\x00-\x7F]/.test(name) || vietnameseIn(name).length > 0).map((name) => `${file}: ${name}`)
    })
    expect(bad).toEqual([])
  })

  describe('code is English: Vietnamese appears only in text shown to the user', () => {
    const VIETNAMESE = /[ăâêôơưđàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵĂÂÊÔƠƯĐÀÁẢÃẠẰẮẲẴẶẦẤẨẪẬÈÉẺẼẸỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌỒỐỔỖỘỜỚỞỠỢÙÚỦŨỤỪỨỬỮỰỲÝỶỸỴ]/
    /** Files whose comments quote Vietnamese on purpose (rhyme and dictionary rules, example sentences). */
    const QUOTES_VIETNAMESE = ['src/tools/compose/shared/rhyme.ts', 'src/tools/compose/shared/dictionary.ts', 'src/tools/compose/main/dictionary.ts', 'src/tools/compose/shared/api.ts', 'tests/compose.test.ts']
    const scripts = [...walk('src'), ...walk('tests'), ...walk('scripts'), 'electron.vite.config.ts', 'eslint.config.mjs'].filter((f) => /\.(tsx?|mjs|cjs)$/.test(f) && !QUOTES_VIETNAMESE.includes(f))
    const others = [...walk('src'), ...walk('scripts'), ...walk('prisma/schema').filter((f) => !f.includes('/migrations/')), '.githooks/pre-commit', '.env.example', 'electron-builder.yml']
      .filter((f) => /\.(sh|swift|css|prisma|c|cjs|yml|command)$|pre-commit$|\.env\.example$/.test(f))

    /** Text of every comment in a TypeScript file. */
    const comments = (file: string): string[] => {
      const text = read(file)
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
      const found = new Map<number, string>()
      const take = (ranges: ts.CommentRange[] | undefined) => ranges?.forEach((r) => found.set(r.pos, text.slice(r.pos, r.end)))
      const visit = (node: ts.Node) => {
        take(ts.getLeadingCommentRanges(text, node.getFullStart()))
        take(ts.getTrailingCommentRanges(text, node.getEnd()))
        node.getChildren(source).forEach(visit)
      }
      visit(source)
      return [...found.values()]
    }

    it('comments in code files are English', () => {
      const bad = scripts.flatMap((file) => comments(file).filter((c) => VIETNAMESE.test(c)).map((c) => `${file}: ${c.split('\n')[0]!.trim().slice(0, 80)}`))
      expect(bad).toEqual([])
    })

    it('comments in shell, Swift, CSS, Prisma and config files are English', () => {
      const bad = others.flatMap((file) => read(file).split('\n').filter((line) => /^\s*(\/\/|#|\*|\/\*)/.test(line) && VIETNAMESE.test(line)).map((line) => `${file}: ${line.trim().slice(0, 80)}`))
      expect(bad).toEqual([])
    })

    it('test titles and developer-facing log messages are English', () => {
      const bad: string[] = []
      for (const file of scripts.filter((f) => /\.tsx?$/.test(f))) {
        const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
        const visit = (node: ts.Node) => {
          if (ts.isCallExpression(node)) {
            const callee = node.expression.getText(source)
            const first = node.arguments[0]
            const isTitle = /^(describe|it|test)(\.\w+)*$/.test(callee)
            const isLog = /^console\.(log|warn|error|info|debug)$/.test(callee)
            if (first && (isTitle || isLog) && (ts.isStringLiteralLike(first) || ts.isTemplateExpression(first)) && VIETNAMESE.test(first.getText(source))) bad.push(`${file}: ${first.getText(source).slice(0, 80)}`)
          }
          ts.forEachChild(node, visit)
        }
        visit(source)
      }
      expect(bad).toEqual([])
    })
  })

  it("layers do not point backward: shared is pure, main never touches the UI, the UI never touches main, the shell only knows the mini apps' registration lists", () => {
    const UI = /^src\/(core\/renderer|tools\/[^/]+\/(renderer|web))(\/|$)/
    const MAIN = /^src\/(core|tools\/[^/]+)\/main(\/|$)/
    const imports = (file: string) => [...read(file).matchAll(/from '([^']+)'/g)].map(([, path]) => path!)
    const problems: string[] = []
    for (const file of [...walk('src/tools'), ...walk('src/core')].filter((f) => /\.tsx?$/.test(f))) {
      const layer = file.includes('/shared/') ? 'shared' : file.includes('/main/') ? 'main' : file.includes('/renderer/') || file.includes('/web/') ? 'ui' : ''
      for (const path of imports(file)) {
        const target = path.startsWith('.') ? relative(root, resolve(root, file, '..', path)) : path
        const said = (reason: string) => problems.push(`${file} → ${path}: ${reason}`)
        if (layer === 'shared' && (path === 'electron' || path === 'react' || path.startsWith('node:') || UI.test(target) || MAIN.test(target))) said('shared must stay pure: no Electron, React, Node, main or UI')
        if (layer === 'main' && UI.test(target)) said('main must not import the UI')
        if (layer === 'ui' && (path === 'electron' || MAIN.test(target))) said('the UI must not import main or electron')
        if (file.startsWith('src/core/') && /^src\/tools\//.test(target) && !/^src\/tools\/(main|preload|renderer|web)$/.test(target)) said('the shell only imports the registration lists src/tools/{main,preload,renderer,web}')
      }
    }
    expect(problems).toEqual([])
  })

  it(`code files are no longer than ${MAX_LINES} lines (longer must be split; content data such as lessons does not count)`, () => {
    const long = walk('src').filter((file) => /\.tsx?$/.test(file) && !file.includes('/shared/content/') && read(file).split('\n').length > MAX_LINES)
    expect(long).toEqual([])
  })

  it('Prisma tables are named per mini app: file <id>.prisma, table names start with the first word of the id', () => {
    const own = walk('prisma/schema').filter((file) => /\.prisma$/.test(file) && !file.endsWith('/base.prisma'))
    const wrong = own.flatMap((file) => {
      const id = file.split('/').pop()!.replace('.prisma', '')
      const models = [...read(file).matchAll(/^model (\w+)/gm)].map(([, name]) => name!)
      return [
        ...(tools.includes(id) ? [] : [`${file}: there is no mini app "${id}"`]),
        ...models.filter((name) => tableOwner(name, [id]) !== id).map((name) => `${file}: table ${name} does not start with "${id.split('-')[0]}" capitalised`)
      ]
    })
    expect(wrong).toEqual([])
  })

  it("a mini app's IPC bridge attaches to window under the camelCase of its id", () => {
    const bridges = read('src/tools/preload.ts')
    for (const tool of tools.filter((t) => existsSync(join(root, 'src/tools', t, 'preload.ts')))) {
      const name = LEGACY_BRIDGE[tool] ?? camel(tool)
      expect(bridges, `${tool} → window.${name}`).toMatch(new RegExp(`\\b${name}:`))
      expect(read(`src/tools/${tool}/renderer/api.ts`), tool).toContain(`window.${name}`)
    }
  })

  it('a shareable mini app has its own card: a row in share-cards.ts and an og-<kind>.jpg image', () => {
    const kinds = Object.keys(SHARE_CARDS) as ShareKind[]
    for (const kind of kinds) expect(existsSync(join(root, 'src/core/renderer/public', shareImage(kind).slice(1))), `missing share card image ${shareImage(kind)}`).toBe(true)
    const all = sources.map(read).join('\n')
    const registered = [...all.matchAll(/registerShare\(\{[^}]*?kind:\s*(?:'(\w+)'|(\w+))/g)].map(([, literal, constant]) => literal ?? all.match(new RegExp(`${constant} = '(\\w+)'`))?.[1] ?? constant!)
    expect(registered.length, 'no share registration found').toBeGreaterThan(0)
    const viewKinds = [...read('src/tools/web.ts').matchAll(/^\s*(?:export const shareViews[^{]*\{\s*)?(\w+): \{ View:/gm)].map(([, kind]) => kind!)
    for (const kind of [...registered, ...viewKinds]) expect(kinds, `share kind "${kind}" has no card yet`).toContain(kind)
  })

  it('the check gate is not removed: build and package both run `check` (types, lint, leftovers, tests) first', () => {
    const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts
    for (const step of ['typecheck', 'lint', 'knip', 'test']) expect(scripts.check, `check is missing ${step}`).toContain(step === 'test' ? 'npm test' : `npm run ${step}`)
    expect(scripts.prebuild, 'npm runs prebuild before build').toBe('npm run check')
    expect(scripts.package, 'packaging must go through build so prebuild can stop it').toMatch(/^npm run build\b/)
    expect(read('scripts/install.sh'), 'installing must package through npm run package').toContain('npm run package')
    expect(existsSync(join(root, 'eslint.config.mjs')) && existsSync(join(root, 'knip.json'))).toBe(true)
  })

  it('tsconfig keeps the strict flags (no unused imports, variables, parameters; every branch returns…)', () => {
    const options = (JSON.parse(read('tsconfig.json')) as { compilerOptions: Record<string, unknown> }).compilerOptions
    for (const flag of ['strict', 'noUncheckedIndexedAccess', 'noUnusedLocals', 'noUnusedParameters', 'noImplicitReturns', 'noImplicitOverride', 'noFallthroughCasesInSwitch', 'allowUnreachableCode', 'verbatimModuleSyntax']) {
      expect(options[flag], flag).toBe(flag === 'allowUnreachableCode' ? false : true)
    }
  })


describe('errors fix themselves or say what to do', () => {
  /** A message that tells the user a next step: wait, retry, choose, open, install, type something else... */
  const ACTION = /thử lại|hãy|vui lòng|bấm|chọn|mở |cài|đăng nhập|chạy|đợi|chờ|kiểm tra|bật|dừng|nhập|dán|thêm|xóa|xoá|dùng|cắm|tô đen|sau \$\{/i
  const ACCENTED = /[ăâêôơưđàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i
  /** Messages written before this rule that still only report a problem. Fix one and delete it from the list; the list never grows. */
  const NO_ACTION_YET: string[] = JSON.parse(read('tests/error-actions-baseline.json'))

  /** Every Vietnamese text thrown as `new Error('...')` in the app, as "file: text". */
  const thrown = walk('src').filter((file) => /\.tsx?$/.test(file)).flatMap((file) => {
    const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const found: string[] = []
    const visit = (node: ts.Node) => {
      const first = ts.isNewExpression(node) && node.expression.getText(source) === 'Error' ? node.arguments?.[0] : undefined
      if (first && (ts.isStringLiteralLike(first) || ts.isTemplateExpression(first)) && ACCENTED.test(first.getText(source))) {
        found.push(`${file}: ${first.getText(source).slice(1, -1)}`)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    return found
  })

  it('an error message the user reads must tell them what to do next (or be fixed by a button, see references/errors.md)', () => {
    const bare = thrown.filter((message) => !ACTION.test(message.slice(message.indexOf(': ') + 2)) && !NO_ACTION_YET.includes(message))
    expect(bare, 'add the next step to the message (e.g. "..., hãy thử lại"), or let core recover by itself').toEqual([])
  })

  it('the list of old messages only shrinks: a message that was fixed or removed must leave it', () => {
    expect(NO_ACTION_YET.filter((message) => !thrown.includes(message) || ACTION.test(message.slice(message.indexOf(': ') + 2)))).toEqual([])
  })

  it('a missing or signed-out Claude CLI is never reported as a plain error: it goes through the shared recovery', () => {
    const own = sources.filter((file) => /Error\([^)]*(Claude Code CLI|claude auth login)/.test(read(file)))
    expect(own).toEqual([])
  })
})

})

describe('security rules', () => {
  it('every mini app that takes a file from the user checks it before use', () => {
    const picks = (file: string) => /'openFile'|z\.instanceof\(Uint8Array\)\], async \(name/.test(read(file))
    const unchecked = tools.filter((tool) => {
      const own = sources.filter((file) => file.startsWith(`src/tools/${tool}/`))
      return own.some(picks) && !own.some((file) => read(file).includes('security/file-guard'))
    })
    expect(unchecked).toEqual([])
  })
  it('the packaged app keeps Electron switches locked', () => {
    for (const fuse of ['runAsNode: false', 'enableNodeCliInspectArguments: false', 'enableCookieEncryption: true', 'onlyLoadAppFromAsar: true']) {
      expect(read('electron-builder.yml')).toContain(fuse)
    }
  })
})
