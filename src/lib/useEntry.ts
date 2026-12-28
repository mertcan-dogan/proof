import { useCallback } from 'react'
import { getEntry, saveEntry } from './db'
import type { DayKey } from './dates'
import { emptyEntry, type EntryFields } from './types'
import { useAutosave } from './useAutosave'

export function useEntry(day: DayKey, goalId: string) {
  const { value: entry, ...rest } = useAutosave<EntryFields>(
    emptyEntry,
    useCallback(() => getEntry(day), [day]),
    useCallback((changes: Partial<EntryFields>) => saveEntry(day, goalId, changes), [day, goalId]),
  )
  return { entry, ...rest }
}
