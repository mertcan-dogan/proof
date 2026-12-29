import { useEffect, useState } from 'react'
import { readRunning } from '../lib/focusTimer'
import { useNav } from '../lib/nav'
import { clock } from '../lib/useCountdown'
import { Timer } from './icons'

/** One line while a timer runs, leading back to its clock. */
export function RunningNote() {
  const { open } = useNav()
  const [left, setLeft] = useState(0)
  useEffect(() => {
    const look = () => setLeft(Math.max(0, Math.ceil(((readRunning()?.endsAt ?? 0) - Date.now()) / 1000)))
    look()
    const timer = setInterval(look, 1000)
    return () => clearInterval(timer)
  }, [])
  if (!left) return null
  return (
    <button type="button" onClick={() => open('focus')} className="mb-4 flex min-h-12 w-full items-center gap-3 rounded-xl bg-raised px-4 text-left text-pen shadow-card">
      <Timer />
      <span className="flex-1 font-medium">Süre işliyor</span>
      <span className="tabular-nums">{clock(left)}</span>
      <span aria-hidden>›</span>
    </button>
  )
}
