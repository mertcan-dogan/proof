import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'
import type { IfThenPlan } from '../lib/types'

const SECONDS = 60

/** Counts down from a finish time, so it stays right if the phone sleeps. */
export function PictureTimer({
  action, plan, done, onDone,
}: { action: string; plan: IfThenPlan; done: boolean; onDone: () => void }) {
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
          ? `Başladığın anda nerede olduğunu gör: ${action.trim()}`
          : 'Adımına başladığın anda nerede olduğunu gör.'
        : left > 20
          ? 'Şimdi zor gelen kısım. Sende bırakma isteği uyandıran şeyi fark et.'
          : `Yine de devam ettiğini gör. Hatırla: Eğer ${plan.ifText}, o zaman ${plan.thenText}.`
    return (
      <section className="rounded-xl bg-wash p-6">
        <p role="timer" className="font-serif text-6xl tabular-nums">{left}</p>
        <p aria-live="polite" className="mt-4 min-h-24 font-serif text-xl">{step}</p>
        <Button kind="quiet" onClick={() => setEndsAt(null)}>Durdur</Button>
      </section>
    )
  }

  return (
    <section className="rounded-xl bg-wash p-6">
      <h2 className="font-serif text-2xl">Yaparken kendini gözünde canlandır</h2>
      <p className="mt-2">
        {done
          ? 'Provasını yaptın. Asıl önemli olan yapmak, o yüzden söylediğin zamanda başla.'
          : '60 saniye boyunca, zor gelen kısmı da dahil, adımı attığını zihninde prova et.'}
      </p>
      <div className="mt-4">
        <Button kind={done ? 'quiet' : 'main'} onClick={start}>
          {done ? 'Bir daha prova et' : '60 saniyeyi başlat'}
        </Button>
      </div>
    </section>
  )
}
