import { Clove } from './Clove'
import { Globe } from './Globe'
import type { CharacterProps } from './useAnimation'

/** Nhân vật đang được chọn trong cài đặt. */
export function Character(props: CharacterProps) {
  return props.settings.character === 'clove' ? <Clove {...props} /> : <Globe {...props} />
}
