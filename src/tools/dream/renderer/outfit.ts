/**
 * What a character actually wears. Looks saved before tops and bottoms were split have no `bottom` or `shoes`, and some
 * have a retired outfit as `top`: `dressed` turns them into the current top + bottom + shoes that look the same.
 */
import { SETS, type Look } from '../shared/types'

type Top = Look['top']
type Bottom = NonNullable<Look['bottom']>
type Shoes = NonNullable<Look['shoes']>

/** Retired outfits: the top they draw as now, and the bottom and shoes they used to come with. */
const RETIRED: Partial<Record<Top, { top?: Top; bottom: Bottom; shoes?: Shoes }>> = {
  skirt: { top: 'tshirt', bottom: 'skirt', shoes: 'flats' },
  cardigan: { bottom: 'skirt', shoes: 'flats' },
  'tank-set': { top: 'tank', bottom: 'shorts' },
  'deep-v-set': { top: 'deep-v', bottom: 'shorts', shoes: 'sandals' },
  hiphop: { bottom: 'wide-leg' },
  korean: { bottom: 'trousers' },
  vest: { bottom: 'trousers', shoes: 'leather' },
  sporty: { bottom: 'joggers' }
}

export const isSet = (top: Top) => (SETS as readonly string[]).includes(top)

/** Sets worn over trousers of their own (the trousers they come with); the long robes and gowns cover the legs instead. */
const UNDER: Partial<Record<Top, { bottom: Bottom; shoes: Shoes }>> = {
  'ao-dai': { bottom: 'wide-leg', shoes: 'leather' }, samurai: { bottom: 'wide-leg', shoes: 'sandals' }, assassin: { bottom: 'joggers', shoes: 'boots' },
  knight: { bottom: 'trousers', shoes: 'boots' }, renaissance: { bottom: 'trousers', shoes: 'boots' }
}
/** Whether a set leaves its trousers showing: a woman's Renaissance outfit is a floor-length gown. */
export const wearsPants = (look: Pick<Look, 'top' | 'gender'>) => !!UNDER[look.top] && !(look.top === 'renaissance' && look.gender === 'female')
const SKIRTS: Bottom[] = ['mini-skirt', 'skirt', 'long-skirt']

export type Dressed = Look & { bottom: Bottom; shoes: Shoes }

export function dressed(look: Look): Dressed {
  const old = look.bottom ? undefined : RETIRED[look.top]
  const top = RETIRED[look.top]?.top ?? look.top
  const bottom = look.bottom ?? old?.bottom ?? 'jeans'
  const skirted = isSet(top) || SKIRTS.includes(bottom)
  const under = UNDER[top]
  const shoes = look.shoes ?? old?.shoes ?? (under && (look.gender === 'male' || top !== 'ao-dai') ? under.shoes : skirted ? 'flats' : 'sneakers')
  // The ao dai is always worn over wide white silk trousers.
  if (top === 'ao-dai') return { ...look, top, bottom: 'wide-leg', bottomColor: '#f7f3ea', shoes }
  return { ...look, top, bottom: under ? under.bottom : bottom, shoes }
}
