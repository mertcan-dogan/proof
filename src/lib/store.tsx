import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { journalDay, type DayKey } from './dates'
import { deleteRecords, getRecords, saveRecord } from './db'
import { ofKind, type AnyRecord, type Fields, type Kind, type RecordOf } from './records'

export interface Store {
  all: AnyRecord[]
  of: <K extends Kind>(kind: K) => RecordOf<K>[]
  /** Adds a record. With an id that exists, it takes that record's place. */
  add: <K extends Kind>(kind: K, fields: Fields<K>, at?: { id?: string; date?: DayKey }) => RecordOf<K>
  patch: <K extends Kind>(record: RecordOf<K>, changes: Partial<Fields<K> & { date: DayKey }>) => void
  remove: (...ids: string[]) => void
}

const Context = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(Context)
  if (!store) throw new Error('No store')
  return store
}

type Job = { record: AnyRecord; changes: object } | 'remove'

/**
 * Holds every record in memory and writes each change straight away. A change
 * that could not be written is kept and sent again, and the page says so.
 */
export function StoreProvider({ children, onUnreadable }: { children: ReactNode; onUnreadable: ReactNode }) {
  const [all, setAll] = useState<AnyRecord[] | null>(null)
  const [unreadable, setUnreadable] = useState(false)
  const [failed, setFailed] = useState(false)
  const waiting = useRef(new Map<string, Job>())
  const latest = useRef<AnyRecord[]>([])

  useEffect(() => {
    let live = true
    getRecords().then(
      (found) => {
        if (!live) return
        latest.current = found
        setAll(found)
      },
      () => { if (live) setUnreadable(true) },
    )
    return () => { live = false }
  }, [])

  // Another window may have written since: read again on return, unless
  // something here is still waiting to be written.
  useEffect(() => {
    const reload = () => {
      if (document.visibilityState !== 'visible' || waiting.current.size) return
      const before = latest.current
      getRecords().then((found) => {
        if (latest.current !== before || waiting.current.size) return
        if (JSON.stringify(found) === JSON.stringify([...before].sort((a, b) => (a.id < b.id ? -1 : 1)))) return
        latest.current = found
        setAll(found)
      }, () => {})
    }
    window.addEventListener('focus', reload)
    document.addEventListener('visibilitychange', reload)
    return () => {
      window.removeEventListener('focus', reload)
      document.removeEventListener('visibilitychange', reload)
    }
  }, [])

  const send = useCallback((ids: string[]) => {
    for (const id of ids) {
      const job = waiting.current.get(id)
      if (!job) continue
      const work = job === 'remove' ? deleteRecords([id]) : saveRecord(job.record, job.changes)
      work.then(
        () => {
          if (waiting.current.get(id) === job) waiting.current.delete(id)
          if (!waiting.current.size) setFailed(false)
        },
        () => setFailed(true),
      )
    }
  }, [])

  const actions = useMemo(() => {
    const show = (next: AnyRecord[]) => {
      latest.current = next
      setAll(next)
    }
    const write = (record: AnyRecord, changes: object) => {
      const before = waiting.current.get(record.id)
      waiting.current.set(record.id, {
        record,
        changes: before && before !== 'remove' ? { ...before.changes, ...changes } : changes,
      })
      send([record.id])
    }
    return {
      add: ((type, fields, at) => {
        const now = new Date().toISOString()
        const record = {
          ...fields, type, id: at?.id ?? crypto.randomUUID(), date: at?.date ?? journalDay(), createdAt: now, updatedAt: now,
        } as unknown as AnyRecord
        show([...latest.current.filter((r) => r.id !== record.id), record])
        write(record, record)
        return record
      }) as Store['add'],
      patch: ((record, changes) => {
        const found = latest.current.find((r) => r.id === record.id)
        if (!found) return
        const all = { ...changes, updatedAt: new Date().toISOString() }
        const next = { ...found, ...all } as AnyRecord
        show(latest.current.map((r) => (r.id === next.id ? next : r)))
        write(next, all)
      }) as Store['patch'],
      remove: (...ids: string[]) => {
        show(latest.current.filter((r) => !ids.includes(r.id)))
        for (const id of ids) waiting.current.set(id, 'remove')
        send(ids)
      },
    }
  }, [send])

  const store = useMemo<Store | null>(
    () => {
      if (!all) return null
      // Sorted out once per change. Callers get a copy, because some sort it.
      const sorted = new Map<Kind, AnyRecord[]>()
      const of = <K extends Kind>(kind: K) => {
        if (!sorted.has(kind)) sorted.set(kind, ofKind(all, kind) as unknown as AnyRecord[])
        return [...sorted.get(kind)!] as unknown as RecordOf<K>[]
      }
      return { all, of, ...actions }
    },
    [all, actions],
  )

  if (unreadable) return onUnreadable
  if (!store) return null
  return (
    <Context.Provider value={store}>
      {children}
      {failed && (
        <div role="alert" className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto max-w-xl rounded-xl bg-raised p-4 shadow-card outline-2 outline-alert">
          <p className="text-alert">Son değişikliğin kaydedilmedi. Uygulamayı açık tut.</p>
          <button type="button" className="min-h-11 font-medium text-pen underline underline-offset-4" onClick={() => send([...waiting.current.keys()])}>
            Tekrar kaydet
          </button>
        </div>
      )}
    </Context.Provider>
  )
}
