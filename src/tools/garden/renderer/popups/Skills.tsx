import { RARITIES } from '../../shared/catalog'
import { LEVEL_GEMS, levelGift, levelOf, perksOf, SKILLS, skillsUpTo, XP_BONUS, type Skill } from '../../shared/level'
import { useGarden } from '../store'
import { Popup } from './bits'
import { Hint } from './Hint'
import { rewardParts } from './rewards'

/** Number of upcoming levels previewed. */
const AHEAD = 12

export function Skills() {
  const xp = useGarden((s) => s.garden.xp)
  const { level, into, need } = levelOf(xp)
  const perks = perksOf(xp)
  const now: Record<Skill, string> = {
    water: `−${perks.water}% (tối đa ${SKILLS.water.max}%)`,
    luck: `Bậc ${perks.luck}/${SKILLS.luck.max}`,
    gems: `Đã tặng ${perks.gems * LEVEL_GEMS} 💎`,
    xp: `+${perks.xp * XP_BONUS} mỗi lần thu`
  }
  const skills = skillsUpTo(level + AHEAD)
  // A few just-unlocked levels sit on top, upcoming levels below.
  const first = Math.max(2, level - 2)
  return (
    <Popup title="Kinh nghiệm & kỹ năng" tall>
      <div className="flex h-full flex-col gap-3">
        <div className="rounded-2xl bg-linear-to-br from-amber-100 to-orange-100 px-3 py-2">
          <p className="flex items-baseline justify-between"><b className="text-[18px]">⭐ Cấp {level}</b><span className="text-[11px] text-black/45">{into}/{need} kinh nghiệm</span></p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(into / need) * 100}%` }} /></div>
          <div className="mt-1 flex justify-end">
            <Hint label="Kinh nghiệm mỗi cây">
              <ul className="space-y-1">
                {RARITIES.map((r) => <li key={r.id} className="flex justify-between"><span>Cây {r.name}</span><b>{r.xp}</b></li>)}
              </ul>
            </Hint>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {(Object.keys(SKILLS) as Skill[]).map((skill) => (
            <li key={skill} className="rounded-2xl bg-white px-2.5 py-1.5 shadow-sm">
              <p className="text-[12px] font-bold">{SKILLS[skill].icon} {SKILLS[skill].name}</p>
              <p className="text-[11px] text-neutral-500">{now[skill]}</p>
            </li>
          ))}
        </ul>
        <ol aria-label="Bảng cấp" className="scroll min-h-0 flex-1 space-y-1 overflow-y-auto">
          {skills.slice(first - 2).map((skill, i) => {
            const at = first + i
            const open = at <= level
            return (
              <li key={at} className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] ${open ? 'bg-emerald-50' : 'bg-white text-neutral-400'}`}>
                <b className="w-12 shrink-0">Cấp {at}</b>
                <span aria-hidden className={open ? '' : 'grayscale'}>{SKILLS[skill].icon}</span>
                <span className="min-w-0 flex-1">{SKILLS[skill].detail}</span>
                <span className={`shrink-0 font-bold ${open ? '' : 'grayscale'}`} title="Quà kèm khi lên cấp">
                  {rewardParts(levelGift(at)).map((part, n) => <span key={n}>+{part.icon} {part.text}</span>)}
                </span>
                <span aria-label={open ? 'đã mở' : 'chưa mở'}>{open ? '✅' : '🔒'}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </Popup>
  )
}
