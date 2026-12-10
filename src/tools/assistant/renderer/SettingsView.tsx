import { FolderOpen, FolderSearch, RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Field, Section } from '../../../core/renderer/components/settings'
import { Switch } from '../../../core/renderer/components/ui/Switch'
import { reportError } from '../../../core/renderer/store'
import { CLAUDE_MODELS } from '../../../core/shared/models'
import { parseMcp, TOOL_GROUPS, toolLabel } from '../shared/rules'
import type { Settings, ToolSwitches } from '../shared/types'
import { api } from './api'
import { useAssistant } from './store'

const GROUPS: { key: keyof ToolSwitches; title: string; hint: string }[] = [
  { key: 'web', title: 'Tìm và đọc web', hint: 'Claude tự tìm trên mạng và đọc trang web khi cần.' },
  { key: 'read', title: 'Đọc file', hint: 'Đọc, tìm file trong thư mục làm việc và file bạn đính kèm.' },
  { key: 'write', title: 'Ghi và sửa file', hint: 'Tạo, sửa file trong thư mục làm việc. Nên để Claude hỏi trước mỗi lần.' }
]

const MCP_EXAMPLE = `{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/ten/Documents"]
    }
  }
}`

/** A text box saved when leaving it, so Claude is not restarted on every keystroke. */
function useBlurField(saved: string, save: (value: string) => void) {
  const [value, setValue] = useState(saved)
  useEffect(() => setValue(saved), [saved])
  return { value, onChange: (e: { target: { value: string } }) => setValue(e.target.value), onBlur: () => value !== saved && save(value) }
}

