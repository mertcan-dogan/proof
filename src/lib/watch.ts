import { addDays, isDayKey, type DayKey } from './dates'
import type { Fields, RecordOf } from './records'

/** The iPhone shortcut that reads Apple Health goes by this name. */
export const SHORTCUT = 'Proof Saat'
export const runShortcut = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}`

const SLEEP = ['UYKU', 'UYKU SÜRESİ', 'UYKU GÜNÜ'] as const

/** What goes in the shortcut's Text action. The values are put under each line there. */
export const template = `PROOF SAAT\n${['ADIM', 'ADIM GÜNÜ', 'NABIZ', 'NABIZ GÜNÜ', ...SLEEP].map((p) => `${p}\n\n`).join('')}`

// The numbers and how they are shown

export type Settings = Fields<'watchset'>
export type Metric = Settings['metrics'][number]

const plain = { today: true, big: false, target: null, aim: 'least', habitId: '' } as const
const builtIn: Metric[] = [
  { ...plain, id: 'steps', name: 'Adım', unit: '', big: true },
  { ...plain, id: 'sleep', name: 'Uyku', unit: '' },
  { ...plain, id: 'pulse', name: 'Dinlenme nabzı', unit: '', aim: 'most' },
]
export const isOwn = (m: Metric) => !builtIn.some((b) => b.id === m.id)

/** In the chosen order, with nothing the app knows of left out. */
export const metricsOf = (saved?: Settings): Metric[] =>
  [...(saved?.metrics ?? []), ...builtIn.filter((b) => !saved?.metrics.some((m) => m.id === b.id))]
export const settingsOf = (saved?: Settings): Settings => ({ card: saved?.card ?? true, place: saved?.place ?? 'top', metrics: metricsOf(saved) })

const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })
export function show(m: Metric, value: number): string {
  if (m.id !== 'sleep') return `${number.format(value >= 100 ? Math.round(value) : value)}${m.unit ? ` ${m.unit}` : ''}`
  const all = Math.round(value), h = Math.floor(all / 60)
  return [h > 0 && `${h} sa`, (all % 60 > 0 || h === 0) && `${all % 60} dk`].filter(Boolean).join(' ')
}
export const reached = (m: Metric, value: number | undefined) =>
  m.target !== null && value !== undefined && (m.aim === 'least' ? value >= m.target : value <= m.target)

const upper = (text: string) => text.trim().toLocaleUpperCase('tr')
/** The line a number of one's own goes by in the shortcut. */
export const headingOf = (m: { id: string; name: string }) => (m.id === 'steps' ? 'ADIM' : m.id === 'pulse' ? 'NABIZ' : upper(m.name))
/** A name that would be mistaken for another line of the shortcut. */
export const nameTaken = (name: string, metrics: Metric[]) =>
  [...metrics.flatMap((m) => [headingOf(m), `${headingOf(m)} GÜNÜ`, upper(m.name)]), ...SLEEP, 'PROOF SAAT', 'AWAKE', 'CORE', 'DEEP', 'REM', 'IN BED', 'İN BED'].includes(upper(name))

// Reading what the phone wrote

/** "8.234 adım", "8,234" and "8234.0" are all the same number of steps. */
export function readNumber(text: string): number | null {
  const found = /\d[\d.,\s\u00a0\u202f]*/.exec(text)?.[0].replace(/[\s\u00a0\u202f]/g, '').replace(/[.,]$/, '')
  if (!found) return null
  const n = Number(/^\d{1,3}([.,]\d{3})+$/.test(found) ? found.replace(/[.,]/g, '') : found.replace(/[.,](?=.*[.,])/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** "1:05:00", "45:00" and "1 hr 5 min", in minutes. A bare number could mean anything, so it is not guessed. */
export function readLength(text: string): number | null {
  const clock = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (clock) return Number(clock[1] ?? 0) * 60 + Number(clock[2]) + Number(clock[3]) / 60
  const of = (unit: string) => {
    const n = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(?:${unit})`, 'i').exec(text)?.[1]
    return n === undefined ? null : Number(n.replace(',', '.'))
  }
  const [h, m, s] = [of('h|sa'), of('m|dk|dak'), of('s(?!a)|sn')]
  return h === null && m === null && s === null ? null : (h ?? 0) * 60 + (m ?? 0) + (s ?? 0) / 60
}

const months = [['jan', 'oca'], ['feb', 'şub'], ['mar'], ['apr', 'nis'], ['may'], ['jun', 'haz'], ['jul', 'tem'], ['aug', 'ağu'], ['sep', 'eyl'], ['oct', 'eki'], ['nov', 'kas'], ['dec', 'ara']]

