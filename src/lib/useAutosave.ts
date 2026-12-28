import { useCallback, useEffect, useRef, useState } from 'react'

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed' | 'unreadable'

/**
 * One saved page, written on every change with no delay, because a phone can
 * close the app at any moment. Failed changes are kept and sent again with
 * the next change or on retry. Pass stable functions; remount to switch page.
 */
export function useAutosave<T extends object>(
  empty: T,
  load: () => Promise<T | null>,
  store: (changes: Partial<T>) => Promise<unknown>,
) {
  const [value, setValue] = useState<T | null>(null)
  const [status, setStatus] = useState<SaveState>('idle')
  const [attempt, setAttempt] = useState(0)
  const unsaved = useRef<Partial<T>>({})
  const latest = useRef(0)

  useEffect(() => {
    let live = true
    load().then(
      (found) => {
        if (!live) return
        setValue(found ?? empty)
        setStatus('idle')
      },
      () => live && setStatus('unreadable'),
    )
    return () => { live = false }
  }, [load, empty, attempt])

  const save = useCallback((changes: Partial<T>) => {
    unsaved.current = { ...unsaved.current, ...changes }
    const turn = ++latest.current
    setStatus('saving')
    store(unsaved.current).then(
      () => {
        if (turn !== latest.current) return
        unsaved.current = {}
        setStatus('saved')
      },
      () => turn === latest.current && setStatus('failed'),
    )
  }, [store])

  const change = useCallback((changes: Partial<T>) => {
    setValue((v) => ({ ...(v ?? empty), ...changes }))
    save(changes)
  }, [save, empty])

  const retry = useCallback(() => {
    if (Object.keys(unsaved.current).length) save({})
    else setAttempt((n) => n + 1)
  }, [save])

  return { value, change, status, retry }
}
