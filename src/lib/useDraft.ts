import { useState } from 'react'

/**
 * State for something half-written, kept on the phone so that going back or
 * closing the app does not lose it. Setting it back to its start clears it.
 * Without a name it is ordinary state.
 */
export function useDraft<T>(name: string | null, start: T): [T, (value: T) => void] {
  const key = name && `proof-draft:${name}`
  const [value, setValue] = useState<T>(() => {
    try {
      const kept = key && localStorage.getItem(key)
      return kept ? (JSON.parse(kept) as T) : start
    } catch { return start }
  })
  const empty = JSON.stringify(start)
  return [value, (next) => {
    setValue(next)
    if (!key) return
    try {
      const text = JSON.stringify(next)
      if (text === empty) localStorage.removeItem(key)
      else localStorage.setItem(key, text)
    } catch { /* It still works while the page stays open. */ }
  }]
}
