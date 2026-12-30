import { useState } from 'react'
import { addDays, journalDay, type DayKey } from './dates'
import type { Fields } from './records'
import { useStore } from './store'
import { isWhole, readWatch, settingsOf, type Metric, type Settings } from './watch'
import { habitsFor, healthFor, watchFor } from './widget'

export type Fetched = { days: number; sleepUnclear: boolean; skipped: string[] } | 'other' | 'empty'

/** What the watch said, how it is shown, and the ways to change both. */
export function useWatch() {
  const store = useStore()
  const saved = store.of('watchset')[0]
  const settings = settingsOf(saved)
  const all = store.of('watch')
  // A day whose numbers were all taken away says nothing.
  const days = all.filter((d) => Object.keys(d.values).length > 0).sort((a, b) => a.date.localeCompare(b.date))

  const set = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes }
    if (saved) store.patch(saved, next as Fields<'watchset'>)
    else store.add('watchset', next, { id: 'watch-settings' })
  }
  const write = (day: DayKey, values: Record<string, number>) => {
    const before = all.find((d) => d.date === day)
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
      const edge = (id: string) => addDays(found.filter(([, v]) => v[id] !== undefined).map(([day]) => day).sort()[0]!, 1)
      for (const [day, values] of found) {
        const known = days.find((d) => d.date === day), before = known?.values ?? {}
        const next = { ...before, ...values }
        // Where the look back begins, only part of a day or a night may come the second time. After that the newest is right.
        for (const id of ['steps', 'sleep']) {
          if (values[id] !== undefined && before[id] !== undefined && day <= edge(id)) next[id] = Math.max(values[id], before[id])
        }
        if (JSON.stringify(next) !== JSON.stringify(before) || (known && !isWhole('steps', known))) write(day, next)
      }
      return found.length || news.sleepUnclear || news.skipped.length ? { days: found.length, sleepUnclear: news.sleepUnclear, skipped: news.skipped } : 'empty'
    },
  }
}

/** What the widget is told of the watch. */
export function useWidgetWatch(day: DayKey) {
  const { settings, days } = useWatch()
  return watchFor(settings, days, day)
}

/** What it needs to go on by itself, when a shortcut brings newer numbers. */
export function useWidgetHealth(day: DayKey) {
  const { settings, days } = useWatch()
  return healthFor(settings, days, day)
}

/** And of the habits, for those who want them there. */
export function useWidgetHabits(day: DayKey) {
  const store = useStore()
  return habitsFor(store.of('habit'), store.of('check'), day)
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
