/**
 * Every file that comes from outside is looked at before the app reads, copies or plays it: a program or script is refused
 * whatever it is called, the content must be what the name claims, and documents must carry nothing that runs.
 * A basic check of the file's shape, not an antivirus.
 */
import { open, stat } from 'node:fs/promises'

export type FileKind = 'pdf' | 'docx' | 'text' | 'audio' | 'video'

const NAMES: Record<FileKind, string> = { pdf: 'PDF', docx: 'DOCX', text: 'văn bản', audio: 'âm thanh', video: 'video' }
/** Enough to recognise any of the formats. */
const HEAD_BYTES = 64
/** A document that unpacks to more than this is built to exhaust the machine. */
const UNPACKED_LIMIT = 200 * 1024 * 1024

const starts = (bytes: Buffer, text: string, at = 0) => bytes.subarray(at, at + text.length).toString('latin1') === text

/** Mach-O, ELF, Windows programs and scripts. */
function isProgram(head: Buffer): boolean {
  const magic = head.length >= 4 ? head.readUInt32BE(0) : 0
  return [0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0x7f454c46].includes(magic) || starts(head, 'MZ') || starts(head, '#!')
}

const isFrameSync = (head: Buffer) => head[0] === 0xff && (head[1]! & 0xe0) === 0xe0
const isContainer = (head: Buffer) => starts(head, 'ftyp', 4) || starts(head, '\x1aE\xdf\xa3')

const SHAPES: Record<Exclude<FileKind, 'text' | 'pdf' | 'docx'>, (head: Buffer) => boolean> = {
  audio: (head) => starts(head, 'ID3') || isFrameSync(head) || (starts(head, 'RIFF') && starts(head, 'WAVE', 8)) || starts(head, 'fLaC')
    || starts(head, 'OggS') || starts(head, 'FORM') || isContainer(head),
  video: (head) => isContainer(head) || (starts(head, 'RIFF') && starts(head, 'AVI ', 8))
}

/** Scripts, program launches and attached files inside a PDF. */
const PDF_ACTIVE = /\/(JavaScript|Launch|EmbeddedFile)(?![A-Za-z0-9])|\/JS\s*(\(|<|\d+\s+\d+\s+R)/

/** Names and unpacked size of a ZIP's entries, read from its directory without unpacking anything. */
function zipEntries(bytes: Buffer) {
  const names: string[] = []
  let size = 0
  for (let at = bytes.indexOf('PK\x01\x02', 0, 'latin1'); at >= 0 && at + 46 <= bytes.length; at = bytes.indexOf('PK\x01\x02', at + 46, 'latin1')) {
    size += bytes.readUInt32LE(at + 24)
    names.push(bytes.subarray(at + 46, at + 46 + bytes.readUInt16LE(at + 28)).toString('utf8'))
  }
  return { names, size }
}

/** Why a document is not safe to open, or '' when nothing is wrong. */
function danger(bytes: Buffer, kind: FileKind): string {
  if (kind === 'pdf' && PDF_ACTIVE.test(bytes.toString('latin1'))) return 'PDF này chứa mã tự chạy hoặc file đính kèm'
  if (kind !== 'docx') return ''
  const { names, size } = zipEntries(bytes)
  if (names.some((name) => /vbaProject\.bin$|\.(exe|dll|scr|bat|cmd|vbs|js|sh|command|app)$/i.test(name))) return 'File Word này chứa macro hoặc chương trình'
  return size > UNPACKED_LIMIT ? 'File này nén bất thường' : ''
}

function shaped(bytes: Buffer, kind: FileKind): boolean {
  if (kind === 'pdf') return bytes.subarray(0, 1024).includes('%PDF-')
  if (kind === 'docx') return starts(bytes, 'PK\x03\x04') && zipEntries(bytes).names.some((name) => name.startsWith('word/'))
  if (kind === 'text') return !bytes.includes(0)
  return SHAPES[kind](bytes)
}

/**
 * Throws unless the content is one of `kinds` and harmless. Documents need the whole file; audio and video only its first
 * bytes.
 */
export function inspectBytes(data: Uint8Array, kinds: FileKind[]): FileKind {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  if (isProgram(bytes)) throw new Error('Đã chặn: đây là chương trình hoặc script, không phải tài liệu hay media. Đừng mở nó, hãy chọn file khác')
  const kind = kinds.find((k) => shaped(bytes, k))
  if (!kind) throw new Error(`Đã chặn: nội dung không phải ${kinds.map((k) => NAMES[k]).join(' hoặc ')} như tên file (có thể bị đổi đuôi), hãy chọn file khác`)
  const reason = danger(bytes, kind)
  if (reason) throw new Error(`Đã chặn: ${reason}. Hãy xuất lại thành file sạch (In → Lưu thành PDF) rồi chọn lại`)
  return kind
}

/** `inspectBytes` for audio or video on disk, without loading a large file. */
export async function inspectMedia(path: string, kinds: ('audio' | 'video')[]): Promise<void> {
  if (!(await stat(path)).isFile()) throw new Error('Đây không phải file, hãy chọn một file')
  const file = await open(path)
  try {
    const head = Buffer.alloc(HEAD_BYTES)
    const { bytesRead } = await file.read(head, 0, HEAD_BYTES, 0)
    inspectBytes(head.subarray(0, bytesRead), kinds)
  } finally {
    await file.close()
  }
}
