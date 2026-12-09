#!/usr/bin/env node
/**
 * Scaffolds a new mini app to the project standard and registers it in the three lists.
 * Usage: npm run new-tool -- <english-tool-id> "<Name>" "<Short description>"
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [id, name, description = ''] = process.argv.slice(2)
const tools = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'tools')
const stop = (message) => {
  console.error(message)
  process.exit(1)
}
if (!id || !name) stop('Usage: npm run new-tool -- <english-tool-id> "<Name>" "<Short description>"')
if (!/^[a-z]+(-[a-z0-9]+)*$/.test(id)) stop('The tool id may only contain lowercase letters, digits and hyphens, in English, for example: notebook, system-monitor')
const vietnamese = JSON.parse(readFileSync(join(tools, '..', '..', 'scripts', 'vietnamese-words.json'), 'utf8')).words
const slipped = id.split('-').filter((word) => vietnamese.includes(word))
if (slipped.length) stop(`The tool id must be English and describe the function (chat-room, system-monitor), not romanised Vietnamese: ${slipped.join(', ')}`)
if (existsSync(join(tools, id))) stop(`src/tools/${id} already exists`)

const camel = id.replace(/-(.)/g, (_, c) => c.toUpperCase())
const Pascal = camel[0].toUpperCase() + camel.slice(1)
const text = (value) => JSON.stringify(value).slice(1, -1).replace(/'/g, "\\'")

const files = {
  'info.ts': `import type { ToolInfo } from '../../core/shared/tool'

export const ${camel}: ToolInfo = {
  id: '${id}',
  name: '${text(name)}',
  description: '${text(description || name)}'
}
`,
  'shared/types.ts': `export interface ${Pascal}State {
  count: number
}

export const EMPTY: ${Pascal}State = { count: 0 }
`,
  'shared/api.ts': `import type { ${Pascal}State } from './types'

export interface ${Pascal}Api {
  state: {
    get(): Promise<${Pascal}State>
    add(): Promise<${Pascal}State>
  }
}
`,
  'main/index.ts': `import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { ${camel} } from '../info'
import { EMPTY, type ${Pascal}State } from '../shared/types'

const schema = z.object({ count: z.number().int().min(0) })

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const store = new SettingsStore<${Pascal}State>(${camel}.id, schema, EMPTY)
  await store.load()
  tool.ipc.handle('state:get', [], () => store.current)
  tool.ipc.handle('state:add', [], () => store.update({ count: store.current.count + 1 }))
  return { dispose() {} }
}

export const ${camel}Main: MainTool = { info: ${camel}, activate }
`,
  'preload.ts': `import { toolInvoke } from '../../core/preload/bridge'
import { ${camel} } from './info'
import type { ${Pascal}Api } from './shared/api'

const invoke = toolInvoke(${camel}.id)

export const ${camel}Bridge: ${Pascal}Api = {
  state: {
    get: () => invoke('state:get'),
    add: () => invoke('state:add')
  }
}
`,
  'renderer/api.ts': `import type { ${Pascal}Api } from '../shared/api'

declare global {
  interface Window {
    ${camel}: ${Pascal}Api
  }
}

export const api = window.${camel}
`,
  'renderer/store.ts': `import { create } from 'zustand'
import { reportError } from '../../../core/renderer/store'
import { EMPTY, type ${Pascal}State } from '../shared/types'
import { api } from './api'

interface Store extends ${Pascal}State {
  init(): Promise<void>
  add(): Promise<void>
}

export const use${Pascal} = create<Store>((set) => ({
  ...EMPTY,
  init: async () => set(await api.state.get()),
  add: async () => {
    try {
      set(await api.state.add())
    } catch (error) {
      reportError(error)
    }
  }
}))
`,
  'renderer/Screen.tsx': `import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { use${Pascal} } from './store'

export function Screen() {
  const { count, add } = use${Pascal}()
  return (
    <>
      <AppHeader tabs={[]} current="" onSelect={() => {}} />
      <div className="sheet scroll min-h-0 space-y-3 text-[13px]">
        <h1>${name.replace(/[<>{}]/g, '')}</h1>
        <button type="button" className="btn" onClick={() => void add()}>Đã bấm {count} lần</button>
      </div>
    </>
  )
}
`,
  'renderer/module.tsx': `import type { ToolModule } from '../../../core/renderer/tool'
import { Screen } from './Screen'
import { use${Pascal} } from './store'

export const module: ToolModule = {
  Screen,
  start: () => use${Pascal}.getState().init()
}
`,
  'renderer/index.ts': `import type { RendererTool } from '../../../core/renderer/tool'
import { ${camel} } from '../info'
import icon from './assets/icon.svg'

export const ${camel}Renderer: RendererTool = {
  info: ${camel},
  icon,
  load: () => import('./module').then((m) => m.module)
}
`,
  // Placeholder icon: replace with the app's own artwork.
  'renderer/assets/icon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#479fd8"/><text x="32" y="43" font-size="30" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#fff">${[...name][0].toUpperCase().replace(/[<&]/, '?')}</text></svg>
`
}

/** Adds one import line (before the list declaration) and one element at the end of the list. */
function register(file, importLine, add) {
  const path = join(tools, file)
  const source = readFileSync(path, 'utf8')
  const at = source.indexOf('\nexport const ')
  const next = at < 0 ? '' : `${source.slice(0, at).trimEnd()}\n${importLine}\n${add(source.slice(at))}`
  if (!next || next.endsWith(source.slice(at))) stop(`Cannot edit src/tools/${file}, register it by hand`)
  return [path, next]
}
const edits = [
  register('main.ts', `import { ${camel}Main } from './${id}/main'`, (rest) => rest.replace(/\](\s*)$/, `, ${camel}Main]$1`)),
  register('renderer.ts', `import { ${camel}Renderer } from './${id}/renderer'`, (rest) => rest.replace(/\](\s*)$/, `, ${camel}Renderer]$1`)),
  register('preload.ts', `import { ${camel}Bridge } from './${id}/preload'`, (rest) => rest.replace(/ \}(\s*)$/, `, ${camel}: ${camel}Bridge }$1`))
]

for (const [file, content] of Object.entries(files)) {
  const path = join(tools, id, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}
for (const [path, content] of edits) writeFileSync(path, content)
console.log(`Created src/tools/${id} and registered it. Next: npm run check:fast && npm run dev`)
