import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { Game } from './Game'

/** Cả game nằm trên một màn, không chia tab. */
export function Screen() {
  return (
    <>
      <AppHeader tabs={[]} current="" onSelect={() => {}} />
      <Game />
    </>
  )
}
