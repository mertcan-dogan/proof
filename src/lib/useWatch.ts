import { useState } from 'react'
import { journalDay, type DayKey } from './dates'
import type { Fields } from './records'
import { useStore } from './store'
import { readWatch, settingsOf, type Metric, type Settings } from './watch'

export type Fetched = { days: number; sleepUnclear: boolean } | 'other' | 'empty'

/** What the watch said, how it is shown, and the ways to change both. */
export function useWatch() {
  const store = useStore()
  const saved = store.of('watchset')[0]
  const settings = settingsOf(saved)
  const days = store.of('watch').sort((a, b) => a.date.localeCompare(b.date))

  const set = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes }
    if (saved) store.patch(saved, next as Fields<'watchset'>)
    else store.add('watchset', next, { id: 'watch-settings' })
  }
  const write = (day: DayKey, values: Record<string, number>) => {
    const before = days.find((d) => d.date === day)
    if (before) store.patch(before, { values })
    else store.add('watch', { values }, { id: `watch:${day}`, date: day })
  }
  return {
    settings, days, set,
    metric: (id: string, changes: Partial<Metric>) => set({ metrics: settings.metrics.map((m) => (m.id === id ? { ...m, ...changes } : m)) }),
    /** A number written by hand. Null takes it away. */
    put: (day: DayKey, id: string, value: number | null) => {
      const { [id]: _, ...rest } = days.find((d) => d.date === day)?.values ?? {}
      write(day, value === null ? rest : { ...rest, [id]: value })
    },
    /** Files what the shortcut copied. A day read again takes the newer numbers. */
    take: (text: string): Fetched => {
      const news = readWatch(text, settings.metrics, journalDay())
      if (!news) return 'other'
      const found = Object.entries(news.days)
      for (const [day, values] of found) {
        const before = days.find((d) => d.date === day)?.values ?? {}
        const next = { ...before, ...values }
        // Of a night, only the part since midnight may come the second time.
        if (values.sleep !== undefined && before.sleep !== undefined) next.sleep = Math.max(values.sleep, before.sleep)
        if (JSON.stringify(next) !== JSON.stringify(before)) write(day, next)
      }
      return found.length || news.sleepUnclear ? { days: found.length, sleepUnclear: news.sleepUnclear } : 'empty'
    },
  }
}

const RAN = 'proof-watch-ran'
/** The shortcut was started a moment ago, so its answer is probably waiting. Survives the app being closed meanwhile. */
export function useRan() {
  const [ran, setRan] = useState(() => { try { return Date.now() - Number(localStorage.getItem(RAN)) < 10 * 60_000 } catch { return false } })
  const mark = (on: boolean) => {
    setRan(on)
    try { if (on) localStorage.setItem(RAN, String(Date.now())); else localStorage.removeItem(RAN) } catch { /* Asked again. */ }
  }
  return [ran, mark] as const
}
