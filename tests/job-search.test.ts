import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { parseJson, type Ask } from '../src/tools/job-search/main/ai'
import { extractText } from '../src/tools/job-search/main/documents'
import { dueSearch } from '../src/tools/job-search/main/finder'
import { jobsInEmail, sentBySite } from '../src/tools/job-search/main/mail-jobs'
import { jobsOnPage } from '../src/tools/job-search/main/page-data'
import { SEARCHERS } from '../src/tools/job-search/main/sources'
import { fitOf, leftOut, salaryMillions } from '../src/tools/job-search/shared/match'
import { htmlToText, matchesKeyword, matchesLocation, SITES, siteOf } from '../src/tools/job-search/shared/posts'
import { DEFAULT_SEARCH } from '../src/tools/job-search/shared/types'

const dir = mkdtempSync(join(tmpdir(), 'job search '))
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
  it.runIf(process.platform === 'darwin')('reads a real docx and pdf', async () => {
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
    const { cvs, notes, questions, reports, topics } = await import('../src/tools/job-search/main/repositories')
    const { importCv, removeCv, cvPath } = await import('../src/tools/job-search/main/files')
    const { createService } = await import('../src/tools/job-search/main/service')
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
    expect(await reports.list()).toHaveLength(1)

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
    await reports.delete(job.id)
    expect(await questions.list()).toHaveLength(4)
    await topics.delete(react!.id)
    expect((await questions.list()).map((q) => q.starred)).toEqual([true])
    await removeCv(first.id)
    expect(existsSync(cvPath(stored))).toBe(false)
  })

  it('adds only new posts, keeps dismissed ones away and tracks an application', async () => {
    const { posts, reports } = await import('../src/tools/job-search/main/repositories')
    const { runSearch, searchSettings } = await import('../src/tools/job-search/main/finder')
    const found = [{ jobId: 1, jobTitle: 'React Dev', jobUrl: 'https://vnw.test/1', companyName: 'Acme', jobRequirement: '<p>React</p>' }]
    const get = (async (url: string) => {
      if (!String(url).includes('vietnamworks')) return new Response('', { status: 500 })
      return new Response(JSON.stringify({ data: found }))
    }) as typeof fetch
    await expect(runSearch(get)).rejects.toThrow('Tiêu chí')
    await searchSettings.update({ keywords: ['react'], sources: ['vietnamworks', 'topdev'] })

    expect(await runSearch(get)).toEqual({ added: 1, failed: ['TopDev'] })
    expect((await runSearch(get)).added).toBe(0)
    const [post] = await posts.list()
    expect(post).toMatchObject({ source: 'vietnamworks', stage: 'found', seen: false, starred: false })
    await posts.star(post!.id, true)
    expect((await posts.list())[0]).toMatchObject({ starred: true, seen: true })

    const applied = await posts.stage(post!.id, 'applied', new Date(2026, 11, 12))
    expect((await posts.stage(post!.id, 'failed', new Date(2026, 11, 20))).appliedAt).toBe(applied.appliedAt)
    const { createService } = await import('../src/tools/job-search/main/service')
    const reply = { title: 'React Dev – Acme', focus: [{ title: 'F' }], jdSummary: ['S'], hr: {}, requirements: [{ title: 'R' }], topics: [{ name: 'React', group: 'tech' }] }
    const service = createService(async (_system, _input, schema) => schema.parse(reply), () => 'vi')
    const report = await service.analyzePost(post!.id)
    expect(report).toMatchObject({ postId: post!.id, sourceUrl: 'https://vnw.test/1' })
    expect((await service.reanalyze(report.id)).postId).toBe(post!.id)

    const pasted = await reports.save(null, { title: 'QA – Beta', jdText: 'jd', sourceUrl: '', postId: '', cvs: [], analysis: report.analysis })
    const tracked = await service.track(pasted.id)
    expect(tracked.post).toMatchObject({ title: 'QA', company: 'Beta', source: 'manual', stage: 'saved' })
    expect(tracked.report.postId).toBe(tracked.post.id)
    await posts.stage(tracked.post.id, 'hidden', new Date())
    await reports.delete(pasted.id)
    await reports.delete(report.id)

    const card = { key: 'itviec:x-1234', source: 'itviec' as const, url: 'https://itviec.com/it-jobs/x-1234', title: 'X', company: 'Co', location: '', salary: '', jd: '', postedAt: '', keyword: 'react' }
    expect(await posts.merge([card])).toEqual({ added: 1, updated: 0 })
    const listed = (await posts.list()).find((p) => p.source === 'itviec')!
    await expect(service.analyzePost(listed.id)).rejects.toThrow('Lấy JD')
    expect(await posts.merge([{ ...card, jd: 'Need React', salary: '1000 USD' }])).toEqual({ added: 0, updated: 1 })
    expect(await posts.get(listed.id)).toMatchObject({ jd: 'Need React', salary: '1000 USD' })
    await posts.stage(listed.id, 'hidden', new Date())
    expect(await posts.merge([card])).toEqual({ added: 0, updated: 0 })

    // With Gmail connected the alerts are read too, even without any keyword.
    const { db } = await import('../src/core/main/database/client')
    await db().appSetting.create({ data: { key: 'job-search-mail', value: { address: 'someone@gmail.com' } } })
    await searchSettings.update({ keywords: [] })
    const emailed = { ...card, key: 'topcv:77', source: 'topcv' as const, title: 'From email' }
    expect(await runSearch(get, new Date(), async () => [emailed])).toEqual({ added: 1, failed: [] })
    await searchSettings.update({ keywords: ['react'] })
    expect((await runSearch(get, new Date(), async () => Promise.reject(new Error('offline')))).failed).toEqual(['Gmail', 'TopDev'])
    await posts.stage((await posts.list()).find((p) => p.title === 'From email')!.id, 'hidden', new Date())

    await posts.stage(post!.id, 'hidden', new Date())
    expect((await runSearch(get)).added).toBe(0)
    expect(await posts.list()).toEqual([])
    expect(await reports.list()).toEqual([])
  })
})

