import { useCallback, useEffect, useState } from 'react'
import { ENTRY_SAVED, getAllEntries } from './db'
import type { Entry } from './types'

/** Every written day, read again shortly after one is saved. */
export function useEntries() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    setFailed(false)
    getAllEntries().then(setEntries, () => setFailed(true))
  }, [])
  useEffect(() => {
    load()
    let wait: ReturnType<typeof setTimeout> | undefined
    const later = () => {
      clearTimeout(wait)
      wait = setTimeout(load, 400)
    }
    window.addEventListener(ENTRY_SAVED, later)
    return () => {
      clearTimeout(wait)
      window.removeEventListener(ENTRY_SAVED, later)
    }
  }, [load])
  return { entries, failed, load }
}
