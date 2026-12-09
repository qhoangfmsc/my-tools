/** Tab Dáng & mặt: xem mọi dáng và nét mặt người vẽ dùng được, thử trên nhân vật của mình. */
import { useEffect, useState } from 'react'
import { UsagePanel } from '../../../core/renderer/components/ui/UsagePanel'
import { library } from '../shared/story'
import { ACTS, FACES, ME, POSES, type Actor, type Role } from '../shared/types'
import { Character } from './Character'
import { useDream } from './store'
import { SMOOTH_RATE, useSmooth } from './useSmooth'

const POSE_NAMES: Record<Actor['pose'], string> = {
  dung: 'Đứng', ngoi: 'Ngồi', nam: 'Nằm', chay: 'Chạy', bay: 'Bay', nga: 'Té ngã', chi: 'Chỉ tay', 'vay-tay': 'Vẫy tay', nhay: 'Nhảy cẫng', quy: 'Quỳ', lan: 'Lăn',
  'om-dau': 'Ôm đầu', 'gio-tay': 'Giơ hai tay', 'nhay-mua': 'Nhảy múa', 'len-lut': 'Lén lút', 'chay-nhanh': 'Chạy bạt mạng', 'dang-tay': 'Dang tay', 'voi-tay': 'Với tay',
  'ngoi-bet': 'Ngồi bệt', 'nam-sap': 'Nằm sấp', 'suy-nghi': 'Suy nghĩ', 'che-mat': 'Che mặt', 'chong-nanh': 'Chống nạnh', 'khoanh-tay': 'Khoanh tay', 'cui-chao': 'Cúi chào',
  da: 'Đá', dam: 'Đấm', om: 'Ôm', 'tu-choi': 'Từ chối', 'nhon-chan': 'Nhón chân', 'quyet-tam': 'Quyết tâm', 'ngoi-thien': 'Ngồi thiền', 'guc-nga': 'Gục ngã',
  'that-vong': 'Thất vọng', 'gong-suc': 'Gồng sức', 'nghieng-dau': 'Nghiêng đầu'
}
const ACT_NAMES: Record<NonNullable<Actor['act']>, string> = {
  'noi-chuyen': 'Nói chuyện', 'bam-dien-thoai': 'Bấm điện thoại', 'gat-dau': 'Gật đầu', 'lac-dau': 'Lắc đầu', 'ngo-quanh': 'Ngó quanh', 'ngu-gat': 'Ngủ gật', 'vay-chao': 'Vẫy chào', 'vo-tay': 'Vỗ tay',
  'nhun-vai': 'Nhún vai', 'cuoi-rung': 'Cười rung người', 'nhay-mung': 'Nhảy mừng', 'giam-chan': 'Giậm chân', 'dam-lien-tuc': 'Đấm liên tục', 'lac-hong': 'Lắc lư', 'tho-dai': 'Thở dài'
}
/** Mặt hợp với dáng động, để ô xem trước nhìn ra đang làm gì. */
const ACT_FACE: Partial<Record<NonNullable<Actor['act']>, Actor['face']>> = {
  'cuoi-rung': 'cuoi-lon', 'giam-chan': 'tuc-dien', 'dam-lien-tuc': 'nghien-rang', 'tho-dai': 'chan-nan', 'lac-hong': 'vui', 'nhay-mung': 'cuoi-lon', 'ngu-gat': 'buon-ngu'
}
const FACE_NAMES: Record<Actor['face'], string> = {
  'binh-thuong': 'Bình thường', vui: 'Vui', so: 'Sợ', buon: 'Buồn', gian: 'Giận', 'ngac-nhien': 'Ngạc nhiên', nham: 'Nhắm mắt', dau: 'Đau', khoc: 'Khóc', ngau: 'Ngầu',
  'cuoi-lon': 'Cười lớn', 'khoc-to': 'Khóc òa', choang: 'Choáng', yeu: 'Mê tít', 'xau-ho': 'Xấu hổ', 'buon-ngu': 'Buồn ngủ', 'nhay-mat': 'Nháy mắt', 'le-luoi': 'Lè lưỡi',
  'nghi-ngo': 'Nghi ngờ', do: 'Đơ', 'long-lanh': 'Mắt cún', 'gian-xao': 'Cười gian', 'meme-dieu': 'Meme: liếc đểu', 'meme-cuoi-khay': 'Meme: cười khẩy',
  'meme-che': 'Meme: chê', 'meme-kho-hieu': 'Meme: khó hiểu', 'meme-ngao': 'Meme: ngáo ngơ', 'tuc-dien': 'Nổi điên', 'cam-thu': 'Căm thù', 'khinh-bi': 'Khinh thường',
  'hung-huc': 'Hừng hực', 'chan-nan': 'Chán nản', 'nghien-rang': 'Nghiến răng'
}
/** Người cao hay thấp thì đầu lệch đi, khung cắt mặt phải theo. */
const HEAD_TOP = { thap: -190, vua: -205, cao: -223 }

