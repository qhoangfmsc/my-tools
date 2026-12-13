import { Lock } from 'lucide-react'
import { rendererTools } from '../../../tools/renderer'
import { isLocked } from '../../shared/lock'
import { SIDE_PANEL_WIDTH } from '../../shared/types'
import { useCore } from '../store'
import { keepAlive } from './LockGate'
import { Tooltip } from './ui/Tooltip'

/** Tools that offer a side panel (`ToolInfo.panel`), in Home order. */
export const panelTools = rendererTools.filter((t) => t.info.panel)

/**
 * The pane docked to the right of every screen (like an IDE's chat pane). The tool draws everything inside it; a narrow window
 * (overlay) has no room beside the page, so there the pane covers the page instead.
 */
export function SidePanel({ id }: { id: string }) {
  const Panel = useCore((s) => s.modules[id]?.Panel)
  const locked = useCore((s) => isLocked(s.lock, id))
  const leaving = useCore((s) => s.panelLeaving)
  const arriving = useCore((s) => s.panelArriving)
  const tool = panelTools.find((t) => t.info.id === id)
  if (!tool) return null
  // Working in the panel is using the tool, although its own screen is not the one showing.
  const use = () => keepAlive(id)
  return (
    <aside aria-label={tool.info.panel?.title} className={`side-panel ${leaving ? 'side-panel-out' : arriving ? 'side-panel-wait' : ''}`} style={{ width: SIDE_PANEL_WIDTH }}
      onPointerMoveCapture={use} onPointerDownCapture={use} onKeyDownCapture={use} onWheelCapture={use}>
      {locked ? (
        <button type="button" className="m-auto grid cursor-pointer justify-items-center gap-2 p-6 text-center text-neutral-500"
          onClick={() => void useCore.getState().openTool(id)}>
          <Lock size={26} className="text-brand/60" />
          <span>{tool.info.name} đang khoá.<br />Bấm để mở khoá.</span>
        </button>
      ) : Panel ? <Panel /> : null}
    </aside>
  )
}

/** The top-bar buttons that open and close each side panel. */
export function PanelButtons() {
  const open = useCore((s) => s.settings.sidePanel)
  const here = useCore((s) => (s.screen.name === 'tool' ? s.screen.id : null))
  // Inside the tool itself its panel would only repeat the screen, so there is no button for it.
  return panelTools.filter(({ info }) => info.id !== here).map(({ info, icon }) => {
    const on = open === info.id
    const { title, hint, key } = info.panel!
    return (
      <Tooltip key={info.id} side="bottom" align="right" tip={{ title: on ? `Đóng ${title}` : title, hint, keys: `CommandOrControl+${key.toUpperCase()}` }}>
        <button type="button" aria-label={title} aria-pressed={on} className={`ib ${on ? 'ib-on' : ''}`}
          onClick={() => void useCore.getState().togglePanel(info.id)}>
          <img src={icon} alt="" width={20} height={20} className="size-5 rounded-md" />
        </button>
      </Tooltip>
    )
  })
}
