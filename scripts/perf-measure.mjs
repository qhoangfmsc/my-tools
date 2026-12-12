// Measures a page in a visible Chrome window: CPU per process, memory, DOM size and style/layout counts for each step.
// Usage: node scripts/perf-measure.mjs <url> [label=javascript ...]
// Each step runs its JavaScript in the page (click a button, switch a tab), waits to settle, then samples for 10 seconds.
// Run it several times to learn the noise. Only the Chrome started here is stopped, by its process handle.
import { execFileSync, spawn } from 'node:child_process'

const [url, ...steps] = process.argv.slice(2)
if (!url) throw new Error('Usage: node scripts/perf-measure.mjs <url> [label=javascript ...]')
const PORT = 9333
const PROFILE = '/tmp/perf-measure-profile'
const SETTLE_MS = 5000
const SAMPLE_MS = 10_000
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--no-default-browser-check', '--window-size=1100,820', '--window-position=60,40', url
], { stdio: 'ignore' })

/** A minimal DevTools protocol client. */
function connect(address) {
  const socket = new WebSocket(address)
  const waiting = new Map()
  let next = 0
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data)
    if (data.id && waiting.has(data.id)) {
      waiting.get(data.id)(data.result)
      waiting.delete(data.id)
    }
  }
  const ready = new Promise((resolve) => (socket.onopen = resolve))
  const send = (method, params = {}) => new Promise((resolve) => {
    waiting.set(++next, resolve)
    socket.send(JSON.stringify({ id: next, method, params }))
  })
  return { ready, send, close: () => socket.close() }
}

try {
  let page
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(500)
    page = await fetch(`http://localhost:${PORT}/json`).then((r) => r.json()).then((list) => list.find((t) => t.type === 'page' && t.url.startsWith(url.split('?')[0]))).catch(() => undefined)
  }
  if (!page) throw new Error('The page did not open')
  const tab = connect(page.webSocketDebuggerUrl)
  const browser = connect((await fetch(`http://localhost:${PORT}/json/version`).then((r) => r.json())).webSocketDebuggerUrl)
  await Promise.all([tab.ready, browser.ready])
  for (const domain of ['Page.enable', 'Runtime.enable', 'Performance.enable']) await tab.send(domain)
  // Without focus the app's own frame clock slows down and the numbers would be too low.
  await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await tab.send('Page.bringToFront')
  await sleep(3000)

  const processes = async () => (await browser.send('SystemInfo.getProcessInfo')).processInfo
  const metrics = async () => Object.fromEntries((await tab.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const pids = (type) => execFileSync('ps', ['-axo', 'pid=,args=']).toString().split('\n')
    .filter((line) => line.includes(`user-data-dir=${PROFILE}`) && line.includes(`--type=${type}`)).map((line) => Number(line.trim().split(/\s+/)[0]))
  const footprint = (pid) => {
    const found = /Footprint:\s+([\d.]+) (KB|MB|GB)/.exec(execFileSync('/usr/bin/footprint', [String(pid)]).toString())
    return found ? Number(found[1]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[found[2]] : 0
  }
  const mb = (list) => Math.round(list.reduce((sum, pid) => sum + footprint(pid), 0))

  const list = steps.length ? steps : ['now=void 0']
  for (const step of list) {
    const at = step.indexOf('=')
    const label = step.slice(0, at)
    await tab.send('Runtime.evaluate', { expression: step.slice(at + 1), awaitPromise: true })
    await sleep(SETTLE_MS)
    const [before, metricsBefore] = [await processes(), await metrics()]
    const started = Date.now()
    await sleep(SAMPLE_MS)
    const [after, metricsAfter] = [await processes(), await metrics()]
    const seconds = (Date.now() - started) / 1000
    const cpu = {}
    for (const p of after) {
      const was = before.find((x) => x.id === p.id && x.type === p.type)
      if (was) cpu[p.type] = (cpu[p.type] ?? 0) + ((p.cpuTime - was.cpuTime) / seconds) * 100
    }
    const perSecond = (name) => Math.round((metricsAfter[name] - metricsBefore[name]) / seconds)
    console.log(JSON.stringify({
      step: label, rendererCpuPercent: Math.round(cpu.renderer ?? 0), gpuCpuPercent: Math.round(cpu.GPU ?? 0),
      rendererMB: mb(pids('renderer')), gpuMB: mb(pids('gpu-process')),
      domNodes: (await tab.send('Memory.getDOMCounters')).nodes, styleRecalcsPerSecond: perSecond('RecalcStyleCount'), layoutsPerSecond: perSecond('LayoutCount')
    }))
  }
  tab.close()
  browser.close()
} finally {
  chrome.kill()
}
