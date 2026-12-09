// electron render-art.cjs <output folder>: bundles art.tsx, runs in a hidden window, writes PNGs.
const { app, BrowserWindow } = require('electron')
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const out = resolve(process.argv.at(-1))
const temp = mkdtempSync(join(tmpdir(), 'garden-art-'))
app.setPath('userData', join(temp, 'profile'))
app.dock?.hide()

app.whenReady().then(async () => {
  const { build } = await import('vite')
  await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    esbuild: { jsx: 'automatic' },
    build: { outDir: temp, emptyOutDir: false, lib: { entry: join(__dirname, 'art.tsx'), formats: ['iife'], name: 'art', fileName: () => 'art.js' } }
  })
  const window = new BrowserWindow({ show: false })
  await window.loadURL('data:text/html,<meta charset="utf-8">')
  await window.webContents.executeJavaScript(`${readFileSync(join(temp, 'art.js'), 'utf8')};0`)
  const images = await window.webContents.executeJavaScript('window.renderArt()')
  mkdirSync(out, { recursive: true })
  for (const [name, url] of Object.entries(images)) writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'))
  console.log(`Exported ${Object.keys(images).length} images for the widget`)
  rmSync(temp, { recursive: true, force: true })
  app.exit(0)
}).catch((error) => {
  console.error(error)
  app.exit(1)
})
