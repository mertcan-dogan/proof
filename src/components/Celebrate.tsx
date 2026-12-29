import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

interface Party { id: number; art: ReactNode; title: string; text?: string }

const Context = createContext<(p: Omit<Party, 'id'>) => void>(() => {})
export const useCelebrate = () => useContext(Context)

const Hold = createContext<(on: boolean) => void>(() => {})
/** While "on", good news waits, so it never covers a question being answered. */
export function useQuiet(on: boolean) {
  const hold = useContext(Hold)
  useEffect(() => {
    if (!on) return
    hold(true)
    return () => hold(false)
  }, [on, hold])
}

const colours = ['var(--color-stamp-1)', 'var(--color-stamp-2)', 'var(--color-stamp-3)', 'var(--color-stamp-4)', 'var(--color-sun)']

function Confetti() {
  return (
    <span aria-hidden className="only-moving pointer-events-none absolute left-1/2 top-4">
      {Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2
        return (
          <span
            key={i}
            className="absolute h-3 w-1.5 animate-fall rounded-sm"
            style={{
              background: colours[i % colours.length], animationDelay: `${(i % 5) * 60}ms`,
              ['--dx' as string]: `${Math.cos(angle) * (90 + (i % 4) * 30)}px`,
              ['--dy' as string]: `${Math.sin(angle) * 90 - 130 + (i % 3) * 30}px`,
            }}
          />
        )
      })}
    </span>
  )
}

/** Good news slides in above the menu, one at a time, and leaves by itself. */
export function CelebrateProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Party[]>([])
  const add = useCallback((p: Omit<Party, 'id'>) => setQueue((q) => [...q, { ...p, id: (q.at(-1)?.id ?? 0) + 1 }]), [])
  const [held, setHeld] = useState(0)
  const hold = useCallback((on: boolean) => setHeld((n) => n + (on ? 1 : -1)), [])
  const now = held > 0 ? undefined : queue[0]
  const close = () => setQueue((q) => q.slice(1))
  useEffect(() => {
    if (!now) return
    const t = setTimeout(close, 5000)
    // Moving on to something else puts all of it away, so it is never in the way of a button.
    const moveOn = () => setQueue([])
    // Not at once: the tap that earned it may still be scrolling the page.
    const listen = setTimeout(() => {
      window.addEventListener('scroll', moveOn, { passive: true })
      window.addEventListener('pointerdown', moveOn)
    }, 500)
    return () => {
      clearTimeout(t)
      clearTimeout(listen)
      window.removeEventListener('scroll', moveOn)
      window.removeEventListener('pointerdown', moveOn)
    }
  }, [now])
  return (
    <Context.Provider value={add}>
      <Hold.Provider value={hold}>{children}</Hold.Provider>
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md">
        {now && (
          <div key={now.id} className="pointer-events-auto relative animate-toast">
            <Confetti />
            <button type="button" onPointerDown={(e) => e.nativeEvent.stopImmediatePropagation()} onClick={close} className="relative flex w-full items-center gap-4 rounded-2xl bg-raised p-4 text-left shadow-[0_8px_40px_rgb(20_28_50/0.28)] ring-1 ring-rule">
              <span className="grid size-16 shrink-0 place-items-center">{now.art}</span>
              <span className="min-w-0">
                <span className="block font-serif text-xl leading-tight break-words">{now.title}</span>
                {now.text && <span className="mt-1 block text-soft">{now.text}</span>}
              </span>
              <span className="sr-only">Kapat</span>
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
