import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { parseJson, type Ask } from '../src/tools/interview/main/ai'
import { extractText } from '../src/tools/interview/main/documents'

const dir = mkdtempSync(join(tmpdir(), 'phong van '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, dialog: {} }))

describe("reads the AI's answer", () => {
  const schema = z.object({ a: z.number() })
  it('ignores text and markdown around the JSON', () => {
    expect(parseJson('Đây ạ:\n```json\n{"a":1}\n```', schema)).toEqual({ a: 1 })
  })
  it('reports a clear error on a wrong format', () => {
    expect(() => parseJson('không có', schema)).toThrow('sai định dạng')
    expect(() => parseJson('{"a":"x"}', schema)).toThrow('sai định dạng')
  })
})

describe('reading files', () => {
  it('reads txt and docx, rejects unknown types and empty files', async () => {
    const txt = join(dir, 'cv.txt')
    writeFileSync(txt, 'Nguyễn Văn A\n\n\n\nReact')
    expect(await extractText(txt)).toBe('Nguyễn Văn A\n\nReact')
    writeFileSync(join(dir, 'a.exe'), 'x')
    await expect(extractText(join(dir, 'a.exe'))).rejects.toThrow('Chỉ đọc được')
    writeFileSync(join(dir, 'empty.txt'), '  ')
    await expect(extractText(join(dir, 'empty.txt'))).rejects.toThrow('Không đọc được chữ')
  })
  it.runIf(process.platform === 'darwin')('đọc được docx và pdf thật', async () => {
    const source = join(dir, 'src.txt')
    writeFileSync(source, 'Frontend Developer with React experience')
    const docx = join(dir, 'cv.docx')
    execFileSync('textutil', ['-convert', 'docx', '-inputencoding', 'UTF-8', '-output', docx, source])
    expect(await extractText(docx)).toContain('React experience')
    const pdf = join(dir, 'cv.pdf')
    writeFileSync(pdf, execFileSync('cupsfilter', [source], { stdio: ['ignore', 'pipe', 'ignore'] }))
    expect(await extractText(pdf)).toContain('React experience')
  }, 30_000)
})

describe('application flow', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('many CVs, JD from a link, questions by level, notes taken into account', async () => {
    const { cvs, jobs, notes, questions, topics } = await import('../src/tools/interview/main/repositories')
    const { importCv, removeCv, cvPath } = await import('../src/tools/interview/main/files')
    const { createService } = await import('../src/tools/interview/main/service')
    const replies: unknown[] = []
    const inputs: any[] = []
    const ask: Ask = async (_system, input, schema) => (inputs.push(input), schema.parse(replies.shift()))
    const service = createService(ask, () => 'vi')

    writeFileSync(join(dir, 'CV React.md'), 'React 3 năm')
    writeFileSync(join(dir, 'CV Node.txt'), 'Node 1 năm')
    const first = await importCv(join(dir, 'CV React.md'))
    const second = await importCv(join(dir, 'CV Node.txt'))
    await cvs.select(second.id, false)
    const stored = (await cvs.file(first.id)).file
    expect(existsSync(cvPath(stored))).toBe(true)

    await topics.ensure('React', 'tech')
    await notes.save(null, 'Bị hỏi về index')
    const reply = {
      title: 'FE – Acme', focus: [{ title: 'Index' }], jdSummary: ['React'], hr: { score: '140' },
      requirements: [{ title: 'Yêu cầu', score: 80 }], topics: [{ name: 'react', group: 'tech' }, { name: 'React', group: 'tech' }, { name: 'Database', group: 'lạ' }]
    }
    replies.push({ found: true, jd: 'Need React' }, reply)
    const job = await service.analyze(' https://example.com/jd ', async () => 'menu Need React footer')
    expect(job).toMatchObject({ sourceUrl: 'https://example.com/jd', jdText: 'Need React', cvNames: ['CV React'] })
    expect(job.analysis.hr.score).toBe(100)
    expect(job.analysis.topics.map((t) => t.name)).toEqual(['React', 'Database'])
    expect(inputs.at(-1)).toMatchObject({ experiences: ['Bị hỏi về index'] })

    replies.push({ found: false })
    await expect(service.analyze('https://example.com/login', async () => 'đăng nhập')).rejects.toThrow('đăng nhập')

    await cvs.select(second.id, true)
    replies.push(reply)
    const again = await service.reanalyze(job.id)
    expect(again.cvNames).toEqual(['CV React', 'CV Node'])
    expect(await jobs.list()).toHaveLength(1)

    const [react] = await topics.list()
    replies.push({ questions: [{ question: 'Q1', answer: 'A1', say: 'S', kind: 'situation' }] })
    await service.generate(react!.id, 'junior', job.id)
    await service.add({ topicId: react!.id, level: 'senior', question: 'Tự viết', answer: 'Có sẵn' }, job.id)
    replies.push({ answer: 'AI viết' })
    const written = await service.add({ topicId: react!.id, level: 'senior', question: 'Nhờ AI', answer: ' ' }, job.id)
    expect(written).toMatchObject({ answer: 'AI viết', manual: true, kind: 'theory' })

    replies.push({ questions: [{ topic: 'Database', group: 'basic', level: 'middle', question: 'Index?', answer: 'A' }] })
    const result = await service.fromNote((await notes.list())[0]!.id)
    expect(result.questions[0]).toMatchObject({ fromNote: true, level: 'middle' })

    await questions.star(result.questions[0]!.id, true)
    await jobs.delete(job.id)
    expect(await questions.list()).toHaveLength(4)
    await topics.delete(react!.id)
    expect((await questions.list()).map((q) => q.starred)).toEqual([true])
    await removeCv(first.id)
    expect(existsSync(cvPath(stored))).toBe(false)
  })
})
