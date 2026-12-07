import { systemPreferences } from 'electron'
import { existsSync } from 'node:fs'
import { check, claudeChecks, must } from '../../../core/main/diagnostics'
import { findBinary } from '../../../core/main/env'
import type { Diagnostic } from '../../../core/shared/types'
import { whisperModel } from '../../../core/main/env'
import { vadModel } from './env'

function file(path: string): string {
  if (!existsSync(path)) throw new Error(`Thiếu ${path}`)
  return path
}

export function runDiagnostics(): Promise<Diagnostic[]> {
  return Promise.all([
    check('whisper.cpp', 'brew install whisper-cpp', async () => must(findBinary('whisper-server'), 'whisper-server')),
    check('Model Whisper', 'npm run setup', async () => file(whisperModel())),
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
