import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AgentSession, agentArgs, type AgentConfig } from '../src/tools/assistant/main/agent'
import { isTrusted, trustFolder } from '../src/tools/assistant/main/trust'
import { changeOf, diffStats, lineDiff } from '../src/tools/assistant/shared/diff'
import { parse } from '../src/tools/assistant/shared/markdown'
import { taskList } from '../src/tools/assistant/shared/tasks'
import { ansiRuns } from '../src/tools/assistant/shared/ansi'
import { codePrompt, commandMatches, remoteLink, enabledTools, FOCUS, folderOf, modelName, parseMcp, patternOf, preAllowed, previewOf, suggestPattern, titleFrom, toolLabel, toolTarget } from '../src/tools/assistant/shared/rules'

const CONFIG: AgentConfig = { binary: 'claude', cwd: '/w', model: 'sonnet', tools: ['WebSearch', 'Read'], dirs: ['/a'], mcpFile: null, systemPrompt: 'p', code: false }

describe('assistant: Claude CLI arguments', () => {
  it('locks the CLI down: chosen tools only, no shell, no user settings, permission questions over stdio', () => {
    const args = agentArgs(CONFIG, null, 'new-id')
    expect(args.join(' ')).toContain('--tools WebSearch,Read,AskUserQuestion,TaskCreate')
    for (const flag of ['--restricted', '--strict-mcp-config', '--safe-mode']) expect(args).toContain(flag)
    expect(args).not.toContain('Bash')
    expect(args.slice(args.indexOf('--permission-prompt-tool'), args.indexOf('--permission-prompt-tool') + 2)).toEqual(['--permission-prompt-tool', 'stdio'])
    expect(args.slice(args.indexOf('--setting-sources'), args.indexOf('--setting-sources') + 2)).toEqual(['--setting-sources', ''])
    expect(args.slice(-2)).toEqual(['--session-id', 'new-id'])
    expect(args.join(' ')).toContain('--add-dir /a')
  })

  it('passes the MCP file and drops safe mode (which would switch those servers off); resumes a saved conversation', () => {
    const args = agentArgs({ ...CONFIG, mcpFile: '/m.json', tools: [] }, 'old', 'new-id')
    expect(args).not.toContain('--safe-mode')
    expect(args.join(' ')).toContain('--mcp-config /m.json')
    expect(args[args.indexOf('--tools') + 1]).toBe('AskUserQuestion,TaskCreate,TaskUpdate,TaskList,TaskGet')
    expect(args.slice(-2)).toEqual(['--resume', 'old'])
  })
})

describe('assistant: code mode (editing Our Globe from the chat)', () => {
  it('gives Claude Code its tools (to-do list included) and the user\'s own setup, Manual still asking every permission in the app', () => {
    const args = agentArgs({ ...CONFIG, code: true, cwd: '/project' }, null, 'id')
    const tools = args[args.indexOf('--tools') + 1]!.split(',')
    for (const tool of ['Bash', 'Edit', 'TaskCreate', 'TaskUpdate', 'AskUserQuestion']) expect(tools).toContain(tool)
    expect(args.join(' ')).toContain('--setting-sources user,project,local --permission-mode default')
    for (const flag of ['--restricted', '--safe-mode', '--strict-mcp-config']) expect(args).not.toContain(flag)
    expect(args.slice(args.indexOf('--permission-prompt-tool'), args.indexOf('--permission-prompt-tool') + 2)).toEqual(['--permission-prompt-tool', 'stdio'])
  })

  it('points Claude at the chosen mini app and forbids quitting the app it runs in', () => {
    const prompt = codePrompt('/p', 'garden', 'Be brief')
    expect(prompt).toContain('src/tools/garden/')
    expect(prompt).toContain('npm run check && npm run build')
    expect(prompt).toContain('Never run scripts/install.sh')
    expect(prompt).toContain('Be brief')
    expect(codePrompt('/p', 'app', '')).toContain('as a whole')
  })

  it('accepts only empty, "app" or a mini app id as focus', () => {
    for (const ok of ['', 'app', 'chat-room', 'garden']) expect(FOCUS.test(ok)).toBe(true)
    for (const bad of ['../x', 'Garden', 'a b', 'src/tools']) expect(FOCUS.test(bad)).toBe(false)
  })
})

