import { useEffect } from 'react'
import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { Board } from './Board'
import { useToday } from './store'

export function Screen() {
  useEffect(() => void useToday.getState().load(), [])
  return (
    <>
      <AppHeader tabs={[]} current="" onSelect={() => {}} />
      <div className="sheet today-sheet mx-auto min-h-0 w-full max-w-[920px]">
        <Board />
      </div>
    </>
  )
}
