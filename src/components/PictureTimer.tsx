import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'
import type { IfThenPlan } from '../lib/types'

const SECONDS = 60

/** Counts down from a finish time, so it stays right if the phone sleeps. */
export function PictureTimer({
  action, plan, done, short, onDone,
}: { /** Known by now, so one line is enough. */ short: boolean; action: string; plan: IfThenPlan; done: boolean; onDone: () => void }) {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [left, setLeft] = useState(SECONDS)
  const finish = useRef(onDone)
  useEffect(() => { finish.current = onDone })

  useEffect(() => {
    if (endsAt === null) return
    let released = false
    let lock: WakeLockSentinel | undefined
    // Keep the screen on for the minute, where the phone allows it.
    navigator.wakeLock?.request('screen').then(
      (l) => { if (released) void l.release(); else lock = l },
      () => {},
    )
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        setEndsAt(null)
        finish.current()
      }
    }
    const timer = setInterval(tick, 250)
    return () => {
      clearInterval(timer)
      released = true
      void lock?.release()
    }
  }, [endsAt])

  const start = () => {
    setLeft(SECONDS)
    setEndsAt(Date.now() + SECONDS * 1000)
  }

  if (endsAt !== null) {
    const step =
      left > 40
        ? action.trim()
          ? `Başladığın anı gözünde canlandır: ${action.trim()}`
          : 'Adımına başladığın anı gözünde canlandır.'
        : left > 20
          ? 'Şimdi zor gelen kısım. Sende bırakma isteği uyandıran şeyi fark et.'
          : `Yine de devam ettiğini gözünde canlandır. Hatırla: Eğer ${plan.ifText}, o zaman ${plan.thenText}.`
    return (
      <section className="rounded-2xl bg-wash p-6 text-center">
        <div className="relative mx-auto grid size-40 place-items-center">
          <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90" fill="none" strokeWidth="5">
            <circle cx="50" cy="50" r="46" className="stroke-rule" />
            <circle
              cx="50" cy="50" r="46" pathLength={SECONDS} strokeDasharray={`${left} ${SECONDS}`} strokeLinecap="round"
              className="stroke-pen transition-[stroke-dasharray] duration-1000 ease-linear"
            />
          </svg>
          <p role="timer" className="font-serif text-6xl tabular-nums">{left}</p>
        </div>
        <p aria-live="polite" className="mt-5 min-h-24 font-serif text-xl">{step}</p>
        <Button kind="quiet" onClick={() => setEndsAt(null)}>Durdur</Button>
      </section>
    )
  }

  if (short) return <p className="text-center"><Button kind="quiet" onClick={start}>{done ? 'Bir daha prova et' : '60 saniyelik prova'}</Button></p>

  return (
    <section className="rounded-2xl bg-wash p-5">
      <h2 className="font-serif text-xl">60 saniyelik prova</h2>
      <p className="mt-1">
        {done
          ? 'Provan tamam. Asıl önemli olan yapmak, söylediğin zamanda başla.'
          : 'Adımı, zor gelen kısmıyla birlikte zihninde bir kez dene.'}
      </p>
      <div className="mt-1">
        <Button kind="quiet" onClick={start}>
          {done ? 'Bir daha prova et' : '60 saniyeyi başlat'}
        </Button>
      </div>
    </section>
  )
}