/** "29 Dec 2026 at 02:45" as the clock on the wall said it: its day, and minutes that can be compared. */
export function readMoment(text: string): { day: DayKey; at: number } | null {
  const t = text.replace(/[\u00a0\u202f]/g, ' ').toLocaleLowerCase('en')
  let found = /(\d{4})-(\d{2})-(\d{2})/.exec(t), y = found?.[1], m = Number(found?.[2]), d = found?.[3]
  if (!found && (found = /(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(t))) { d = found[1]; m = Number(found[2]); y = found[3] }
  if (!found) {
    const first = /(\d{1,2})\.? ([a-zçğıöşü]{3,})\.?,? (\d{4})/.exec(t)
    const american = first ? null : /([a-zçğıöşü]{3,})\.? (\d{1,2}),? (\d{4})/.exec(t)
    found = first ?? american
    if (!found) return null
    const name = (first ? found[2] : found[1])!
    d = first ? found[1] : found[2]
    y = found[3]
    m = months.findIndex((names) => names.some((n) => name.startsWith(n))) + 1
  }
  const day = `${y}-${String(m).padStart(2, '0')}-${d!.padStart(2, '0')}`
  if (!isDayKey(day)) return null
  const clock = /(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(am|pm)?/.exec(t.slice(found.index + found[0].length))
  let hour = Number(clock?.[1] ?? 0)
  if (clock?.[3]) hour = (hour % 12) + (clock[3] === 'pm' ? 12 : 0)
  return { day, at: Date.parse(`${day}T00:00:00Z`) / 60_000 + hour * 60 + Number(clock?.[2] ?? 0) }
}

const dayAt = (at: number) => new Date(at * 60_000).toISOString().slice(0, 10)
const awake = /awake|in bed|uyanık|yatakta/i
/** Longer than this awake, and it was another sleep. */
const APART = 180

/** Minutes asleep, by the day of waking. A stretch told twice, by two sources, counts once. */
function nights(sleeps: { from: number; to: number }[], firstAt: number): Record<DayKey, number> {
  const out: Record<DayKey, number> = {}
  let night: { from: number; to: number; minutes: number } | null = null
  const close = () => {
    // The shortcut looks back to a midnight. A night already begun by then arrives without its start.
    if (night && !(night.from === firstAt && night.from % 1440 < 60)) out[dayAt(night.to)] = (out[dayAt(night.to)] ?? 0) + night.minutes
  }
  for (const s of sleeps.toSorted((a, b) => a.from - b.from)) {
    if (!night || s.from - night.to > APART) { close(); night = { ...s, minutes: s.to - s.from } }
    else if (s.to > night.to) { night.minutes += s.to - Math.max(s.from, night.to); night.to = s.to }
  }
  close()
  return Object.fromEntries(Object.entries(out).map(([d, n]) => [d, Math.round(n)]))
}

export interface WatchNews {
  /** What was read, by day and then by the id of the number. */
  days: Record<DayKey, Record<string, number>>
  /** Sleep came, but not when it was or how long. */
  sleepUnclear: boolean
}

/** Reads what the shortcut copied. Null when it is some other text. */
export function readWatch(text: string, metrics: Metric[], today: DayKey): WatchNews | null {
  const wanted = metrics.filter((m) => m.id !== 'sleep').map((m) => ({ id: m.id, value: headingOf(m), day: `${headingOf(m)} GÜNÜ` }))
  const headings = new Set<string>([...wanted.flatMap((w) => [w.value, w.day]), ...SLEEP])
  const found = new Map<string, string[]>()
  let part: string | null = null
  for (const line of text.split(/\r?\n/).map((l) => l.trim())) {
    const name = upper(line).replace(/:$/, '')
    if (headings.has(name)) found.set((part = name), [])
    else if (line && part) found.get(part)!.push(line)
  }
  if (!found.size) return null
  const of = (p: string) => found.get(p) ?? []

  const days: WatchNews['days'] = {}
  const put = (day: DayKey, id: string, value: number) => {
    // Past midnight the phone is already in tomorrow.
    if (day <= addDays(today, 1) && value >= 0 && value <= 1e7) (days[day] ??= {})[id] = value
  }
  for (const w of wanted) {
    const when = of(w.day)
    if (when.length === of(w.value).length) of(w.value).forEach((raw, i) => {
      const value = readNumber(raw), at = readMoment(when[i]!)
      if (value !== null && at) put(at.day, w.id, value)
    })
  }

  const [stages, lengths, starts] = SLEEP.map(of) as [string[], string[], string[]]
  const parts = stages.map((stage, i) => ({ stage, from: readMoment(starts[i] ?? '')?.at, minutes: readLength(lengths[i] ?? '') }))
  const clear = parts.every((p) => p.from !== undefined && p.minutes !== null) && starts.length === stages.length && lengths.length === stages.length
  if (clear) {
    const sleeps = parts.filter((p) => !awake.test(p.stage)).map((p) => ({ from: p.from!, to: p.from! + p.minutes! }))
    for (const [day, minutes] of Object.entries(nights(sleeps, Math.min(...sleeps.map((s) => s.from))))) put(day, 'sleep', minutes)
  }
  return { days, sleepUnclear: stages.length > 0 && !clear }
}

/** How the mood was on the days with more of something, and with less. Null while there is too little to say. */
export function moodWith(id: string, days: RecordOf<'watch'>[], moods: Map<DayKey, number>) {
  const both = days.flatMap((d) => (d.values[id] !== undefined && moods.has(d.date) ? [{ value: d.values[id], mood: moods.get(d.date)! }] : [])).sort((a, b) => a.value - b.value)
  if (both.length < 10) return null
  const half = Math.floor(both.length / 2), mean = (list: typeof both) => list.reduce((n, d) => n + d.mood, 0) / list.length
  return { less: mean(both.slice(0, half)), more: mean(both.slice(-half)), days: both.length }
}
