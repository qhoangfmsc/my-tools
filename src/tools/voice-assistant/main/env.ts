import { join } from 'node:path'
import { modelsDir } from '../../../core/main/env'

export const vadModel = () => join(modelsDir(), 'silero_vad.onnx')
