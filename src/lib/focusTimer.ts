import { createElement, useEffect } from 'react'
import { useCelebrate } from '../components/Celebrate'
import { Timer } from '../components/icons'
import { chime } from './chime'
import { journalDay } from './dates'
import { useStore, type Store } from './store'

const RUNNING = 'proof-focus'
export type Running = { endsAt: number; minutes: number; label: string }

/** A running timer is remembered, so closing the app does not lose it. */
export const readRunning = (): Running | null => {
  try {
    const r = JSON.parse(localStorage.getItem(RUNNING) ?? 'null') as Running | null
    return r && typeof r.endsAt === 'number' && typeof r.minutes === 'number' && typeof r.label === 'string' ? r : null
  } catch { return null }
}
export const keepRunning = (r: Running | null) => {
  try {
    if (r) localStorage.setItem(RUNNING, JSON.stringify(r))
    else localStorage.removeItem(RUNNING)
  } catch { /* The timer still works while the app stays open. */ }
}

/** Notes the minutes on the day they ended. The id makes doing it twice harmless. */
export function noteSession(store: Store, r: Running, minutes: number) {
  store.add('session', { label: r.label, minutes }, { id: `focus:${r.endsAt}`, date: journalDay(new Date(Math.min(r.endsAt, Date.now()))) })
}

/** Finishes a timer that ran out while another page was open or the app was closed. */
export function useSettledTimer() {
  const store = useStore()
  const celebrate = useCelebrate()
  useEffect(() => {
    const look = () => {
      const r = readRunning()
      if (!r || r.endsAt > Date.now()) return
      keepRunning(null)
      noteSession(store, r, r.minutes)
      chime()
      celebrate({ art: createElement('span', { className: 'scale-150 text-pen' }, createElement(Timer)), title: `${r.minutes} dakika tamam`, text: r.label || 'Dikkatin sende kaldı.' })
    }
    look()
    const timer = setInterval(look, 1000)
    return () => clearInterval(timer)
  }, [store, celebrate])
}
