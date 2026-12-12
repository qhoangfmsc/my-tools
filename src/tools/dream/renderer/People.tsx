import { Eye, Footprints, Glasses, Hand, ImagePlus, Layers, Palette, PersonStanding, Plus, RotateCcw, Save, Scissors, Shirt, Smile, Sparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { Switch } from '../../../core/renderer/components/ui/Switch'
import { library } from '../shared/story'
import {
  BEARDS, BOTTOMS_BY_GENDER, BROW_STYLES, BUILDS_BY_GENDER, BUSTS, CHINS, DEFAULT_LOOK, EARS, EYE_SHAPES, GENDERS, GLASSES, HAIR_BY_GENDER, HEIGHTS, LIMITS, LIPS, ME, NOSES, SETS_BY_GENDER, SHOES_BY_GENDER,
  TOPS_BY_GENDER, type Look, type Role
} from '../shared/types'
import { Character } from './Character'
import { dressed, isSet } from './outfit'
import { useDream } from './store'
import { surpriseLook, SWATCHES } from './surprise'

const NAMES = {
  gender: { male: 'Nam', female: 'Nữ' },
  height: { short: 'Thấp', medium: 'Vừa', tall: 'Cao' },
  build: { slim: 'Ốm', medium: 'Bình thường', stocky: 'Mập', muscular: 'Lực lưỡng', elderly: 'Già cụ', athletic: 'Cường tráng', lean: 'Nghệ sĩ', curvy: 'Quyến rũ', model: 'Nghệ sĩ' },
  bust: { small: 'Nhỏ', medium: 'Vừa', large: 'Đầy đặn' },
  hair: {
    'side-part': 'Side part', 'middle-part': 'Rẽ giữa', 'textured-crop': 'Textured crop', 'ivy-league': 'Ivy League', fluffy: 'Xù bông', messy: 'Rối bù', 'wolf-cut': 'Wolf cut', mullet: 'Mullet',
    'emo-fringe': 'Mái che mắt', spiky: 'Dựng nhọn', 'crew-cut': 'Cắt cua', 'slick-back': 'Vuốt ngược', 'long-straight': 'Dài buông', 'low-tail': 'Buộc thấp',
    comma: 'Dấu phẩy', 'two-block': 'Two-block', pompadour: 'Pompadour', shaggy: 'Lãng tử', 'top-knot': 'Búi samurai', ronin: 'Phong trần',
    long: 'Suông dài', hime: 'Hime', curtain: 'Mái thưa', 'side-swept': 'Rẽ lệch', wavy: 'Uốn nhẹ', 'curly-long': 'Xoăn dài', bob: 'Bob', 'wavy-bob': 'Bob uốn', layer: 'Layer',
    ponytail: 'Đuôi ngựa', pigtails: 'Hai đuôi', braid: 'Tết lệch', bun: 'Búi cao', 'half-up': 'Buộc nửa đầu', 'ancient-bun': 'Búi cổ trang',
    pixie: 'Pixie', 'space-buns': 'Hai búi', 'drill-curls': 'Lọn xoắn', 'side-pony': 'Buộc lệch', 'hush-cut': 'Hush cut', 'twin-braids': 'Hai bím'
  },
  top: {
    'tshirt': 'Áo thun', 'shirt': 'Sơ mi', jacket: 'Áo khoác', hoodie: 'Hoodie', hiphop: 'Hiphop', 'korean': 'Hàn Quốc', vest: 'Vest', 'sporty': 'Thể thao',
    dress: 'Váy liền', 'scoop-dress': 'Đầm cổ khoét', bodycon: 'Đầm bó body', nightgown: 'Váy ngủ', 'tank-set': 'Đồ ngủ', 'deep-v-set': 'Đồ ở nhà', 'gala-gown': 'Đầm dạ hội', 'skirt': 'Chân váy', cardigan: 'Cardigan', croptop: 'Croptop', 'cloak': 'Áo choàng',
    tank: 'Ba lỗ', gym: 'Áo gym', bra: 'Áo bra', bikini: 'Bikini', 'deep-v': 'Hai dây', shirtless: 'Cởi trần', tattoo: 'Xăm trổ', boss: 'Đại ca',
    'off-shoulder': 'Trễ vai', tube: 'Áo quây', halter: 'Yếm cổ', corset: 'Corset', 'micro-bikini': 'Bikini mảnh', 'blazer-bra': 'Blazer + bra',
    'slip-dress': 'Đầm lụa hai dây', qipao: 'Sườn xám', swimsuit: 'Đồ bơi liền',
    'ao-dai': 'Áo dài Tết', sweater: 'Áo len dài', assassin: 'Sát thủ', samurai: 'Samurai', kimono: 'Kimono', renaissance: 'Phục Hưng',
    knight: 'Hiệp sĩ', imperial: 'Hoàng bào', 'royal-gown': 'Đầm hoàng gia'
  },
  bottom: {
    jeans: 'Jeans', khaki: 'Kaki', trousers: 'Quần tây', 'wide-leg': 'Ống rộng', joggers: 'Jogger', leggings: 'Legging', shorts: 'Quần short', boxers: 'Quần đùi', briefs: 'Quần chip',
    'mini-skirt': 'Váy ngắn', skirt: 'Chân váy', 'long-skirt': 'Váy dài', 'flare-pants': 'Ống loe', 'pencil-skirt': 'Váy bút chì', 'slit-skirt': 'Váy xẻ tà', 'string-bottom': 'Bikini dây'
  },
  shoes: { sneakers: 'Thể thao', leather: 'Giày tây', boots: 'Bốt', sandals: 'Sandal', flats: 'Búp bê', heels: 'Cao gót', barefoot: 'Chân trần', 'strappy-heels': 'Sandal cao gót', 'thigh-boots': 'Bốt đùi' },
  eyeShape: { round: 'Tròn', 'almond': 'Hạnh nhân', 'monolid': 'Một mí', upturned: 'Xếch', droopy: 'Cụp hiền', sparkle: 'Long lanh', sharp: 'Sắc lạnh', sleepy: 'Lim dim', cat: 'Mắt mèo', dot: 'Hạt đậu' },
  brows: { soft: 'Mềm', arched: 'Cong', straight: 'Ngang', thick: 'Rậm', thin: 'Mảnh', dot: 'Chấm' },
  nose: { small: 'Nhỏ', high: 'Cao', round: 'Tròn', button: 'Nút', anime: 'Anime', pointed: 'Thon nhọn', snub: 'Hếch', hook: 'Khoằm', wide: 'Cánh rộng', dot: 'Chấm', bridge: 'Sống mũi' },
  mouth: { small: 'Nhỏ', wide: 'Cười rộng', full: 'Môi dày', cat: 'Môi mèo', heart: 'Trái tim', smirk: 'Nhếch mép', fang: 'Răng khểnh', pout: 'Chu môi', open: 'Cười tươi' },
  chin: { soft: 'Theo dáng', 'slim-v': 'V nhẹ', v: 'V-line', round: 'Bầu bĩnh', square: 'Vuông' },
  ears: { round: 'Thường', small: 'Nhỏ', big: 'To', pointed: 'Tiên' },
  beard: { none: 'Không', 'stubble': 'Lún phún', dots: 'Vài chấm', 'thin-mustache': 'Ria mảnh', 'soul-patch': 'Chòm dưới môi', mustache: 'Ria mép', goatee: 'Râu dê', circle: 'Quanh miệng', 'chinstrap': 'Quai nón', long: 'Râu dài' },
  glasses: { none: 'Không', 'rounded': 'Bo góc', round: 'Tròn', square: 'Vuông', 'cat-eye': 'Mắt mèo', sunglasses: 'Kính râm' }
} as const
const COLORS = [['hairColor', 'Tóc', Scissors], ['skin', 'Da', Hand], ['eyes', 'Mắt', Eye], ['topColor', 'Áo', Shirt], ['bottomColor', 'Quần/váy', Layers], ['shoeColor', 'Giày', Footprints]] as const
/** The colour input needs a value even when the shoes keep their old automatic colour. */
const colorOf = (look: Look, key: keyof typeof SWATCHES) => look[key] ?? '#ece7df'

export const Figure = ({ role, className, viewBox }: { role: Pick<Role, 'look' | 'art'>; className: string; viewBox?: string }) => (
  <svg viewBox={viewBox ?? (role.art ? '-105 -215 210 225' : '-80 -235 160 245')} className={className} aria-hidden>
    <Character actor={{ who: ME, x: 0, y: 0, h: 200, pose: 'stand', face: 'normal', flip: false }} role={role} />
  </svg>
)

/** A look with its top, bottom and shoes spelled out (older saved looks leave bottom and shoes to defaults). */
function filled(look: Look): Look {
  const { top, bottom, shoes } = dressed(look)
  return { ...look, top, bottom, shoes }
}

const fits = (list: readonly string[], value: string | undefined) => value !== undefined && list.includes(value)

/** Applies a new choice; changing gender replaces hair and clothes that no longer fit with the first style of the new gender. */
function withPatch(look: Look, patch: Partial<Look>): Look {
  const next = { ...look, ...patch }
  if (patch.gender) {
    const g = next.gender
    if (!fits(HAIR_BY_GENDER[g], next.hair)) next.hair = HAIR_BY_GENDER[g][0]
    if (!fits(BUILDS_BY_GENDER[g], next.build)) next.build = 'medium'
    if (!fits(TOPS_BY_GENDER[g], next.top) && !fits(SETS_BY_GENDER[g], next.top)) next.top = TOPS_BY_GENDER[g][0]
    if (!fits(BOTTOMS_BY_GENDER[g], next.bottom)) next.bottom = BOTTOMS_BY_GENDER[g][0]
    if (!fits(SHOES_BY_GENDER[g], next.shoes)) next.shoes = SHOES_BY_GENDER[g][0]
  }
  if (patch.gender === 'female') next.beard = 'none'
  return next
}

/** Crop for the preview of each choice: whole body, upper half, or close-up on one spot of the face. */
const BODY = '-70 -235 140 245'
const CROP: Record<keyof typeof NAMES, string> = {
  gender: BODY, height: BODY, build: BODY, top: BODY, bottom: '-46 -74 92 84', shoes: '-36 -24 72 28', bust: '-40 -112 80 58',
  hair: '-64 -230 128 150', eyeShape: '-36 -162 72 50', brows: '-34 -166 68 32', chin: '-46 -160 92 66', ears: '-50 -170 100 60', nose: '-18 -142 36 30', mouth: '-19 -128 38 28', beard: '-40 -145 80 72', glasses: '-46 -164 92 60'
}

/** Each choice is a small picture of the very character being edited, to see before clicking. */
function Choice<K extends keyof typeof CROP>({ title, field, options, look, change }: { title: string; field: K; options: readonly NonNullable<Look[K]>[]; look: Look; change: (patch: Partial<Look>) => void }) {
  const names = NAMES[field] as Record<string, string>
  return (
    <div className="space-y-1">
      <span className="text-neutral-500">{title}</span>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5">
        {options.map((option) => {
          const on = look[field] === option
          // Preview at a height that keeps the face crop aligned (the height section alone follows the choice).
          const preview = withPatch({ ...look, height: 'medium' }, { [field]: option })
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

/** Clothes: a separate top, bottom and shoes, or a one-piece outfit (only offered where the gender has some) with shoes. */
function Outfit({ look, change }: { look: Look; change: (patch: Partial<Look>) => void }) {
  const sets = SETS_BY_GENDER[look.gender] as readonly Look['top'][]
  const whole = isSet(look.top)
  return (
    <>
      {sets.length > 0 && (
        <div role="radiogroup" aria-label="Kiểu quần áo" className="flex w-fit gap-1 rounded-xl bg-mist p-1">
          {([['Riêng từng món', false], ['Theo bộ', true]] as const).map(([label, set]) => (
            <button key={label} type="button" role="radio" aria-checked={whole === set} onClick={() => whole !== set && change({ top: set ? sets[0] : TOPS_BY_GENDER[look.gender][0] })}
              className={`cursor-pointer rounded-lg px-3 py-1 font-medium ${whole === set ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      {whole ? <Choice title="Bộ đồ" field="top" options={sets} look={look} change={change} /> : (
        <>
          <Choice title="Áo" field="top" options={TOPS_BY_GENDER[look.gender]} look={look} change={change} />
          <Choice title="Quần / váy" field="bottom" options={BOTTOMS_BY_GENDER[look.gender]} look={look} change={change} />
        </>
      )}
      <Choice title="Giày" field="shoes" options={SHOES_BY_GENDER[look.gender]} look={look} change={change} />
    </>
  )
}

const SECTIONS = [['body', 'Dáng người', PersonStanding], ['style', 'Phong cách', Shirt], ['face', 'Gương mặt', Smile], ['color', 'Màu', Palette]] as const
type SectionId = (typeof SECTIONS)[number][0]

/** Compares a draft with the saved character, ignoring outfit parts that older looks leave to defaults. */
const sameRole = (a: Role, b: Role) => JSON.stringify({ ...a, look: filled(a.look) }) === JSON.stringify({ ...b, look: filled(b.look) })

/**
 * Changes stay in a draft until the save button is pressed; leaving the character (another character, another tab) drops the draft,
 * so a wrong click or an unwanted surprise look never overwrites the saved one.
 */
function Editor({ role: saved, save, remove, section, setSection }: { role: Role; save: (role: Role) => void; remove?: () => void; section: SectionId; setSection: (id: SectionId) => void }) {
  const [role, setRole] = useState(saved)
  const look = filled(role.look)
  const change = (patch: Partial<Look>) => setRole({ ...role, look: withPatch(look, patch) })
  const dirty = !sameRole(role, saved)
  const commit = () => {
    const next = { ...role, name: role.name.trim() || saved.name }
    setRole(next)
    save(next)
  }
  const colors = [...COLORS, ...(look.beard !== 'none' ? [['beardColor', 'Râu', Smile] as const] : []), ...(look.glasses !== 'none' ? [['glassesColor', 'Gọng kính', Glasses] as const] : [])]
  return (
    <div className="@container">
      <div className="flex flex-col gap-3 @[560px]:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-2 @[560px]:sticky @[560px]:top-0 @[560px]:self-start">
          <Figure role={role} className="h-72 w-48 rounded-2xl bg-petal" />
          {role.id === ME ? <b>Tôi</b> : (
            <div className="flex items-center gap-2">
              <input aria-label="Tên nhân vật" className="field w-36 !py-1 text-center" maxLength={LIMITS.name} value={role.name} onChange={(e) => setRole({ ...role, name: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && dirty && commit()} />
              {remove && <Delete compact label="Xóa nhân vật" onConfirm={remove} />}
            </div>
          )}
          {!role.art && (
            <button type="button" onClick={() => setRole({ ...role, look: surpriseLook(role.id === ME ? look.gender : undefined) })}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-brand/30 bg-white px-3 py-1 text-[12px] font-medium text-brand hover:bg-blush">
              <Sparkles size={14} />Làm tôi bất ngờ
            </button>
          )}
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-soft" disabled={!dirty} title="Bỏ thay đổi, về hình đã lưu" onClick={() => setRole(saved)}>
              <RotateCcw size={14} />Hoàn tác
            </button>
            <button type="button" className="btn" disabled={!dirty} onClick={commit}><Save size={14} />Lưu</button>
          </div>
          {dirty && <p className="w-48 text-center text-[11px] text-amber-700">Chưa lưu: rời nhân vật này là về hình đã lưu.</p>}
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
                <Choice title="Vóc dáng" field="build" options={BUILDS_BY_GENDER[look.gender]} look={look} change={change} />
                {look.gender === 'female' && <Choice title="Vòng ngực" field="bust" options={BUSTS} look={look} change={change} />}
              </>
            )}
            {section === 'style' && (
              <>
                <Choice title="Tóc" field="hair" options={HAIR_BY_GENDER[look.gender]} look={look} change={change} />
                <Outfit look={look} change={change} />
                <Choice title="Mắt kính" field="glasses" options={GLASSES} look={look} change={change} />
              </>
            )}
            {section === 'face' && (
              <>
                {/* A thick beard covers the cheeks so there is nothing to toggle. */}
                {look.beard !== 'chinstrap' && look.beard !== 'long' && (
                  <label className="flex w-fit cursor-pointer items-center gap-2 text-neutral-500">
                    Má hồng<Switch checked={look.blush === 'on'} onChange={(on) => change({ blush: on ? 'on' : 'off' })} />
                  </label>
                )}
                <Choice title="Mắt" field="eyeShape" options={EYE_SHAPES} look={look} change={change} />
                <Choice title="Lông mày" field="brows" options={BROW_STYLES} look={look} change={change} />
                <Choice title="Mũi" field="nose" options={NOSES} look={look} change={change} />
                <Choice title="Miệng" field="mouth" options={LIPS} look={look} change={change} />
                <Choice title="Cằm" field="chin" options={CHINS} look={look} change={change} />
                <Choice title="Tai" field="ears" options={EARS} look={look} change={change} />
                {look.gender === 'male' && <Choice title="Râu" field="beard" options={BEARDS} look={look} change={change} />}
              </>
            )}
            {section === 'color' && (
              <div className="space-y-2">
                {colors.map(([key, label, Icon]) => (
                  <div key={key} className="flex items-center gap-2 rounded-xl border border-black/10 bg-white p-2">
                    <label className="flex w-24 shrink-0 cursor-pointer items-center gap-1.5 text-neutral-500">
                      <input type="color" aria-label={`Màu ${label}`} value={colorOf(look, key)} onChange={(e) => change({ [key]: e.target.value })} className="h-7 w-8 shrink-0 cursor-pointer" />
                      <Icon size={13} />{label}
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {SWATCHES[key].map((c) => (
                        <button key={c} type="button" title={c} aria-label={`${label} ${c}`} aria-pressed={look[key] === c} onClick={() => change({ [key]: c })} style={{ background: c }}
                          className={`size-5 cursor-pointer rounded-full border ${look[key] === c ? 'border-brand ring-2 ring-brand/40' : 'border-black/15'}`} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Characters tab: "Me" always exists, add anyone you like. Changes only apply to stories drawn from now on. */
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
    const next: Role = { id: `role-${crypto.randomUUID().slice(0, 8)}`, name: `Nhân vật ${settings.others.length + 1}`, look: { ...DEFAULT_LOOK, gender: 'female', hair: 'layer', top: 'cardigan', topColor: '#e58fa8' } }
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
