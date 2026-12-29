import type { ReactNode } from 'react'
import { useQuiet } from './Celebrate'
import { onInk } from './Stamp'

/** One thing at a time, on a page of ink that covers everything else. */
export function Immersive({ ink, center, children }: { /** Which of the four inks, from 0. */ ink: number; center?: boolean; children: ReactNode }) {
  useQuiet(true)
  return (
    <div className="fixed inset-0 z-40 m-0! overflow-y-auto overscroll-contain" style={onInk(ink)}>
      <div className={`mx-auto flex min-h-full max-w-xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] ${center ? 'items-center justify-center gap-9 text-center' : ''}`}>
        {children}
      </div>
    </div>
  )
}
