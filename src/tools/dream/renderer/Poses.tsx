/** Poses & faces tab: view every pose and expression the artist can use, try them on your own character. */
import { useEffect, useState } from 'react'
import { UsagePanel } from '../../../core/renderer/components/ui/UsagePanel'
import { library } from '../shared/story'
import { ACTS, FACES, ME, POSES, PROP_ACTS, type Actor, type Role } from '../shared/types'
import { Character } from './Character'
import { useDream } from './store'
import { SMOOTH_RATE, useSmooth } from './useSmooth'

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
  'drive': 'Lái xe hơi', 'ride': 'Chạy mô tô', 'bat': 'Vung gậy', 'sword': 'Vung kiếm', 'umbrella': 'Che ô', 'guitar': 'Đánh đàn', 'book': 'Đọc sách', 'drink': 'Uống nước'
}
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

/** Mode for comparing how much load each takes. */
const MODES = [['still', 'Đứng yên hết'], ['normal', 'Bình thường'], ['all', 'Chạy tất cả']] as const
type Mode = (typeof MODES)[number][0]
/** Frames per second of strokes; the value is the beat set for the whole app (double). 20 is the default power-saving level. */
const SMOOTHNESS = [['10 hình/giây', 20], ['24 hình/giây', SMOOTH_RATE], ['30 hình/giây', 60]] as const

/** Machine measurements and number of running animations, to see how costly action poses are. */
function Cost({ mode, setMode, rate, setRate }: { mode: Mode; setMode: (mode: Mode) => void; rate: number; setRate: (rate: number) => void }) {
  const [running, setRunning] = useState(0)
  useEffect(() => {
    const count = () => setRunning(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity).length)
    const timer = setInterval(count, 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <aside className="space-y-2 rounded-2xl bg-petal p-2.5 @[760px]:sticky @[760px]:top-0 @[760px]:w-64 @[760px]:shrink-0 @[760px]:self-start">
      <h2>Mức tốn máy</h2>
      <div className="flex flex-wrap gap-1">
        {MODES.map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} className={`chip ${mode === id ? 'chip-on' : ''}`} onClick={() => setMode(id)}>{label}</button>)}
      </div>
      <div className="flex flex-wrap gap-1">
        {SMOOTHNESS.map(([label, value]) => <button key={value} type="button" aria-pressed={rate === value} className={`chip ${rate === value ? 'chip-on' : ''}`} onClick={() => setRate(value)}>{label}</button>)}
      </div>
      <p className="text-[11px] text-neutral-500">Hoạt ảnh đang chạy: <b className="tabular-nums">{running}</b></p>
      <UsagePanel />
      <p className="text-[11px] text-neutral-500">Đổi chế độ rồi chờ vài giây cho số ổn định. CPU tính theo một nhân; GPU là của cả máy, gồm cả app khác.</p>
    </aside>
  )
}

const PROPS: readonly string[] = PROP_ACTS
/** Moving poses without objects; the ones with objects have their own tab. */
const MOVES = ACTS.filter((a) => !PROPS.includes(a))
const TABS = [['moves', 'Dáng động'], ['props', 'Dùng đồ vật'], ['poses', 'Dáng tĩnh'], ['faces', 'Vẻ mặt']] as const
type Tab = (typeof TABS)[number][0]
const ACT_BOX = '-115 -235 230 260'

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2'

export function Poses() {
  const settings = useDream((s) => s.settings)
  const [picked, setPicked] = useState(ME)
  const [mode, setMode] = useState<Mode>('normal')
  const [rate, setRate] = useState<number>(SMOOTH_RATE)
  const [tab, setTab] = useState<Tab>('moves')
  const counts: Record<Tab, number> = { moves: MOVES.length, props: PROP_ACTS.length, poses: POSES.length, faces: FACES.length }
  useSmooth(rate)
  // A character from a photo has poses and faces drawn by the artist per frame, so it cannot be previewed here.
  const roles = library(settings).filter((r) => !r.art)
  const role = roles.find((r) => r.id === picked) ?? roles[0]!
  return (
    <div className="sheet scroll @container min-h-0 min-w-0 flex-1 text-[13px]">
      <div className="flex flex-col-reverse gap-3 @[760px]:flex-row">
      <div className={`min-w-0 flex-1 space-y-2 ${mode === 'still' ? 'dm-still' : mode === 'all' ? 'dm-all' : ''}`}>
      <p className="text-[11px] text-neutral-500">Người vẽ tự chọn dáng và mặt theo lời kể. Muốn đúng cái nào thì nhắc trong lời kể, ví dụ “tôi ngồi thiền, làm cái mặt meme chê”. Dáng động tự chạy; hình tĩnh rê chuột vào mới cử động.</p>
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
      <div className={GRID}>
        {tab === 'moves' && MOVES.map((act) => <Card key={act} name={ACT_NAMES[act]} role={role} act={act} face={ACT_FACE[act]} viewBox={ACT_BOX} />)}
        {tab === 'props' && PROP_ACTS.map((act) => <Card key={act} name={ACT_NAMES[act]} role={role} act={act} face={ACT_FACE[act]} viewBox={act === 'umbrella' ? '-115 -260 230 285' : ACT_BOX} />)}
        {tab === 'poses' && POSES.map((pose) => <Card key={pose} name={POSE_NAMES[pose]} role={role} pose={pose} viewBox={pose === 'lie' || pose === 'lie-prone' ? '-115 -140 230 260' : ACT_BOX} />)}
        {tab === 'faces' && FACES.map((face) => <Card key={face} name={FACE_NAMES[face]} role={role} face={face} viewBox={`-62 ${HEAD_TOP[role.look.height]} 124 118`} />)}
      </div>
      </div>
      <Cost mode={mode} setMode={setMode} rate={rate} setRate={setRate} />
      </div>
    </div>
  )
}
