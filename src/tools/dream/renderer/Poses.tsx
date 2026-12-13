/** Poses & faces tab: view every pose and expression the artist can use, try them on your own character. */
import { useState } from 'react'
import { UsagePanel } from '../../../core/renderer/components/ui/UsagePanel'
import { library } from '../shared/story'
import { ACTS, DEFAULT_LOOK, FACES, ME, PAIR_ACTS, POSES, PROP_ACTS, type Actor, type Role } from '../shared/types'
import { Character } from './Character'
import { isPair, pairUp, type PairAct } from './pairs'
import { useDream } from './store'
import { useSmooth } from './useSmooth'

const POSE_NAMES: Record<Actor['pose'], string> = {
  stand: 'Đứng', sit: 'Ngồi', lie: 'Nằm', run: 'Chạy', fly: 'Bay', fall: 'Té ngã', point: 'Chỉ tay', 'wave': 'Vẫy tay', jump: 'Nhảy cẫng', kneel: 'Quỳ', roll: 'Lăn',
  'hold-head': 'Ôm đầu', 'hands-up': 'Giơ hai tay', 'dance': 'Nhảy múa', 'sneak': 'Lén lút', 'sprint': 'Chạy bạt mạng', 'arms-wide': 'Dang tay', 'reach': 'Với tay',
  'sit-floor': 'Ngồi bệt', 'lie-prone': 'Nằm sấp', 'think': 'Suy nghĩ', 'cover-face': 'Che mặt', 'hands-on-hips': 'Chống nạnh', 'arms-crossed': 'Khoanh tay', 'bow': 'Cúi chào',
  kick: 'Đá', punch: 'Đấm', hug: 'Ôm', 'refuse': 'Từ chối', 'tiptoe': 'Nhón chân', 'resolve': 'Quyết tâm', 'meditate': 'Ngồi thiền', 'collapse': 'Gục ngã',
  'dejected': 'Thất vọng', 'strain': 'Gồng sức', 'tilt-head': 'Nghiêng đầu'
}
const ACT_NAMES: Record<NonNullable<Actor['act']>, string> = {
  'talk': 'Nói chuyện', 'phone': 'Bấm điện thoại', 'nod': 'Gật đầu', 'shake-head': 'Lắc đầu', 'look-around': 'Ngó quanh', 'doze': 'Ngủ gật', 'wave-hello': 'Vẫy chào', 'clap': 'Vỗ tay',
  'shrug': 'Nhún vai', 'giggle': 'Cười rung người', 'cheer': 'Nhảy mừng', 'stomp': 'Giậm chân', 'punch-rapid': 'Đấm liên tục', 'sway': 'Lắc lư', 'sigh': 'Thở dài',
  'drive': 'Lái xe hơi', 'ride': 'Chạy mô tô', 'bat': 'Vung gậy', 'sword': 'Vung kiếm', 'umbrella': 'Che ô', 'guitar': 'Đánh đàn', 'book': 'Đọc sách', 'drink': 'Uống nước',
  'high-five': 'Đập tay', 'handshake': 'Bắt tay', 'toast': 'Cụng ly', 'hold-hands': 'Nắm tay', 'embrace': 'Ôm nhau', 'pat-head': 'Xoa đầu', 'give': 'Tặng quà', 'argue': 'Cãi nhau', 'brawl': 'Đánh nhau'
}
/** Faces of the two sides of each interaction in the preview. */
const PAIR_FACES: Record<PairAct, [Actor['face'], Actor['face']]> = {
  'high-five': ['laugh', 'laugh'], 'handshake': ['happy', 'happy'], 'toast': ['wink', 'happy'], 'hold-hands': ['happy', 'shy'],
  'embrace': ['closed', 'closed'], 'pat-head': ['happy', 'shy'], 'give': ['happy', 'love'], 'argue': ['furious', 'angry'], 'brawl': ['gritted', 'furious']
}
/** Stands in as the partner while no other character has been created. */
const PARTNER: Role = { id: 'partner', name: 'Bạn', look: { ...DEFAULT_LOOK, gender: 'female', hair: 'bob', topColor: '#e86a8a' } }
/** A face matched to the action pose, so the preview shows what it is doing. */
const ACT_FACE: Partial<Record<NonNullable<Actor['act']>, Actor['face']>> = {
  'giggle': 'laugh', 'stomp': 'furious', 'punch-rapid': 'gritted', 'sigh': 'despair', 'sway': 'happy', 'cheer': 'laugh', 'doze': 'sleepy',
  'drive': 'cool', 'ride': 'fierce', 'bat': 'gritted', 'sword': 'fierce', 'umbrella': 'happy', 'guitar': 'closed', 'book': 'normal', 'drink': 'happy'
}
const FACE_NAMES: Record<Actor['face'], string> = {
  'normal': 'Bình thường', happy: 'Vui', scared: 'Sợ', sad: 'Buồn', angry: 'Giận', 'surprised': 'Ngạc nhiên', closed: 'Nhắm mắt', pain: 'Đau', cry: 'Khóc', cool: 'Ngầu',
  'laugh': 'Cười lớn', 'sob': 'Khóc òa', dizzy: 'Choáng', love: 'Mê tít', 'shy': 'Xấu hổ', 'sleepy': 'Buồn ngủ', 'wink': 'Nháy mắt', 'tongue': 'Lè lưỡi',
  'doubt': 'Nghi ngờ', blank: 'Đơ', 'pleading': 'Mắt cún', 'sly': 'Cười gian', 'meme-smirk': 'Meme: liếc đểu', 'meme-snicker': 'Meme: cười khẩy',
  'meme-disgust': 'Meme: chê', 'meme-puzzled': 'Meme: khó hiểu', 'meme-dazed': 'Meme: ngáo ngơ', 'furious': 'Nổi điên', 'hatred': 'Căm thù', 'scornful': 'Khinh thường',
  'fierce': 'Hừng hực', 'despair': 'Chán nản', 'gritted': 'Nghiến răng'
}
/** A tall or short person shifts the head, so the face crop must follow. */
const HEAD_TOP = { short: -190, medium: -205, tall: -223 }