describe('job posts and search results', () => {
  it('reads salaries in the ways sites write them', () => {
    expect(salaryMillions('30tr-50tr ₫/tháng')).toBe(50)
    expect(salaryMillions('15 - 25 triệu')).toBe(25)
    expect(salaryMillions('1.000 - 2.000 USD')).toBe(50)
    expect(salaryMillions('$1,000')).toBe(25)
    expect(salaryMillions('20,000,000 - 30,000,000 VND')).toBe(30)
    expect(salaryMillions('Thoả thuận')).toBeNull()
    expect(salaryMillions('')).toBeNull()
  })
  it('colours jobs by position, skills and pay, and leaves out places and words not wanted', () => {
    const profile = { ...DEFAULT_SEARCH, keywords: ['Frontend Developer'], skills: ['React', 'Vue'], minSalary: 30, places: ['hanoi' as const], excluded: ['Intern'] }
    const job = { title: 'Front-end Developer', jd: 'Need ReactJS', salary: '', location: 'Ha Noi' }
    expect(fitOf(job, profile)).toEqual({ fit: 'great', matched: ['React'] })
    expect(fitOf({ ...job, jd: '' }, profile).fit).toBe('partial')
    expect(fitOf({ ...job, title: 'QA' }, profile).fit).toBe('partial')
    expect(fitOf({ ...job, salary: '10 - 20 triệu' }, profile).fit).toBe('')
    expect(leftOut(job, profile)).toBe(false)
    expect(leftOut({ ...job, location: 'Ho Chi Minh' }, profile)).toBe(true)
    expect(leftOut({ ...job, title: 'Intern Frontend' }, profile)).toBe(true)
  })
  it('reads an email only when Gmail confirms the site sent it', () => {
    const itviec = SITES[0]
    const verdict = (value: string) => [{ key: 'authentication-results', value }]
    expect(sentBySite(itviec, verdict('mx.google.com; dkim=pass header.i=@itviec.com header.s=x; spf=pass'))).toBe(true)
    expect(sentBySite(itviec, verdict('mx.google.com; dmarc=pass (p=NONE) header.from=mail.itviec.com'))).toBe(true)
    expect(sentBySite(itviec, verdict('mx.google.com; dkim=pass header.i=@evil.com; dmarc=fail header.from=itviec.com'))).toBe(false)
    expect(sentBySite(itviec, verdict('evil.com; dkim=pass header.i=@itviec.com'))).toBe(false)
    expect(sentBySite(itviec, [...verdict('mx.google.com; dkim=fail header.i=@itviec.com'), ...verdict('mx.google.com; dkim=pass header.i=@itviec.com')])).toBe(false)
    expect(sentBySite(itviec, [])).toBe(false)
    expect(sentBySite(itviec, verdict('mx.google.com; spf=pass smtp.mailfrom="a; dkim=pass header.d=itviec.com"@evil.com'))).toBe(false)
    expect(sentBySite(itviec, verdict('mx.google.com; dkim=pass header.d=itviec.com'))).toBe(true)
  })
  it('finds jobs behind click counters only where a salary follows', () => {
    const mail = `<a href="https://t.example.com/a"><img></a><a href="https://t.example.com/b">Senior React Developer</a>
      <div><a href="https://t.example.com/c">Acme Technology</a></div><div>2,000 USD</div><div>Ha Noi</div>
      <a href="https://t.example.com/d">Unsubscribe from these emails</a><div>1,000 USD</div>`
    expect(jobsInEmail('jobs@itviec.com', mail)).toMatchObject([
      { title: 'Senior React Developer', company: 'Acme Technology', salary: '2,000 USD', location: 'Ha Noi', url: 'https://t.example.com/b' }
    ])
  })
  it('reads the jobs of an alert email without opening any link', () => {
    const linkedin = `<table><tr><td><a href="https://www.linkedin.com/comm/jobs/view/3999/?trackingId=x&amp;a=1"><img></a></td>
      <td><a href="https://www.linkedin.com/comm/jobs/view/3999/?t=2">React Developer</a><p>Acme · Ho Chi Minh City</p></td></tr>
      <tr><td><a href="https://www.linkedin.com/comm/jobs/view/4000/">Node Developer</a><p>Beta · Hanoi</p><p>$1,000 - $2,000</p></td></tr></table>
      <a href="https://www.linkedin.com/e/unsubscribe?x=1">Unsubscribe</a>`
    expect(jobsInEmail('jobalerts-noreply@linkedin.com', linkedin)).toMatchObject([
      { key: 'linkedin:3999', url: 'https://www.linkedin.com/jobs/view/3999', title: 'React Developer', company: 'Acme', location: 'Ho Chi Minh City', salary: '' },
      { key: 'linkedin:4000', title: 'Node Developer', company: 'Beta', salary: '$1,000 - $2,000' }
    ])
    // A whole card inside one link, behind a click-counting address.
    const wrapped = `<a href="https://click.example.com/r?u=${encodeURIComponent('https://itviec.com/it-jobs/react-dev-acme-4821?utm=1')}">
      <h3>React Dev</h3><div>Acme</div><div>2,000 USD</div><div>Ha Noi</div></a><a href="https://itviec.com/it-jobs/react-dev-acme-4821">View job</a>`
    expect(jobsInEmail('no-reply@mail.itviec.com', wrapped)).toMatchObject([
      { key: 'itviec:react-dev-acme-4821', url: 'https://itviec.com/it-jobs/react-dev-acme-4821', title: 'React Dev', company: 'Acme', salary: '2,000 USD', location: 'Ha Noi' }
    ])
    expect(jobsInEmail('jobs@itviec.com.evil.test', wrapped)).toEqual([])
  })
  it('recognises one posting on each browsed site, not a search page', () => {
    const id = (url: string) => new RegExp(siteOf(url)!.job).exec(url)?.[1]
    expect(id('https://itviec.com/it-jobs/senior-react-developer-acme-4821?lab=1')).toBe('senior-react-developer-acme-4821')
    expect(id('https://itviec.com/it-jobs/react/ho-chi-minh-hcm')).toBeUndefined()
    expect(id('https://www.topcv.vn/viec-lam/react-developer/1234567.html?ta=1')).toBe('1234567')
    expect(id('https://www.topcv.vn/brand/acme/tuyen-dung/react-developer-j7654.html')).toBe('7654')
    expect(id('https://www.topcv.vn/tim-viec-lam-react')).toBeUndefined()
    expect(id('https://www.linkedin.com/jobs/view/react-developer-at-acme-3999/')).toBe('3999')
    expect(siteOf('https://itviec.com.evil.test/it-jobs/a-1234')).toBeUndefined()
    expect(SITES[0].search('React Native', 'hanoi')).toBe('https://itviec.com/it-jobs/react-native/ha-noi')
  })
  it('cleans what was read off a page, and completes a listed job from its own page', () => {
    const listed = { id: '1', url: 'https://www.topcv.vn/viec-lam/a/1.html?ta=x', title: 'React Dev React Dev with verification', company: 'Acme', salary: 'Sign in to view salary', location: 'Ha Noi' }
    const [job] = jobsOnPage('topcv', { cards: [listed, { id: '2', url: 'not a url' }], detail: null })
    expect(job).toMatchObject({ key: 'topcv:1', url: 'https://www.topcv.vn/viec-lam/a/1.html', title: 'React Dev', salary: '', jd: '' })
    const data = { title: 'React Developer', description: '&lt;p&gt;Build UI&lt;/p&gt;', hiringOrganization: { name: 'Acme Co' }, datePosted: '2026-12-01', baseSalary: { currency: 'USD', value: { minValue: 1000, maxValue: 2000 } } }
    const [full] = jobsOnPage('topcv', { cards: [], detail: { ...listed, title: 'x', salary: '', data, body: '' } })
    expect(full).toMatchObject({ title: 'React Developer', company: 'Acme Co', jd: 'Build UI', salary: '1.000 - 2.000 USD' })
  })
  it('turns HTML into readable text', () => {
    expect(htmlToText('<p>Y&ecirc;u c&#7847;u:&nbsp;</p><ul><li><span>React &amp; Node</span></li></ul><script>x()</script>')).toBe('Yêu cầu:\n\n- React & Node')
  })
  it('matches places whatever the spelling, and whole keyword words only', () => {
    expect(matchesLocation('Thành phố Hồ Chí Minh', ['ho-chi-minh'])).toBe(true)
    expect(matchesLocation('Ha Noi', ['hanoi', 'remote'])).toBe(true)
    expect(matchesLocation('Ha Noi', ['da-nang'])).toBe(false)
    expect(matchesLocation('', ['da-nang'])).toBe(true)
    expect(matchesKeyword('Senior Front-end Engineer (ReactJS)', 'Frontend Engineer')).toBe(true)
    expect(matchesKeyword('Lập trình viên React.js', 'react')).toBe(true)
    expect(matchesKeyword('Lập trình viên Frontend', 'Frontend Engineer')).toBe(true)
    expect(matchesKeyword('Frontend Engineer', 'Frontend Developer')).toBe(true)
    expect(matchesKeyword('Senior React Developer', 'react developer')).toBe(true)
    expect(matchesKeyword('Reaction Engineer', 'react')).toBe(false)
  })
  it('searches once a day from the morning, catching up a day the app was closed', () => {
    const settings = { ...DEFAULT_SEARCH, keywords: ['react'] }
    const at = (day: number, hour: number) => new Date(2026, 11, day, hour)
    const ran = (day: number, hour: number) => ({ ...settings, lastRunAt: at(day, hour).toISOString() })
    expect(dueSearch(settings, at(12, 9))).toBe(true)
    expect(dueSearch(settings, at(12, 7))).toBe(false)
    expect(dueSearch(ran(12, 8), at(12, 23))).toBe(false)
    expect(dueSearch(ran(12, 8), at(13, 8))).toBe(true)
    expect(dueSearch(ran(9, 20), at(12, 15))).toBe(true)
    expect(dueSearch({ ...settings, daily: false }, at(12, 9))).toBe(false)
    expect(dueSearch({ ...settings, keywords: [] }, at(12, 9))).toBe(false)
    expect(dueSearch({ ...settings, keywords: [] }, at(12, 9), true)).toBe(true)
  })
  it('reads each site and drops entries it cannot understand', async () => {
    const reply = (body: unknown) => (async () => new Response(JSON.stringify(body))) as typeof fetch
    const [vnw, ...rest] = await SEARCHERS.vietnamworks(['react'], reply({ data: [
      { jobId: 1, jobTitle: 'React Dev', jobUrl: 'https://vnw.test/1', companyName: 'Acme', jobRequirement: '<p>React</p>', workingLocations: [{ cityName: 'Ha Noi' }] },
      { jobTitle: 'broken' }
    ] }))
    expect(rest).toEqual([])
    expect(vnw).toMatchObject({ key: 'vietnamworks:1', company: 'Acme', location: 'Ha Noi', jd: 'Yêu cầu\nReact' })
    const [dev] = await SEARCHERS.topdev(['react'], reply({ data: [
      { id: '2', title: 'FE', detail_url: 'https://topdev.test/2', salary: { value: '2******* VND' }, published: { datetime: '00:00:00 01-12-2026' } }
    ] }))
    expect(dev).toMatchObject({ key: 'topdev:2', salary: '' })
    expect(dev!.postedAt.slice(0, 10)).toBe('2026-12-01')
    const remote = await SEARCHERS.remotive(['react'], reply({ jobs: [
      { id: 3, url: 'https://remotive.test/3', title: 'React Engineer' }, { id: 4, url: 'https://remotive.test/4', title: 'Sales' }
    ] }))
    expect(remote.map((j) => j.key)).toEqual(['remotive:3'])
  })
})
