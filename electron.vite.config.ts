import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { dirname, resolve } from 'node:path'
import { fingerprint } from './src/core/main/update/fingerprint'

export default defineConfig({
  main: {
    // The packaged build uses this to tell whether the source has changed.
    define: {
      __BUILD__: JSON.stringify({
        projectDir: __dirname,
        nodeDir: dirname(process.execPath),
        fingerprint: fingerprint(__dirname),
        builtAt: new Date().toISOString()
      })
    },
    build: { rollupOptions: { input: resolve(__dirname, 'src/core/main/index.ts') } }
  },
  preload: {
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/core/preload/index.ts'), tab: resolve(__dirname, 'src/core/preload/tab.ts'), notice: resolve(__dirname, 'src/core/preload/notice.ts'), avatar: resolve(__dirname, 'src/tools/avatar/preload-stage.ts') },
        output: { format: 'cjs', entryFileNames: '[name].cjs' }
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/core/renderer'),
    build: { rollupOptions: { input: { index: resolve(__dirname, 'src/core/renderer/index.html'), tab: resolve(__dirname, 'src/core/renderer/tab.html'), notice: resolve(__dirname, 'src/core/renderer/notice.html'), avatar: resolve(__dirname, 'src/core/renderer/avatar.html'), web: resolve(__dirname, 'src/core/renderer/web.html') } } },
    plugins: [react(), tailwindcss()]
  }
})
