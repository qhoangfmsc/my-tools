import { Bold, Heading, Italic, List, Redo2, RemoveFormatting, Strikethrough, Underline, Undo2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { htmlToText } from '../../shared/text'
import { cleanHtml } from '../sanitize'
import { Tool } from './ui'

type Marks = { bold: boolean; italic: boolean; underline: boolean; strike: boolean; list: boolean; heading: boolean }
const NONE: Marks = { bold: false, italic: false, underline: false, strike: false, list: false, heading: false }

/**
 * Lyrics editor: contentEditable with a few simple formats. Not controlled by state
 * (content is loaded once, then the browser holds it) so the caret and undo are not broken on save.
 */
export function Editor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [marks, setMarks] = useState<Marks>(NONE)
  const [empty, setEmpty] = useState(!htmlToText(html))

  useLayoutEffect(() => {
    box.current!.innerHTML = cleanHtml(html)
    document.execCommand('defaultParagraphSeparator', false, 'div')
    // Load once: later saves return this same content.
  }, [])

  // Tracks the caret to light the right button (bold, italic…) at the place being edited.
  useEffect(() => {
    const update = () => {
      const el = box.current
      const sel = window.getSelection()
      if (!el || !sel?.anchorNode || !el.contains(sel.anchorNode)) return
      const q = (c: string) => document.queryCommandState(c)
      const heading = String(document.queryCommandValue('formatBlock')).toLowerCase() === 'h3'
      // The browser counts a section heading (h3) as bold; that is the heading's own style, not the user pressing Bold.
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
    <div className="flex min-h-full flex-col rounded-[20px] border border-black/10 bg-white focus-within:border-brand/60">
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
      <div className="relative flex flex-1 flex-col">
        {empty && <p className="pointer-events-none absolute top-3 left-3.5 text-[15px] text-neutral-400">Viết lời ở đây. Mỗi dòng hoặc mỗi câu (hết bằng dấu chấm) là một câu để thu âm; hợp âm viết trong ngoặc vuông, ví dụ [Am].</p>}
        <div ref={box} contentEditable suppressContentEditableWarning spellCheck={false} role="textbox" aria-multiline="true" aria-label="Lời bài hát"
          className="compose-editor flex-1" onInput={sync}
          // Pastes as plain text: carries over no font, colour or background from elsewhere.
          onPaste={(e) => {
            e.preventDefault()
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
          }}
          onDrop={(e) => e.preventDefault()} />
      </div>
    </div>
  )
}
