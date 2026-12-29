import { useEffect, useState } from 'react'
import { journalDay, type DayKey } from './dates'

/** Today's journal day, kept right while the app stays open. */
export function useToday(): DayKey {
  const [today, setToday] = useState(() => journalDay())
  useEffect(() => {
    const look = () => setToday(journalDay())
    const tick = setInterval(look, 30_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  return today
}
