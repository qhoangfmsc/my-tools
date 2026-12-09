import { Clove } from './Clove'
import { Globe } from './Globe'
import type { CharacterProps } from './useAnimation'

/** The character currently chosen in settings. */
export function Character(props: CharacterProps) {
  return props.settings.character === 'clove' ? <Clove {...props} /> : <Globe {...props} />
}
