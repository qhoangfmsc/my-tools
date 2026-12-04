import { systemPreferences } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { check, claudeChecks, must } from '../../../core/main/diagnostics'
import { findBinary } from '../../../core/main/env'
import type { Diagnostic } from '../../../core/shared/types'
import type { Settings } from '../shared/types'
import { modelsDir, vadModel } from './env'

function file(path: string): string {
  if (!existsSync(path)) throw new Error(`Thiếu ${path}`)
  return path
}

export function runDiagnostics(settings: Settings): Promise<Diagnostic[]> {
  return Promise.all([
    check('whisper.cpp', 'brew install whisper-cpp', async () => must(findBinary('whisper-server'), 'whisper-server')),
    check('Model Whisper', 'npm run setup', async () => file(join(modelsDir(), settings.whisperModel))),
    check('Silero VAD', 'npm run setup', async () => file(vadModel())),
    check('FFmpeg (nhập file)', 'brew install ffmpeg', async () => must(findBinary('ffmpeg'), 'ffmpeg')),
    ...claudeChecks(),
    check('Quyền micro', 'System Settings → Privacy & Security → Microphone.', async () => {
      if (process.platform !== 'darwin') return 'Do hệ điều hành quản lý'
      const status = systemPreferences.getMediaAccessStatus('microphone')
      if (status !== 'granted') throw new Error(`Trạng thái: ${status}`)
      return 'Đã cấp'
    }, 'setup')
  ])
}