function Card({ name, role, viewBox, pose = 'dung', face = 'binh-thuong', act }: { name: string; role: Role; viewBox: string; pose?: Actor['pose']; face?: Actor['face']; act?: Actor['act'] }) {
  return (
    // Hình tĩnh chỉ cử động khi rê chuột cho đỡ tốn máy; dáng động thì chạy sẵn để thấy.
    <figure className={`${act ? '' : 'dm-hover'} grid justify-items-center rounded-2xl bg-petal p-1.5 hover:bg-blush`}>
      <svg viewBox={viewBox} className="h-24 w-full" aria-hidden>
        <Character actor={{ who: role.id, x: 0, y: 0, h: 200, pose, face, act, flip: false }} role={role} />
      </svg>
      <figcaption className="w-full truncate text-center text-[11px] font-medium">{name}</figcaption>
    </figure>
  )
}

/** Chế độ để so mức tốn máy. */
const MODES = [['still', 'Đứng yên hết'], ['normal', 'Bình thường'], ['all', 'Chạy tất cả']] as const
type Mode = (typeof MODES)[number][0]
/** Số khung/giây của nét vẽ; giá trị là nhịp đặt cho cả app (gấp đôi). 20 là mức tiết kiệm mặc định. */
const SMOOTHNESS = [['10 hình/giây', 20], ['24 hình/giây', SMOOTH_RATE], ['30 hình/giây', 60]] as const

/** Số đo máy và số hoạt ảnh đang chạy, để biết dáng động tốn bao nhiêu. */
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

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2'

export function Poses() {
  const settings = useDream((s) => s.settings)
  const [picked, setPicked] = useState(ME)
  const [mode, setMode] = useState<Mode>('normal')
  const [rate, setRate] = useState<number>(SMOOTH_RATE)
  useSmooth(rate)
  // Nhân vật từ ảnh do người vẽ tự vẽ dáng và mặt theo từng khung, nên không xem trước được ở đây.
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
      <h2>Dáng động ({ACTS.length})</h2>
      <div className={GRID}>
        {ACTS.map((act) => <Card key={act} name={ACT_NAMES[act]} role={role} act={act} face={ACT_FACE[act]} viewBox="-115 -235 230 260" />)}
      </div>
      <h2>Dáng tĩnh ({POSES.length})</h2>
      <div className={GRID}>
        {POSES.map((pose) => <Card key={pose} name={POSE_NAMES[pose]} role={role} pose={pose} viewBox={pose === 'nam' || pose === 'nam-sap' ? '-115 -140 230 260' : '-115 -235 230 260'} />)}
      </div>
      <h2>Vẻ mặt ({FACES.length})</h2>
      <div className={GRID}>
        {FACES.map((face) => <Card key={face} name={FACE_NAMES[face]} role={role} face={face} viewBox={`-62 ${HEAD_TOP[role.look.height]} 124 118`} />)}
      </div>
      </div>
      <Cost mode={mode} setMode={setMode} rate={rate} setRate={setRate} />
      </div>
    </div>
  )
}