describe('assistant: rules', () => {
  it('maps tool switches to CLI tool names', () => {
    expect(enabledTools({ web: true, read: false, write: true })).toEqual(['WebSearch', 'WebFetch', 'Write', 'Edit'])
    expect(enabledTools({ web: false, read: false, write: false })).toEqual([])
  })

  it('names tools for people, MCP tools as "server · tool"', () => {
    expect(toolLabel('WebSearch')).toBe('Tìm trên web')
    expect(toolLabel('mcp__github__create_issue')).toBe('github · create issue')
    expect(toolLabel('Mystery')).toBe('Mystery')
  })

  it('picks the telling part of a tool input', () => {
    expect(toolTarget({ query: 'weather' })).toBe('weather')
    expect(toolTarget({ file_path: '/a/b.txt', content: 'x' })).toBe('/a/b.txt')
    expect(toolTarget({})).toBe('')
    expect(toolTarget({ n: 1 })).toBe('{"n":1}')
    expect(toolTarget({ command: 'npm run check', description: 'Run checks' })).toBe('npm run check')
  })

  it('titles a chat from the first line, cut at a word', () => {
    expect(titleFrom('  Hello there\nsecond line')).toBe('Hello there')
    const long = titleFrom('word '.repeat(30))
    expect(long.length).toBeLessThanOrEqual(61)
    expect(long.endsWith('word…')).toBe(true)
    expect(titleFrom('', ['/x/report.pdf'])).toBe('File report.pdf')
    expect(titleFrom('')).toBe('Ảnh')
  })

  it('previews a message as plain text', () => {
    expect(previewOf([{ type: 'text', text: '**Hi**  `x`\n# there' }])).toBe('Hi x there')
    expect(previewOf([{ type: 'tool', id: '1', name: 'Read', input: '', status: 'done' }])).toBe('Đã dùng công cụ')
  })

  it('names the model the CLI reports the way people say it', () => {
    expect(modelName('claude-haiku-5-5')).toBe('Haiku 5.5')
    expect(modelName('claude-opus-4-20250514')).toBe('Opus 4')
    expect(modelName('sonnet')).toBe('sonnet')
  })

  it('finds the Remote Control link on a background session screen, colour codes around it', () => {
    const screen = '\u001b[2m/remote-control\u001b[22m is active · Continue at https://claude.ai/code/session_01AbC\u001b[39m then https://claude.ai/code/session_02XyZ\u001b[0m'
    expect(remoteLink(screen)).toBe('https://claude.ai/code/session_02XyZ')
    expect(remoteLink('nothing yet')).toBe(null)
  })

  it('finds the folder of a file, either slash', () => {
    expect(folderOf('/a/b/c.txt')).toBe('/a/b')
    expect(folderOf('C:\\docs\\x.txt')).toBe('C:\\docs')
  })

  it('reads MCP config in Claude Desktop form or bare, and explains mistakes', () => {
    const server = { command: 'npx', args: ['x'] }
    expect(parseMcp('')).toEqual({ servers: {} })
    expect(parseMcp(JSON.stringify({ mcpServers: { fs: server } }))).toEqual({ servers: { fs: server } })
    expect(parseMcp(JSON.stringify({ remote: { url: 'https://x' } }))).toEqual({ servers: { remote: { url: 'https://x' } } })
    expect('error' in parseMcp('{')).toBe(true)
    expect('error' in parseMcp('[]')).toBe(true)
    expect('error' in parseMcp(JSON.stringify({ fs: { args: [] } }))).toBe(true)
    expect('error' in parseMcp(JSON.stringify({ 'bad name': server }))).toBe(true)
  })

  it('pre-allows a tool for every chat or for one chat', () => {
    expect(preAllowed('Read', {}, { autoAllow: ['Read'] }, [])).toBe(true)
    expect(preAllowed('Write', {}, { autoAllow: [] }, ['Write'])).toBe(true)
    expect(preAllowed('Write', {}, { autoAllow: ['Read'] }, [])).toBe(false)
  })

  it('pre-allows commands by pattern, never a chained one', () => {
    const allowed = ['Bash(npm run *)']
    expect(preAllowed('Bash', { command: 'npm run check' }, { autoAllow: [] }, allowed)).toBe(true)
    expect(preAllowed('Bash', { command: 'npm run' }, { autoAllow: [] }, allowed)).toBe(true)
    expect(preAllowed('Bash', { command: 'npm install x' }, { autoAllow: [] }, allowed)).toBe(false)
    for (const bad of ['npm run x && rm -rf /', 'npm run x; ls', 'npm run x | sh', 'npm run $(rm x)', 'npm run x > /etc/a', 'npm run `id`']) {
      expect(commandMatches('npm run *', bad)).toBe(false)
    }
    expect(commandMatches('git status', 'git status')).toBe(true)
    expect(commandMatches('a.b *', 'aXb c')).toBe(false)
    expect(suggestPattern('npm run check')).toBe('npm run *')
    expect(suggestPattern('ls -la')).toBe('ls *')
    expect(suggestPattern('git status')).toBe('git *')
    expect(patternOf('Bash(npm run *)')).toBe('npm run *')
    expect(patternOf('Write')).toBeNull()
  })

  it('splits terminal colours into runs and drops other escape codes', () => {
    expect(ansiRuns('\x1b[32mok\x1b[0m done\x1b[2K')).toEqual([{ text: 'ok', color: 2 }, { text: ' done' }])
    expect(ansiRuns('\x1b[1;91mERR\x1b[22;39m x')).toEqual([{ text: 'ERR', color: 9, bold: true }, { text: ' x', bold: undefined, dim: undefined, color: undefined }])
    expect(ansiRuns('\x1b[38;5;200mpink\x1b[m')).toEqual([{ text: 'pink' }])
  })
})

