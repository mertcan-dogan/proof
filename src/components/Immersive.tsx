import { useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useQuiet } from './Celebrate'
import { onInk } from './Stamp'

/** One thing at a time, on a page of ink. Everything underneath is out of reach until it closes. */
export function Immersive({ ink, center, children }: { /** Which of the four inks, from 0. */ ink: number; center?: boolean; children: ReactNode }) {
  useQuiet(true)
  useLayoutEffect(() => {
    const under = document.getElementById('root')
    if (!under) return
    under.inert = true
    return () => { under.inert = false }
  }, [])
  return createPortal(
    <main className="fixed inset-0 z-40 overflow-y-auto overscroll-contain" style={onInk(ink)}>
      <div className={`mx-auto flex min-h-full max-w-xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] ${center ? 'items-center justify-center gap-9 text-center' : ''}`}>
        {children}
      </div>
    </main>,
    document.body,
  )
}
