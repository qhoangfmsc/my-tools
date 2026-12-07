import { app } from 'electron'
import { join } from 'node:path'

/** Bản đóng gói dùng model trong thư mục dữ liệu (scripts/install.sh chép sang). */
export const modelsDir = () =>
  process.env.MODELS_DIR || (app.isPackaged ? join(app.getPath('userData'), 'models') : join(app.getAppPath(), 'resources/whisper/models'))

export const vadModel = () => join(modelsDir(), 'silero_vad.onnx')

export const whisperModel = () => join(modelsDir(), 'ggml-small.bin')
