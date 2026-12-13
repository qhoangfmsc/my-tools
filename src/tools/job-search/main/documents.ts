import { readFile, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { inspectBytes } from '../../../core/main/security/file-guard'
import { LIMITS } from '../shared/types'

export const DOCUMENT_TYPES = ['pdf', 'docx', 'txt', 'md']
const MAX_BYTES = 15 * 1024 * 1024

/** Extracts text from a CV or JD file, running entirely on the machine. */
export async function extractText(file: string): Promise<string> {
  if ((await stat(file)).size > MAX_BYTES) throw new Error('File quá lớn (tối đa 15 MB), hãy chọn file nhỏ hơn')
  const type = extname(file).slice(1).toLowerCase()
  if (!DOCUMENT_TYPES.includes(type)) throw new Error('Chỉ đọc được PDF, DOCX, TXT hoặc MD, hãy chọn file khác')
  const buffer = await readFile(file)
  inspectBytes(buffer, [type === 'pdf' || type === 'docx' ? type : 'text'])
  let text: string
  if (type === 'pdf') {
    const { extractText: pdfText, getDocumentProxy } = await import('unpdf')
    text = (await pdfText(await getDocumentProxy(new Uint8Array(buffer)), { mergePages: false })).text.join('\n\n')
  } else if (type === 'docx') {
    const mammoth = (await import('mammoth')).default
    text = (await mammoth.extractRawText({ buffer })).value
  } else {
    text = buffer.toString('utf8')
  }
  text = text.replace(/\u0000/g, '').replace(/\n{3,}/g, '\n\n').trim()
  if (!text) throw new Error('Không đọc được chữ trong file. File scan dạng ảnh chưa được hỗ trợ, hãy chọn file khác.')
  return text.slice(0, LIMITS.text)
}
