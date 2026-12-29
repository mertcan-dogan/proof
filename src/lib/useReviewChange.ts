import { useEffect, useState } from 'react'
import { addDays, type DayKey } from './dates'
import { getReview } from './db'

/** What the review before this week said would change, so Sunday's thought reaches Monday. */
export function useReviewChange(week: DayKey): string {
  const [text, setText] = useState('')
  useEffect(() => {
    let live = true
    setText('')
    getReview(addDays(week, -7)).then((r) => { if (live) setText(r?.change.trim() ?? '') }, () => {})
    return () => { live = false }
  }, [week])
  return text
}