function Card({ name, role, viewBox, pose = 'stand', face = 'normal', act }: { name: string; role: Role; viewBox: string; pose?: Actor['pose']; face?: Actor['face']; act?: Actor['act'] }) {
  return (
    // Still shapes only move on hover to save the machine; action poses run by default so you can see them.
    <figure className={`${act ? '' : 'dm-hover'} grid justify-items-center rounded-2xl bg-petal p-1.5 hover:bg-blush`}>
      <svg viewBox={viewBox} className="h-24 w-full" aria-hidden>
        <Character actor={{ who: role.id, x: 0, y: 0, h: 200, pose, face, act, flip: false }} role={role} />
      </svg>
      <figcaption className="w-full truncate text-center text-[11px] font-medium">{name}</figcaption>
    </figure>
  )
}

function PairCard({ act, role, partner }: { act: PairAct; role: Role; partner: Role }) {
  const actor = (who: Role, x: number, face: Actor['face']): Actor => ({ who: who.id, x, y: 0, h: 200, pose: 'stand', face, act, flip: false })
  const two = [role, partner]
  const [first, second] = PAIR_FACES[act]
  const actors = pairUp([actor(role, -1, first), actor(partner, 1, second)], (who) => two.find((r) => r.id === who)?.look)
  return (
    <figure className="grid justify-items-center rounded-2xl bg-petal p-1.5 hover:bg-blush">
      <svg viewBox="-125 -235 250 260" className="h-28 w-full" aria-hidden>
        {actors.map((a) => <Character key={a.who} actor={a} role={two.find((r) => r.id === a.who)!} />)}
      </svg>
      <figcaption className="w-full truncate text-center text-[11px] font-medium">{ACT_NAMES[act]}</figcaption>
    </figure>
  )
}

