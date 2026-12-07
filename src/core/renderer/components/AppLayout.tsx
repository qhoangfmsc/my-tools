import { FolderPlus, Lock, LockOpen, Star, Trash2 } from 'lucide-react'
import { useEffect, useState, type DragEvent, type KeyboardEvent } from 'react'
import { rendererTools } from '../../../tools/renderer'
import { arrange, COLUMNS, emptyFolder, layout, moveApp, ROOT, type Folder, type Places } from '../../shared/arrange'
import { useCore } from '../store'
import { ToolLockForm } from './LockForms'
import { Section } from './settings'

const MAX_FOLDERS = 20

/** Các khung ("Tất cả" rồi tới thư mục) và chỗ của từng mini app. */
export function useAppLayout() {
  const { toolOrder, starredTools, folders, appPlaces } = useCore((s) => s.settings)
  const apps = arrange(rendererTools, (t) => t.info.id, toolOrder, starredTools)
  const places = layout(apps.map((t) => t.info.id), appPlaces, folders)
  const containers = [{ id: ROOT, name: 'Tất cả' }, ...folders].map((folder) => {
    const inside = apps.filter((t) => places[t.info.id]!.folder === folder.id).sort((a, b) => places[a.info.id]!.cell - places[b.info.id]!.cell)
    return { ...folder, apps: inside }
  })
  return { places, containers }
}

function FolderName({ folder, rename }: { folder: Folder; rename: (name: string) => void }) {
  const [name, setName] = useState(folder.name)
  useEffect(() => setName(folder.name), [folder.name])
  return (
    <input aria-label="Tên thư mục" maxLength={40} className="field min-w-0 flex-1 py-1 text-[12px] font-semibold" value={name}
      onChange={(e) => setName(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onBlur={() => (name.trim() ? name.trim() !== folder.name && rename(name.trim()) : setName(folder.name))} />
  )
}

/** Đổi thứ tự mini app, chuyển thư mục, đánh sao, đặt khoá. */
export function AppLayout() {
  const { settings, updateSettings } = useCore()
  const lock = useCore((s) => s.lock)
  const { places, containers } = useAppLayout()
  const [editing, setEditing] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const { folders, starredTools } = settings

  const save = (appPlaces: Places) => void updateSettings({ appPlaces })
  const end = () => (setDragging(null), setOver(null))
  const star = (id: string) => void updateSettings({
    // Ghim chỗ hiện tại trước, để đổi sao không làm app nhảy ô.
    appPlaces: places,
    starredTools: starredTools.includes(id) ? starredTools.filter((other) => other !== id) : [...starredTools, id]
  })
  /** Nơi nhận thả: lên một app thì chèn vào chỗ đó, ra khoảng trống của khung thì đứng cuối. */
  const dropZone = (key: string, folder: string, index: number) => ({
    onDragOver: (e: DragEvent) => dragging && (e.preventDefault(), e.stopPropagation(), setOver(key)),
    onDragLeave: (e: DragEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver((current) => (current === key ? null : current)),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (dragging) save(moveApp(places, dragging, folder, index))
      end()
    }
  })
  const byKey = (id: string) => (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS }[event.key]
    if (!step || event.target !== event.currentTarget) return
    event.preventDefault()
    const { folder, cell } = places[id]!
    if (cell + step >= 0) save(moveApp(places, id, folder, cell + step))
  }

  return (
    <Section title="Bố cục ứng dụng" open>
      <p className="text-neutral-500">Kéo mini app để đổi thứ tự hoặc sang thư mục khác. Màn chào hiện đúng như bố cục này.</p>
      {containers.map(({ id: folder, name, apps }) => {
        return (
          <div key={folder} role="group" aria-label={name} data-folder={folder} {...dropZone(folder, folder, apps.length)}
            className={`space-y-1.5 rounded-2xl ${over === folder ? 'ring-2 ring-brand/50' : ''}`}>
            <div className="flex items-center gap-2">
              {folder === ROOT ? <h3 className="text-[12px] font-semibold">{name}</h3> : (
                <>
                  <FolderName folder={{ id: folder, name }}
                    rename={(next) => void updateSettings({ folders: folders.map((f) => (f.id === folder ? { ...f, name: next } : f)) })} />
                  <button type="button" aria-label={`Xoá thư mục ${name}`} title="Xoá thư mục, app bên trong về Tất cả"
                    className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:bg-white hover:text-rose-600"
                    onClick={() => void updateSettings({ folders: folders.filter((f) => f.id !== folder), appPlaces: emptyFolder(places, folder) })}>
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
            {apps.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-black/15 py-5 text-center text-neutral-400">Kéo app vào đây</p>
            ) : (
              <div className="grid auto-rows-[88px] grid-cols-3 gap-1.5">
                {apps.map(({ info, icon }, index) => {
                  const id = info.id
                  const starred = starredTools.includes(id)
                  const locked = id in lock.tools
                  return (
                    <div key={id} data-app={id} tabIndex={0} draggable aria-label={`${info.name}, bấm mũi tên để đổi thứ tự`} onKeyDown={byKey(id)}
                      {...dropZone(id, folder, index)}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', id)
                        setDragging(id)
                      }}
                      onDragEnd={end}
                      className={`flex min-w-0 cursor-grab flex-col items-center justify-center gap-0.5 rounded-2xl bg-white px-1 ${dragging === id ? 'opacity-50' : ''} ${over === id && dragging !== id ? 'ring-2 ring-brand' : ''}`}>
                      <img src={icon} width={26} height={26} alt="" draggable={false} />
                      <span className="w-full truncate text-center text-[12px]">{info.name}</span>
                      <span className="flex">
                        <button type="button" aria-label={`Đánh sao ${info.name}`} aria-pressed={starred} title={starred ? 'Bỏ sao' : 'Đánh sao'}
                          className={`cursor-pointer rounded-full p-1 hover:bg-petal ${starred ? 'text-amber-500' : 'text-neutral-400'}`}
                          onClick={() => star(id)}>
                          <Star size={14} fill={starred ? 'currentColor' : 'none'} />
                        </button>
                        <button type="button" aria-label={`Khoá ${info.name}`} aria-pressed={locked} title={locked ? 'Đang đặt khoá' : 'Đặt khoá'}
                          className={`cursor-pointer rounded-full p-1 hover:bg-petal ${locked ? 'text-brand' : 'text-neutral-400'}`}
                          onClick={() => setEditing(editing === id ? null : id)}>
                          {locked ? <Lock size={14} /> : <LockOpen size={14} />}
                        </button>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
            {editing && places[editing]?.folder === folder && (
              <div className="rounded-2xl bg-white p-2">
                <p className="pb-2 font-medium">Khoá {rendererTools.find((t) => t.info.id === editing)?.info.name}</p>
                <ToolLockForm key={editing} id={editing} onDone={() => setEditing(null)} />
              </div>
            )}
          </div>
        )
      })}
      {folders.length < MAX_FOLDERS && (
        <button type="button" className="btn btn-soft"
          onClick={() => void updateSettings({ appPlaces: places, folders: [...folders, { id: crypto.randomUUID(), name: 'Thư mục mới' }] })}>
          <FolderPlus size={14} />Thêm thư mục
        </button>
      )}
    </Section>
  )
}
