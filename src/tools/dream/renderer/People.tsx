import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { library } from '../shared/story'
import {
  BEARDS, BLUSHES, BUILDS, DEFAULT_LOOK, EYE_SHAPES, GENDERS, GLASSES, HAIR_BY_GENDER, HEIGHTS, LIMITS, LIPS, ME, NOSES, TOPS_BY_GENDER, type Look, type Role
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
  glasses: { khong: 'Không', 'bo-goc': 'Bo góc', tron: 'Tròn', vuong: 'Vuông', 'mat-meo': 'Mắt mèo', ram: 'Kính râm' },
  blush: { co: 'Có', khong: 'Không' }
} as const
const COLORS = [['hairColor', 'Tóc'], ['skin', 'Da'], ['eyes', 'Mắt'], ['topColor', 'Áo'], ['bottomColor', 'Quần/váy']] as const

export const Figure = ({ look, className, viewBox = '-80 -235 160 245' }: { look: Look; className: string; viewBox?: string }) => (
  <svg viewBox={viewBox} className={className} aria-hidden>
    <Character actor={{ who: ME, x: 0, y: 0, h: 200, pose: 'dung', face: 'binh-thuong', flip: false }} look={look} />
  </svg>
)

function Choice<K extends keyof typeof NAMES>({ title, field, options, look, change }: { title: string; field: K; options: readonly Look[K][]; look: Look; change: (patch: Partial<Look>) => void }) {
  const names = NAMES[field] as Record<string, string>
  return (
    <div className="flex items-start gap-2">
      <span className="w-16 shrink-0 pt-1 text-neutral-500">{title}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={look[field] === option} className={`chip ${look[field] === option ? 'chip-on' : ''}`} onClick={() => change({ [field]: option })}>{names[option]}</button>
        ))}
      </div>
    </div>
  )
}

function Editor({ role, save, remove }: { role: Role; save: (role: Role) => void; remove?: () => void }) {
  const [name, setName] = useState(role.name)
  const { look } = role
  const change = (patch: Partial<Look>) => {
    const next = { ...look, ...patch }
    // Đổi giới thì tóc và áo không hợp được thay bằng kiểu đầu tiên của giới mới.
    if (patch.gender) {
      if (!(HAIR_BY_GENDER[next.gender] as readonly string[]).includes(next.hair)) next.hair = HAIR_BY_GENDER[next.gender][0]
      if (!(TOPS_BY_GENDER[next.gender] as readonly string[]).includes(next.top)) next.top = TOPS_BY_GENDER[next.gender][0]
    }
    if (patch.gender === 'nu') next.beard = 'khong'
    save({ ...role, look: next })
  }
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @[560px]:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-2 @[560px]:sticky @[560px]:top-0 @[560px]:self-start">
          <Figure look={look} className="h-72 w-48 rounded-2xl bg-petal" />
          {role.id === ME ? <b>Tôi</b> : (
            <div className="flex items-center gap-2">
              <input aria-label="Tên nhân vật" className="field w-36 !py-1 text-center" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)}
                onBlur={() => (name.trim() ? save({ ...role, name: name.trim() }) : setName(role.name))} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.blur()} />
              {remove && <Delete compact label="Xóa nhân vật" onConfirm={remove} />}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2 text-[12px]">
          <h2>Dáng người</h2>
          <Choice title="Giới tính" field="gender" options={GENDERS} look={look} change={change} />
          <Choice title="Chiều cao" field="height" options={HEIGHTS} look={look} change={change} />
          <Choice title="Vóc dáng" field="build" options={BUILDS} look={look} change={change} />
          <h2>Phong cách</h2>
          <Choice title="Tóc" field="hair" options={HAIR_BY_GENDER[look.gender]} look={look} change={change} />
          <Choice title="Quần áo" field="top" options={TOPS_BY_GENDER[look.gender]} look={look} change={change} />
          <h2>Gương mặt</h2>
          <Choice title="Mắt" field="eyeShape" options={EYE_SHAPES} look={look} change={change} />
          <Choice title="Mũi" field="nose" options={NOSES} look={look} change={change} />
          <Choice title="Miệng" field="mouth" options={LIPS} look={look} change={change} />
          {look.gender === 'nam' && <Choice title="Râu" field="beard" options={BEARDS} look={look} change={change} />}
          <Choice title="Mắt kính" field="glasses" options={GLASSES} look={look} change={change} />
          {/* Râu rậm che má nên không có gì để chọn. */}
          {look.beard !== 'quai-non' && look.beard !== 'dai' && <Choice title="Má hồng" field="blush" options={BLUSHES} look={look} change={change} />}
          <h2>Màu</h2>
          <div className="flex flex-wrap gap-3">
            {[...COLORS, ...(look.beard !== 'khong' ? [['beardColor', 'Râu'] as const] : []), ...(look.glasses !== 'khong' ? [['glassesColor', 'Gọng kính'] as const] : [])].map(([key, label]) => (
              <label key={key} className="grid justify-items-center gap-1 text-neutral-500">
                <input type="color" value={look[key]} onChange={(e) => change({ [key]: e.target.value })} className="h-7 w-10 cursor-pointer" />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Tab Nhân vật: "Tôi" luôn có, thêm ai tuỳ ý. Thay đổi chỉ áp dụng cho truyện vẽ từ giờ. */
export function People() {
  const { settings, saveSettings } = useDream()
  const [picked, setPicked] = useState(ME)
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
            <Figure look={r.look} className="h-20 w-16" />
            <span className="w-full truncate text-[11px] font-semibold">{r.name}</span>
          </button>
        ))}
        {settings.others.length < LIMITS.characters && (
          <button type="button" onClick={add} className="grid w-20 cursor-pointer place-content-center justify-items-center gap-1 rounded-2xl border border-dashed border-black/20 text-[11px] text-neutral-500 hover:text-brand">
            <Plus size={18} />Thêm
          </button>
        )}
      </div>
      <Editor key={role.id} role={role} save={save} remove={role.id === ME ? undefined : () => void saveSettings({ others: settings.others.filter((r) => r.id !== role.id) })} />
    </div>
  )
}