/** The numbers the app is using right now, shown beside the previews; read only, nothing to press. */
function Resources() {
  return (
    <aside className="space-y-2 rounded-2xl bg-petal p-2.5 @[760px]:sticky @[760px]:top-0 @[760px]:w-64 @[760px]:shrink-0 @[760px]:self-start">
      <h2>Mức tốn máy</h2>
      <UsagePanel />
      <p className="text-[11px] text-neutral-500">CPU tính theo một nhân; GPU là của cả máy, gồm cả app khác.</p>
    </aside>
  )
}

const PROPS: readonly string[] = PROP_ACTS
/** Moving poses without objects or a partner; those have their own tabs. */
const MOVES = ACTS.filter((a) => !PROPS.includes(a) && !isPair(a))
const TABS = [['moves', 'Dáng động'], ['pairs', 'Tương tác'], ['props', 'Dùng đồ vật'], ['poses', 'Dáng tĩnh'], ['faces', 'Vẻ mặt']] as const
type Tab = (typeof TABS)[number][0]
const ACT_BOX = '-115 -235 230 260'

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2'
const PAIR_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2'

export function Poses() {
  const settings = useDream((s) => s.settings)
  const [picked, setPicked] = useState(ME)
  const [tab, setTab] = useState<Tab>('moves')
  const counts: Record<Tab, number> = { moves: MOVES.length, pairs: PAIR_ACTS.length, props: PROP_ACTS.length, poses: POSES.length, faces: FACES.length }
  useSmooth()
  // A character from a photo has poses and faces drawn by the artist per frame, so it cannot be previewed here.
  const roles = library(settings).filter((r) => !r.art)
  const role = roles.find((r) => r.id === picked) ?? roles[0]!
  const partner = roles.find((r) => r.id !== role.id) ?? PARTNER
  return (
    <div className="sheet scroll @container min-h-0 min-w-0 flex-1 text-[13px]">
      <div className="flex flex-col-reverse gap-3 @[760px]:flex-row">
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-[11px] text-neutral-500">Người vẽ tự chọn dáng và mặt theo lời kể. Muốn đúng cái nào thì nhắc trong lời kể, ví dụ “tôi ngồi thiền, làm cái mặt meme chê” hoặc “tôi đập tay với bạn”. Dáng động tự chạy; hình tĩnh rê chuột vào mới cử động.</p>
        {roles.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {roles.map((r) => <button key={r.id} type="button" aria-pressed={r.id === role.id} className={`chip ${r.id === role.id ? 'chip-on' : ''}`} onClick={() => setPicked(r.id)}>{r.name}</button>)}
          </div>
        )}
        <div role="tablist" aria-label="Loại dáng" className="flex flex-wrap gap-1 rounded-2xl bg-mist p-1">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`flex-1 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 font-medium ${tab === id ? 'bg-white text-brand shadow-sm' : 'text-neutral-500 hover:text-ink'}`}>
              {label} <span className="tabular-nums opacity-60">{counts[id]}</span>
            </button>
          ))}
        </div>
        <div className={tab === 'pairs' ? PAIR_GRID : GRID}>
          {tab === 'pairs' && PAIR_ACTS.map((act) => <PairCard key={`${act}-${role.id}`} act={act} role={role} partner={partner} />)}
          {tab === 'moves' && MOVES.map((act) => <Card key={act} name={ACT_NAMES[act]} role={role} act={act} face={ACT_FACE[act]} viewBox={ACT_BOX} />)}
          {tab === 'props' && PROP_ACTS.map((act) => <Card key={act} name={ACT_NAMES[act]} role={role} act={act} face={ACT_FACE[act]} viewBox={act === 'umbrella' ? '-115 -260 230 285' : ACT_BOX} />)}
          {tab === 'poses' && POSES.map((pose) => <Card key={pose} name={POSE_NAMES[pose]} role={role} pose={pose} viewBox={pose === 'lie' || pose === 'lie-prone' ? '-115 -140 230 260' : ACT_BOX} />)}
          {tab === 'faces' && FACES.map((face) => <Card key={face} name={FACE_NAMES[face]} role={role} face={face} viewBox={`-62 ${HEAD_TOP[role.look.height]} 124 118`} />)}
        </div>
      </div>
      <Resources />
      </div>
    </div>
  )
}