describe('assistant: markdown', () => {
  it('reads blocks: headings, lists, code, quotes, tables, rules', () => {
    const nodes = parse('# Title\n\nSome *text* and **bold**.\n\n- one\n- two\n\n1. a\n2. b\n\n```ts\nconst x = 1\n```\n\n> quoted\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n---')
    expect(nodes.map((n) => n.type)).toEqual(['heading', 'paragraph', 'list', 'list', 'code', 'quote', 'table', 'rule'])
    expect(nodes[4]).toEqual({ type: 'code', lang: 'ts', text: 'const x = 1' })
    const ordered = nodes[3]!
    expect(ordered.type === 'list' && ordered.ordered && ordered.items.length).toBe(2)
  })

  it('reads inline marks and only web links', () => {
    const [paragraph] = parse('Use `npm i`, see [docs](https://x.dev) or https://y.dev. Not [this](javascript:alert(1)).')
    expect(paragraph?.type).toBe('paragraph')
    const children = paragraph?.type === 'paragraph' ? paragraph.children : []
    expect(children.filter((c) => c.type === 'code')).toEqual([{ type: 'code', text: 'npm i' }])
    expect(children.filter((c) => c.type === 'link').map((c) => c.type === 'link' && c.href)).toEqual(['https://x.dev', 'https://y.dev'])
  })

  it('keeps an unfinished code block while streaming', () => {
    expect(parse('```py\nprint(1)')).toEqual([{ type: 'code', lang: 'py', text: 'print(1)' }])
  })
})

/** A stand-in for the Claude CLI speaking the stream-json and permission protocol. */
const FAKE_CLI = `#!/usr/bin/env node
const out = (m) => process.stdout.write(JSON.stringify(m) + '\\n')
let buffer = ''
process.stdin.on('data', (chunk) => {
  buffer += chunk
  let end
  while ((end = buffer.indexOf('\\n')) >= 0) {
    const m = JSON.parse(buffer.slice(0, end))
    buffer = buffer.slice(end + 1)
    if (m.type === 'control_request' && m.request.subtype === 'initialize') {
      out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: { commands: [{ name: 'compact', description: 'Shrink', argumentHint: '' }, { description: 'nameless' }] } } })
    } else if (m.type === 'user') {
      out({ type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'thinking' } } })
      out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: 'hmm' } } })
      out({ type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'text' } } })
      out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Let me ' } } })
      out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'write.' } } })
      out({ type: 'assistant', message: { model: 'claude-test', content: [{ type: 'tool_use', id: 't1', name: 'Write', input: { file_path: '/w/a.txt' } }] } })
      out({ type: 'stream_event', parent_tool_use_id: 'x', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'sub-agent noise' } } })
      out({ type: 'control_request', request_id: 'r1', request: { subtype: 'can_use_tool', tool_name: 'Write', input: { file_path: '/w/a.txt' }, tool_use_id: 't1' } })
    } else if (m.type === 'control_response' && m.response.request_id === 'r1') {
      const allowed = m.response.response.behavior === 'allow'
      out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', is_error: !allowed, content: allowed ? 'written' : 'denied' }] } })
      out({ type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'text' } } })
      out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: allowed ? 'Done.' : 'Skipped.' } } })
      out({ type: 'assistant', message: { model: 'claude-test', usage: { input_tokens: 10, cache_read_input_tokens: 90, output_tokens: 5 }, content: [] } })
      out({ type: 'assistant', message: { model: '<synthetic>', content: [{ type: 'text', text: 'From the CLI' }] } })
      out({ type: 'result', subtype: 'success', session_id: 'sess-1', result: 'ok', total_cost_usd: 0.5, usage: { output_tokens: 5 }, modelUsage: { 'claude-test': { contextWindow: 1000 } } })
    }
  }
})
`

