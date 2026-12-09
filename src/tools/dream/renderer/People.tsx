import { Eye, Footprints, Glasses, Hand, ImagePlus, Palette, PersonStanding, Plus, Scissors, Shirt, Smile } from 'lucide-react'
import { useRef, useState } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { Switch } from '../../../core/renderer/components/ui/Switch'
import { library } from '../shared/story'
import {
  BEARDS, BUILDS, DEFAULT_LOOK, EYE_SHAPES, GENDERS, GLASSES, HAIR_BY_GENDER, HEIGHTS, LIMITS, LIPS, ME, NOSES, TOPS_BY_GENDER, type Look, type Role
} from '../shared/types'
import { Character } from './Character'
import { useDream } from './store'

const NAMES = {
  gender: { nam: 'Nam', nu: 'Nữ' },
  height: { thap: 'Thấp', vua: 'Vừa', cao: 'Cao' },
  build: { manh: 'Mảnh', vua: 'Vừa', dam: 'Đậm' },
  hair: {
    'ivy-league': 'Ivy League', 'side-part': 'Side part', 'two-block': 'Two block', undercut: 'Undercut', mullet: 'Mullet', xoan: 'Uốn xoăn', ngan: 'Ngắn rối', dung: 'Vuốt dựng', troc: 'Đầu trọc',
    layer: 'Layer mái bay', hime: 'Hime', wolf: 'Wolf cut', 'uon-song': 'Uốn sóng', dai: 'Dài rẽ ngôi', bob: 'Bob', pixie: 'Pixie', 'duoi-ngua': 'Đuôi ngựa', 'hai-bim': 'Hai bím', bui: 'Búi cao'
  },
  top: {
    'ao-thun': 'Cơ bản', 'so-mi': 'Sơ mi', khoac: 'Áo khoác', hoodie: 'Hoodie', hiphop: 'Hiphop', 'han-quoc': 'Hàn Quốc', vest: 'Vest lịch lãm', 'the-thao': 'Thể thao',
    vay: 'Váy liền', 'chan-vay': 'Chân váy', cardigan: 'Nữ tính', croptop: 'Croptop', 'ao-choang': 'Áo choàng'
  },
  eyeShape: { tron: 'Tròn', 'hanh-nhan': 'Hạnh nhân', 'mot-mi': 'Một mí', xech: 'Xếch', cup: 'Cụp hiền' },
  nose: { nho: 'Nhỏ', cao: 'Cao', tron: 'Tròn' },
  mouth: { nho: 'Nhỏ', rong: 'Cười rộng', day: 'Môi dày', meo: 'Môi mèo' },
  beard: { khong: 'Không', 'lun-phun': 'Lún phún', ria: 'Ria mép', de: 'Râu dê', 'quai-non': 'Quai nón', dai: 'Râu dài' },
  glasses: { khong: 'Không', 'bo-goc': 'Bo góc', tron: 'Tròn', vuong: 'Vuông', 'mat-meo': 'Mắt mèo', ram: 'Kính râm' }
} as const
const COLORS = [['hairColor', 'Tóc', Scissors], ['skin', 'Da', Hand], ['eyes', 'Mắt', Eye], ['topColor', 'Áo', Shirt], ['bottomColor', 'Quần/váy', Footprints]] as const

export const Figure = ({ role, className, viewBox }: { role: Pick<Role, 'look' | 'art'>; className: string; viewBox?: string }) => (
  <svg viewBox={viewBox ?? (role.art ? '-105 -215 210 225' : '-80 -235 160 245')} className={className} aria-hidden>
    <Character actor={{ who: ME, x: 0, y: 0, h: 200, pose: 'dung', face: 'binh-thuong', flip: false }} role={role} />
  </svg>
)

/** Áp lựa chọn mới; đổi giới thì tóc và áo không hợp được thay bằng kiểu đầu tiên của giới mới. */
function withPatch(look: Look, patch: Partial<Look>): Look {
  const next = { ...look, ...patch }
  if (patch.gender) {
    if (!(HAIR_BY_GENDER[next.gender] as readonly string[]).includes(next.hair)) next.hair = HAIR_BY_GENDER[next.gender][0]
    if (!(TOPS_BY_GENDER[next.gender] as readonly string[]).includes(next.top)) next.top = TOPS_BY_GENDER[next.gender][0]
  }
  if (patch.gender === 'nu') next.beard = 'khong'
  return next
}

