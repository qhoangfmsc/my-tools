import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { Game } from './Game'

/** The whole game sits on one screen, no tabs. */
export function Screen() {
  return (
    <>
      <AppHeader tabs={[]} current="" onSelect={() => {}} />
      <Game />
    </>
  )
}