describe('assistant: agent session over the CLI protocol', () => {
  const fake = () => {
    const dir = mkdtempSync(join(tmpdir(), 'assistant-cli-'))
    const binary = join(dir, 'claude')
    writeFileSync(binary, FAKE_CLI)
    chmodSync(binary, 0o755)
    return { ...CONFIG, binary, cwd: dir }
  }

  for (const allowed of [true, false]) {
    it(`streams text, reports the tool call, asks permission and passes the answer (${allowed ? 'allowed' : 'refused'})`, async () => {
      const session = new AgentSession(fake(), null)
      const seen: string[] = []
      const result = await session.send('hi', {
        text: (delta, fresh) => seen.push(`${fresh ? '¶' : ''}${delta}`),
        thinking: (delta, fresh) => seen.push(`think ${fresh} ${delta}`),
        notice: (text) => seen.push(`notice ${text}`),
        toolStart: (id, name, input) => seen.push(`start ${id} ${name} ${String(input.file_path)}`),
        toolEnd: (id, ok, output) => seen.push(`end ${id} ${ok} ${output}`),
        ask: async (id, tool) => (seen.push(`ask ${id} ${tool}`), allowed)
      })
      session.kill()
      expect(result).toEqual({ sessionId: 'sess-1', model: 'claude-test', usage: { cost: 0.5, output: 5, context: 105, window: 1000 } })
      expect(seen).toEqual([
        'think true hmm', '¶Let me ', 'write.', 'start t1 Write /w/a.txt', 'ask t1 Write',
        `end t1 ${allowed} ${allowed ? 'written' : 'denied'}`, allowed ? '¶Done.' : '¶Skipped.', 'notice From the CLI'
      ])
    })
  }

  it('lists the slash commands the CLI offers', async () => {
    const session = new AgentSession(fake(), null)
    expect(await session.commands()).toEqual([{ name: 'compact', description: 'Shrink', hint: '' }])
    session.kill()
  })

  it('hands Claude the answers to its questions as the changed input', async () => {
    const session = new AgentSession(fake(), null)
    const result = await session.send('hi', {
      text: () => {}, thinking: () => {}, notice: () => {}, toolStart: () => {}, toolEnd: () => {},
      ask: async () => ({ file_path: '/w/a.txt', answers: { Q: 'A' } })
    })
    session.kill()
    expect(result.sessionId).toBe('sess-1')
  })

  it('a killed session ends its turn as cancelled', async () => {
    const session = new AgentSession(fake(), null)
    const turn = session.send('hi', { text: () => {}, thinking: () => {}, notice: () => {}, toolStart: () => {}, toolEnd: () => {}, ask: () => new Promise(() => {}) })
    setTimeout(() => session.kill(), 100)
    await expect(turn).rejects.toThrow('Đã hủy')
    expect(session.alive).toBe(false)
  })
})

describe('assistant full access and folder trust', () => {
  it('runs code mode like the terminal when given full access', () => {
    const args = agentArgs({ ...CONFIG, code: true, full: true }, null, 'new-id')
    expect(args.join(' ')).toContain('--setting-sources user,project,local --permission-mode auto')
    expect(args).toContain('--permission-prompt-tool')
    // Full access means nothing for a plain chat.
    expect(agentArgs({ ...CONFIG, full: true }, null, 'id')).toContain('--restricted')
  })

  it('tells Claude the source may be ahead of the running app and the user updates when they like', () => {
    for (const full of [true, false]) {
      const prompt = codePrompt('/p', 'app', '', full)
      expect(prompt).toContain('may be older')
      expect(prompt).toContain('Cập nhật ngay')
      expect(prompt).toContain('do not ask them to update right away')
    }
  })

  it('trusts a folder in Claude Code state without losing the rest of it', () => {
    const home = mkdtempSync(join(tmpdir(), 'trust-'))
    const before = process.env.HOME
    process.env.HOME = home
    try {
      writeFileSync(join(home, '.claude.json'), JSON.stringify({ keep: 1, projects: { '/a': { allowedTools: ['x'] }, '/b': { hasTrustDialogAccepted: true } } }))
      expect(isTrusted('/b/inner/deep')).toBe(true)
      expect(isTrusted('/a')).toBe(false)
      trustFolder('/a')
      expect(isTrusted('/a/sub')).toBe(true)
      const state = JSON.parse(readFileSync(join(home, '.claude.json'), 'utf8')) as { keep: number; projects: Record<string, object> }
      expect(state.keep).toBe(1)
      expect(state.projects['/a']).toEqual({ allowedTools: ['x'], hasTrustDialogAccepted: true })
    } finally {
      process.env.HOME = before
    }
  })
})

