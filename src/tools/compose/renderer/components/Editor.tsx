import { Bold, Heading, Italic, List, Redo2, RemoveFormatting, Strikethrough, Underline, Undo2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { htmlToText } from '../../shared/text'
import { cleanHtml } from '../sanitize'
import { Tool } from './ui'

/** Chữ đang bôi đen trong lời gần nhất (một dòng, ngắn): dùng đặt tên đoạn ghi âm. */
let selected = ''
export const selectedLyrics = () => selected

type Marks = { bold: boolean; italic: boolean; underline: boolean; strike: boolean; list: boolean; heading: boolean }
const NONE: Marks = { bold: false, italic: false, underline: false, strike: false, list: false, heading: false }

/**
 * Khung soạn lời: contentEditable với vài định dạng đơn giản. Không điều khiển bằng state
 * (nội dung nạp một lần, sau đó trình duyệt giữ) nên con trỏ và undo không bị phá khi lưu.
 */
export function Editor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [marks, setMarks] = useState<Marks>(NONE)
  const [empty, setEmpty] = useState(!htmlToText(html))

  useLayoutEffect(() => {
    box.current!.innerHTML = cleanHtml(html)
    document.execCommand('defaultParagraphSeparator', false, 'div')
    return () => void (selected = '')
    // Nạp một lần: các lần lưu sau trả về cùng nội dung này.
  }, [])

  // Theo dõi con trỏ để sáng đúng nút (đậm, nghiêng…) ở chỗ đang đứng.
  useEffect(() => {
    const update = () => {
      const el = box.current
      const sel = window.getSelection()
      if (!el || !sel?.anchorNode || !el.contains(sel.anchorNode)) return
      selected = sel.isCollapsed ? '' : (sel.toString().split('\n').find((l) => l.trim()) ?? '').trim().slice(0, 40)
      const q = (c: string) => document.queryCommandState(c)
      const heading = String(document.queryCommandValue('formatBlock')).toLowerCase() === 'h3'
      // Trình duyệt coi tên đoạn (h3) là chữ đậm; đó là kiểu của tên đoạn chứ không phải người dùng bấm In đậm.
      setMarks({ bold: q('bold') && !heading, italic: q('italic'), underline: q('underline'), strike: q('strikeThrough'), list: q('insertUnorderedList'), heading })
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  const sync = () => {
    const el = box.current!
    onChange(el.innerHTML)
    setEmpty(!el.textContent && !el.querySelector('li'))
  }
  const run = (command: string, value?: string) => {
    box.current?.focus()
    document.execCommand(command, false, value)
    sync()
  }

  return (
    <div className="rounded-[20px] border border-black/10 bg-white focus-within:border-brand/60">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-t-[20px] border-b border-black/5 bg-petal p-1.5">
        <Tool keepFocus icon={Undo2} tip={{ title: 'Hoàn tác', keys: 'Command+Z' }} onClick={() => run('undo')} />
        <Tool keepFocus icon={Redo2} tip={{ title: 'Làm lại', keys: 'Command+Shift+Z' }} onClick={() => run('redo')} />
        <span className="mx-1 h-4 w-px bg-black/10" />
        <Tool keepFocus icon={Bold} on={marks.bold} tip={{ title: 'In đậm', keys: 'Command+B' }} onClick={() => run('bold')} />
        <Tool keepFocus icon={Italic} on={marks.italic} tip={{ title: 'In nghiêng', keys: 'Command+I' }} onClick={() => run('italic')} />
        <Tool keepFocus icon={Underline} on={marks.underline} tip={{ title: 'Gạch chân', keys: 'Command+U' }} onClick={() => run('underline')} />
        <Tool keepFocus icon={Strikethrough} on={marks.strike} tip={{ title: 'Gạch ngang' }} onClick={() => run('strikeThrough')} />
        <span className="mx-1 h-4 w-px bg-black/10" />
        <Tool keepFocus icon={Heading} on={marks.heading} tip={{ title: 'Tên đoạn', hint: 'Dòng tiêu đề như Verse, Chorus, Bridge' }} onClick={() => run('formatBlock', marks.heading ? 'div' : 'h3')} />
        <Tool keepFocus icon={List} on={marks.list} tip={{ title: 'Danh sách' }} onClick={() => run('insertUnorderedList')} />
        <Tool keepFocus icon={RemoveFormatting} tip={{ title: 'Xóa định dạng', hint: 'Đưa đoạn đang chọn về chữ thường' }} onClick={() => { run('removeFormat'); run('formatBlock', 'div') }} />
      </div>
      <div className="relative">
        {empty && <p className="pointer-events-none absolute top-3 left-3.5 text-[15px] text-neutral-400">Viết lời, ý tưởng, hợp âm ở đây…</p>}
        <div ref={box} contentEditable suppressContentEditableWarning spellCheck={false} role="textbox" aria-multiline="true" aria-label="Lời bài hát"
          className="compose-editor" onInput={sync}
          // Dán thành chữ thuần: không mang theo phông, màu, nền của nơi khác.
          onPaste={(e) => {
            e.preventDefault()
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
          }}
          onDrop={(e) => e.preventDefault()} />
      </div>
    </div>
  )
}
