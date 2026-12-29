import { useEffect, useRef, useState } from 'react'

/**
 * Counts down to a finish time rather than ticking, so it stays right when the
 * phone sleeps. Keeps the screen on where the phone allows it.
 */
export function useCountdown(endsAt: number | null, onEnd: () => void): number {
  const [now, setNow] = useState(() => Date.now())
  const finish = useRef(onEnd)
  useEffect(() => { finish.current = onEnd })

  useEffect(() => {
    if (endsAt === null) return
    let released = false
    let ended = false
    let lock: WakeLockSentinel | undefined
    // The phone drops the lock whenever the app is left, so ask again on return.
    const stayOn = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock?.request('screen').then((l) => { if (released) void l.release(); else lock = l }, () => {})
    }
    stayOn()
    document.addEventListener('visibilitychange', stayOn)
    const tick = () => {
      setNow(Date.now())
      if (Date.now() >= endsAt && !ended) {
        ended = true
        finish.current()
      }
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => {
      clearInterval(timer)
      released = true
      document.removeEventListener('visibilitychange', stayOn)
      void lock?.release()
    }
  }, [endsAt])

  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000))
}

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
