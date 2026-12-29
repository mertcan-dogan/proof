import { useState } from 'react'

const keyFor = (name: string) => `proof-draft:${name}`

/** What is half-written under this name right now, or its start. */
export function readDraft<T>(name: string | null, start: T): T {
  try {
    const kept = name && localStorage.getItem(keyFor(name))
    return kept ? (JSON.parse(kept) as T) : start
  } catch { return start }
}

export function clearDraft(name: string) {
  try { localStorage.removeItem(keyFor(name)) } catch { /* Nothing was kept. */ }
}

/** Brings along what was half-written under an older name. */
export function moveDraft(from: string, to: string) {
  try {
    const kept = localStorage.getItem(keyFor(from))
    if (kept && !localStorage.getItem(keyFor(to))) localStorage.setItem(keyFor(to), kept)
  } catch { return }
  clearDraft(from)
}

/**
 * State for something half-written, kept on the phone so that going back or
 * closing the app does not lose it. Setting it back to its start clears it.
 * Without a name it is ordinary state.
 */
export function useDraft<T>(name: string | null, start: T): [T, (value: T) => void] {
  const key = name && keyFor(name)
  const [value, setValue] = useState<T>(() => readDraft(name, start))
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