describe('assistant: file changes shown as a diff', () => {
  it('reads the change from Edit, MultiEdit and Write inputs', () => {
    expect(changeOf('Edit', { file_path: '/a.ts', old_string: 'x', new_string: 'y' })).toEqual({ path: '/a.ts', edits: [{ old: 'x', new: 'y' }] })
    expect(changeOf('Write', { file_path: '/b.ts', content: 'hi' })).toEqual({ path: '/b.ts', edits: [{ old: '', new: 'hi', line: 1 }] })
    expect(changeOf('MultiEdit', { file_path: '/c.ts', edits: [{ old_string: 'a', new_string: 'b' }] })?.edits).toEqual([{ old: 'a', new: 'b' }])
    expect(changeOf('Bash', { command: 'ls' })).toBeUndefined()
    expect(changeOf('Edit', { old_string: 'x' })).toBeUndefined()
  })

  it('marks removed and added lines, removed first', () => {
    expect(lineDiff('a\nb\nc', 'a\nB\nc\nd')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'removed', text: 'b' },
      { kind: 'added', text: 'B' },
      { kind: 'same', text: 'c' },
      { kind: 'added', text: 'd' }
    ])
    expect(lineDiff('', 'new\n')).toEqual([{ kind: 'added', text: 'new' }])
  })

  it('places an edit in the file with its line and a few unchanged lines around it', () => {
    const file = ['l1', 'l2', 'l3', 'l4', 'l5', 'old', 'l7', 'l8', 'l9', 'l10'].join('\n')
    const change = changeOf('Edit', { file_path: '/f', old_string: 'old', new_string: 'new' }, file)!
    expect(change.edits[0]).toEqual({ old: 'l3\nl4\nl5\nold\nl7\nl8\nl9', new: 'l3\nl4\nl5\nnew\nl7\nl8\nl9', line: 3 })
    expect(changeOf('Edit', { file_path: '/f', old_string: 'l1', new_string: 'x' }, file)!.edits[0]).toMatchObject({ line: 1, old: 'l1\nl2\nl3\nl4' })
    expect(changeOf('Edit', { file_path: '/f', old_string: 'missing', new_string: 'x' }, file)!.edits[0]).toEqual({ old: 'missing', new: 'x' })
    expect(changeOf('Write', { file_path: '/f', content: 'a' }, 'b')!.edits[0]).toEqual({ old: 'b', new: 'a', line: 1 })
  })

  it('counts added and removed lines', () => {
    expect(diffStats({ path: '/a', edits: [{ old: 'a\nb', new: 'a\nc\nd' }, { old: 'x', new: '' }] })).toEqual({ added: 2, removed: 2 })
  })
})

describe('assistant: to-do list', () => {
  const tool = (name: string, task: object, output = '') =>
    ({ type: 'tool' as const, id: Math.random().toString(), name, input: '', status: 'done' as const, output, task })
  const message = (blocks: ReturnType<typeof tool>[]) =>
    ({ id: 'm', chatId: 'c', role: 'assistant' as const, blocks, status: 'done' as const, error: null, model: null, usage: null, createdAt: '' })

  it('replays the task tools into the current list', () => {
    const list = taskList([
      message([tool('TaskCreate', { subject: 'Read code' }, 'Task #1 created successfully: Read code'), tool('TaskCreate', { subject: 'Fix' }, 'Task #2 created')]),
      message([tool('TaskUpdate', { id: '1', status: 'completed' }), tool('TaskUpdate', { id: '2', status: 'in_progress', subject: 'Fix bug' }), tool('TaskUpdate', { id: '9', status: 'completed' })])
    ])
    expect(list).toEqual([{ id: '1', subject: 'Read code', status: 'completed' }, { id: '2', subject: 'Fix bug', status: 'in_progress' }])
    expect(taskList([message([tool('TaskCreate', { subject: 'x' }, 'Task #3 created'), tool('TaskUpdate', { id: '3', status: 'deleted' })])])).toEqual([])
  })
})