/** Khung cắt cho hình xem trước của từng lựa chọn: cả người, nửa trên, hay cận một chỗ trên mặt. */
const BODY = '-70 -235 140 245'
const CROP: Record<keyof typeof NAMES, string> = {
  gender: BODY, height: BODY, build: BODY, top: BODY,
  hair: '-55 -208 110 125', eyeShape: '-36 -162 72 50', nose: '-18 -142 36 30', mouth: '-19 -128 38 28', beard: '-40 -145 80 72', glasses: '-46 -164 92 60'
}

/** Mỗi lựa chọn là một hình nhỏ của chính nhân vật đang chỉnh, để thấy trước khi bấm. */
function Choice<K extends keyof typeof CROP>({ title, field, options, look, change }: { title: string; field: K; options: readonly Look[K][]; look: Look; change: (patch: Partial<Look>) => void }) {
  const names = NAMES[field] as Record<string, string>
  return (
    <div className="space-y-1">
      <span className="text-neutral-500">{title}</span>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5">
        {options.map((option) => {
          const on = look[field] === option
          // Xem trước ở chiều cao vừa để khung cắt mặt không lệch (riêng mục chiều cao thì theo lựa chọn).
          const preview = withPatch({ ...look, height: 'vua' }, { [field]: option })
          return (
            <button key={option} type="button" aria-pressed={on} onClick={() => change({ [field]: option })}
              className={`dm-still grid cursor-pointer justify-items-center gap-0.5 rounded-xl border p-1 ${on ? 'border-brand bg-blush text-brand' : 'border-black/10 bg-white text-neutral-500 hover:border-brand/40'}`}>
              <Figure role={{ look: preview }} viewBox={CROP[field]} className={`w-full ${CROP[field] === BODY ? 'h-24' : 'h-12'}`} />
              <span className="text-[11px] leading-tight font-medium">{names[option]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const SECTIONS = [['body', 'Dáng người', PersonStanding], ['style', 'Phong cách', Shirt], ['face', 'Gương mặt', Smile], ['color', 'Màu', Palette]] as const
type SectionId = (typeof SECTIONS)[number][0]

function Editor({ role, save, remove, section, setSection }: { role: Role; save: (role: Role) => void; remove?: () => void; section: SectionId; setSection: (id: SectionId) => void }) {
  const [name, setName] = useState(role.name)
  const { look } = role
  const change = (patch: Partial<Look>) => save({ ...role, look: withPatch(look, patch) })
  const colors = [...COLORS, ...(look.beard !== 'khong' ? [['beardColor', 'Râu', Smile] as const] : []), ...(look.glasses !== 'khong' ? [['glassesColor', 'Gọng kính', Glasses] as const] : [])]
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @[560px]:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-2 @[560px]:sticky @[560px]:top-0 @[560px]:self-start">
          <Figure role={role} className="h-72 w-48 rounded-2xl bg-petal" />
          {role.id === ME ? <b>Tôi</b> : (
            <div className="flex items-center gap-2">
              <input aria-label="Tên nhân vật" className="field w-36 !py-1 text-center" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)}
                onBlur={() => (name.trim() ? save({ ...role, name: name.trim() }) : setName(role.name))} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.blur()} />
              {remove && <Delete compact label="Xóa nhân vật" onConfirm={remove} />}
            </div>
          )}
        </div>
        {role.art ? (
          <div className="min-w-0 flex-1 space-y-2 text-[12px]">
            <h2>Vẽ từ ảnh</h2>
            {role.about && <p className="select-text">{role.about}</p>}
            <p className="text-neutral-500">Đây là hình mẫu: trong truyện nó được vẽ lại theo dáng và nét mặt của từng khung. Ở đây chỉ đổi tên hoặc xóa; muốn mẫu khác thì thêm lại từ ảnh.</p>
          </div>
        ) : (
          <div className="min-w-0 flex-1 space-y-3 text-[12px]">
            <div role="tablist" aria-label="Chỉnh nhân vật" className="flex flex-wrap gap-1 rounded-2xl bg-mist p-1">
              {SECTIONS.map(([id, label, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={section === id} onClick={() => setSection(id)}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 font-medium ${section === id ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>
                  <Icon size={15} />{label}
                </button>
              ))}
            </div>
            {section === 'body' && (
              <>
                <Choice title="Giới tính" field="gender" options={GENDERS} look={look} change={change} />
                <Choice title="Chiều cao" field="height" options={HEIGHTS} look={look} change={change} />
                <Choice title="Vóc dáng" field="build" options={BUILDS} look={look} change={change} />
              </>
            )}
            {section === 'style' && (
              <>
                <Choice title="Tóc" field="hair" options={HAIR_BY_GENDER[look.gender]} look={look} change={change} />
                <Choice title="Quần áo" field="top" options={TOPS_BY_GENDER[look.gender]} look={look} change={change} />
                <Choice title="Mắt kính" field="glasses" options={GLASSES} look={look} change={change} />
              </>
            )}
            {section === 'face' && (
              <>
                {/* Râu rậm che má nên không có gì để bật. */}
                {look.beard !== 'quai-non' && look.beard !== 'dai' && (
                  <label className="flex w-fit cursor-pointer items-center gap-2 text-neutral-500">
                    Má hồng<Switch checked={look.blush === 'co'} onChange={(on) => change({ blush: on ? 'co' : 'khong' })} />
                  </label>
                )}
                <Choice title="Mắt" field="eyeShape" options={EYE_SHAPES} look={look} change={change} />
                <Choice title="Mũi" field="nose" options={NOSES} look={look} change={change} />
                <Choice title="Miệng" field="mouth" options={LIPS} look={look} change={change} />
                {look.gender === 'nam' && <Choice title="Râu" field="beard" options={BEARDS} look={look} change={change} />}
              </>
            )}
            {section === 'color' && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
                {colors.map(([key, label, Icon]) => (
                  <label key={key} className="grid cursor-pointer justify-items-center gap-1.5 rounded-xl border border-black/10 bg-white p-2 text-neutral-500 hover:border-brand/40">
                    <input type="color" value={look[key]} onChange={(e) => change({ [key]: e.target.value })} className="h-9 w-full cursor-pointer" />
                    <span className="flex items-center gap-1"><Icon size={13} />{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Tab Nhân vật: "Tôi" luôn có, thêm ai tuỳ ý. Thay đổi chỉ áp dụng cho truyện vẽ từ giờ. */
export function People() {
  const { settings, saveSettings } = useDream()
  const picked = useDream((s) => s.person)
  const setPicked = useDream((s) => s.pickPerson)
  const openPortrait = useDream((s) => s.openPortrait)
  const picker = useRef<HTMLInputElement>(null)
  const [section, setSection] = useState<SectionId>('body')
  const roles = library(settings)
  const role = roles.find((r) => r.id === picked) ?? roles[0]!
  const save = (next: Role) => void saveSettings(next.id === ME ? { me: next.look } : { others: settings.others.map((r) => (r.id === next.id ? next : r)) })
  const add = () => {
    const next: Role = { id: `nv-${crypto.randomUUID().slice(0, 8)}`, name: `Nhân vật ${settings.others.length + 1}`, look: { ...DEFAULT_LOOK, gender: 'nu', hair: 'layer', top: 'cardigan', topColor: '#e58fa8' } }
    void saveSettings({ others: [...settings.others, next] })
    setPicked(next.id)
  }
  return (
    <div className="sheet scroll min-h-0 min-w-0 flex-1 space-y-3 text-[13px]">
      <p className="text-[11px] text-neutral-500">Truyện đã vẽ giữ nguyên hình cũ; thay đổi ở đây áp dụng khi bạn vẽ truyện mới hoặc bấm “Vẽ lại”. Muốn ai xuất hiện thì gắn thẻ người đó ở từng phần của giấc mơ.</p>
      <div className="flex flex-wrap gap-2">
        {roles.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.id === role.id} onClick={() => setPicked(r.id)}
            className={`grid w-20 cursor-pointer justify-items-center rounded-2xl p-1.5 ${r.id === role.id ? 'bg-blush' : 'bg-petal hover:bg-blush'}`}>
            <Figure role={r} className="h-20 w-16" />
            <span className="w-full truncate text-[11px] font-semibold">{r.name}</span>
          </button>
        ))}
        {settings.others.length < LIMITS.characters && (
          <div role="group" aria-label="Thêm nhân vật" className="flex w-20 flex-col divide-y divide-dashed divide-black/20 overflow-hidden rounded-2xl border border-dashed border-black/20 text-[11px] text-neutral-500">
            {([['Tự tạo', Plus, add], ['Từ ảnh', ImagePlus, () => picker.current?.click()]] as const).map(([label, Icon, onClick]) => (
              <button key={label} type="button" onClick={onClick} className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 hover:bg-blush hover:text-brand">
                <Icon size={16} />{label}
              </button>
            ))}
          </div>
        )}
        <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void openPortrait(file)
        }} />
      </div>
      <Editor key={role.id} role={role} save={save} section={section} setSection={setSection} remove={role.id === ME ? undefined : () => void saveSettings({ others: settings.others.filter((r) => r.id !== role.id) })} />
    </div>
  )
}