export function SettingsView() {
  const { settings, updateSettings, pickFolder, project } = useAssistant()
  const [fallback, setFallback] = useState('')
  useEffect(() => void api.settings.defaultFolder().then(setFallback).catch(reportError), [])
  const update = (patch: Partial<Settings>) => void updateSettings(patch)
  const instructions = useBlurField(settings.instructions, (instructions) => update({ instructions }))
  const mcp = useBlurField(settings.mcp, (text) => update({ mcp: text }))
  const parsed = parseMcp(mcp.value)
  const builtIn = Object.values(TOOL_GROUPS).flat()
  const otherAllowed = settings.autoAllow.filter((t) => !builtIn.includes(t))
  const toggleAllow = (tool: string, on: boolean) =>
    update({ autoAllow: on ? [...new Set([...settings.autoAllow, tool])] : settings.autoAllow.filter((t) => t !== tool) })

  return (
    <div className="sheet scroll min-h-0 space-y-2.5 text-[13px]">
      <h1>Cài đặt Claude</h1>
      <p className="text-neutral-500">Dùng chung cho app Claude và khung chat bên phải ở mọi màn hình. Claude chạy bằng tài khoản Claude Code đã đăng nhập, không tốn phí API.</p>

      <Section title="Mô hình mặc định" open>
        <div className="flex flex-wrap gap-1.5">
          {CLAUDE_MODELS.map((m) => (
            <button key={m.id} type="button" className={`chip ${settings.model === m.id ? 'chip-on' : ''}`} onClick={() => update({ model: m.id })}>
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-neutral-500">Cho cuộc trò chuyện mới. Mỗi cuộc đổi riêng được ở ô nhập tin.</p>
      </Section>

      {project && (
        <Section title="Khi sửa code Our Globe" open badge={settings.fullAccess ? 'Auto' : undefined}>
          <label className="flex items-start gap-3">
            <span className="min-w-0 flex-1">
              <b className="font-medium">Auto</b><br />
              <span className="text-[12px] text-neutral-500">
                Claude tự sửa file, chạy lệnh, chạy test từ đầu tới cuối, không hỏi lần nào. Được tự mở một bản app thử để xem giao diện.
                Tắt là Manual: mỗi bước chờ bạn cho phép. Đổi nhanh bằng nút Auto/Manual cạnh nút Gửi. Cả hai đều dùng cấu hình
                Claude Code của bạn: plugin, hook, MCP, bộ nhớ.
              </span>
            </span>
            <Switch checked={settings.fullAccess} label="Auto" onChange={(on) => update({ fullAccess: on })} />
          </label>
          <p className="text-[12px] text-neutral-500">Claude sửa thẳng vào mã nguồn và luôn làm việc trên code mới nhất, kể cả khi app chưa cập nhật. Muốn thấy thay đổi trong app thì bấm "Cập nhật ngay" ở màn hình chính, lúc nào tiện.</p>
        </Section>
      )}

      <Section title="Công cụ Claude được dùng" open>
        {GROUPS.map(({ key, title, hint }) => (
          <label key={key} className="flex items-start gap-3">
            <span className="min-w-0 flex-1"><b className="font-medium">{title}</b><br /><span className="text-[12px] text-neutral-500">{hint}</span></span>
            <Switch checked={settings.tools[key]} label={title} onChange={(on) => update({ tools: { ...settings.tools, [key]: on } })} />
          </label>
        ))}
        <p className="text-[12px] text-neutral-500">Claude không được chạy lệnh trên máy và chỉ đụng tới file trong thư mục làm việc, file bạn đính kèm.</p>
      </Section>

      <Section title="Không cần hỏi lại" badge={settings.autoAllow.length ? `${settings.autoAllow.length} công cụ` : undefined}>
        <p className="text-[12px] text-neutral-500">Mặc định Claude hỏi bạn trước khi dùng công cụ. Chọn những việc cho làm luôn, mọi cuộc trò chuyện:</p>
        <div className="flex flex-wrap gap-1.5">
          {builtIn.map((tool) => {
            const on = settings.autoAllow.includes(tool)
            return <button key={tool} type="button" aria-pressed={on} className={`chip ${on ? 'chip-on' : ''}`} onClick={() => toggleAllow(tool, !on)}>{toolLabel(tool)}</button>
          })}
          {otherAllowed.map((tool) => (
            <span key={tool} className="chip chip-on flex items-center gap-1">
              {toolLabel(tool)}
              <button type="button" aria-label={`Bỏ ${toolLabel(tool)}`} className="cursor-pointer" onClick={() => toggleAllow(tool, false)}><X size={11} /></button>
            </span>
          ))}
        </div>
      </Section>

      <Section title="Thư mục làm việc">
        <p className="rounded-xl bg-white px-3 py-2 font-mono text-[11px] break-all text-neutral-600 select-text">{settings.workdir || fallback}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="chip flex items-center gap-1" onClick={() => void pickFolder()}><FolderSearch size={12} />Đổi thư mục</button>
          <button type="button" className="chip flex items-center gap-1" onClick={() => void api.settings.openFolder().catch(reportError)}><FolderOpen size={12} />Mở trong Finder</button>
          {settings.workdir && <button type="button" className="chip flex items-center gap-1" onClick={() => update({ workdir: '' })}><RotateCcw size={12} />Về mặc định</button>}
        </div>
        <p className="text-[12px] text-neutral-500">Nơi Claude đọc và tạo file. File đính kèm ở chỗ khác thì Claude chỉ được đọc thư mục chứa file đó, trong cuộc đó.</p>
      </Section>

      <Section title="Lời dặn riêng" badge={settings.instructions.trim() ? 'Đang dùng' : undefined}>
        <Field label="Claude luôn nhớ điều này ở mọi cuộc trò chuyện">
          <textarea {...instructions} rows={4} placeholder="Ví dụ: Tôi là lập trình viên, trả lời ngắn gọn, ví dụ bằng TypeScript."
            className="field block w-full resize-y select-text" />
        </Field>
      </Section>

      <Section title="Kết nối MCP" badge={'servers' in parsed && Object.keys(parsed.servers).length ? `${Object.keys(parsed.servers).length} máy chủ` : undefined}>
        <p className="text-[12px] text-neutral-500">Dán cấu hình như của Claude Desktop (<code>claude_desktop_config.json</code>). Mỗi lần Claude dùng công cụ MCP đều hỏi bạn trước.</p>
        <textarea {...mcp} rows={8} spellCheck={false} placeholder={MCP_EXAMPLE}
          className="field block w-full resize-y font-mono text-[11px] select-text" />
        {'error' in parsed
          ? <p className="text-[12px] text-rose-600">{parsed.error}</p>
          : Object.keys(parsed.servers).length > 0 && <p className="text-[12px] text-leaf">Sẵn sàng: {Object.keys(parsed.servers).join(', ')}</p>}
      </Section>
    </div>
  )
}
