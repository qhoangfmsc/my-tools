import { app } from 'electron'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

/** Bản đóng gói dùng model trong thư mục dữ liệu (scripts/install.sh chép sang). */
export const modelsDir = () =>
  process.env.MODELS_DIR || (app.isPackaged ? join(app.getPath('userData'), 'models') : join(app.getAppPath(), 'resources/whisper/models'))

export const vadModel = () => join(modelsDir(), 'silero_vad.onnx')

export function whisperModels(): string[] {
  try {
    return readdirSync(modelsDir()).filter((f) => /^ggml-.*\.bin$/.test(f) && !/\.en[.-]/.test(f))
  } catch {
    return []
  }
}
