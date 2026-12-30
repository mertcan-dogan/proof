import { isStamped } from './stamps'
import { addDays, type DayKey } from './dates'
import type { RecordOf } from './records'
import { inOrder, type Check, type Habit } from './habits'
import { headingOf, reached, show, type Settings } from './watch'
import { emptyEntry, type Entry, type EntryFields, type Goal } from './types'

const SENT = 'proof-widget'
const TIMES = 'proof-reminder'
const CODE = 'proof-widget-code'
const TOLD = 'proof-widget-told'
const HEALTH = 'proof-widget-watch'
const HABITS = 'proof-widget-habits'
/** Goes up whenever the script can do something new, so Proof knows an older copy is on the phone. */
export const CODE_VERSION = '10'

const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* Asked for again next time. */ }
}

/** When to be reminded, by the phone's clock. An empty time means not at all. */
export interface Times { morning: string; evening: string }
const isTime = (t: unknown): t is string => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)

export function reminderTimes(): Times | null {
  try {
    const t = JSON.parse(read(TIMES) ?? 'null') as Partial<Times> | null
    if (!t) return null
    const times = { morning: isTime(t.morning) ? t.morning : '', evening: isTime(t.evening) ? t.evening : '' }
    return times.morning || times.evening ? times : null
  } catch { return null }
}
export const keepTimes = (t: Times | null) => write(TIMES, t && JSON.stringify(t))

const whoIs = (goal: Goal) => (goal.identity.trim() ? `Ben her gün ${goal.identity.trim()} biriyim.` : '')

/** Whether the watch's numbers go on the widget, where anyone holding the phone can see them. */
export const sharesWatch = () => read(HEALTH) !== '0'
export const shareWatch = (on: boolean) => write(HEALTH, on ? null : '0')

/** Whether the names of habits go on the widget. Only when asked for. */
export const sharesHabits = () => read(HABITS) === '1'
export const shareHabits = (on: boolean) => write(HABITS, on ? '1' : null)

export interface WidgetHabit { n: string; /** The days it belongs to, Monday first. */ w: number[]; /** One to stay away from. */ q?: true; /** Done today. */ d?: true }
export function habitsFor(habits: Habit[], checks: Check[], today: DayKey): WidgetHabit[] | null {
  if (!sharesHabits()) return null
  const done = new Set(checks.filter((c) => c.date === today).map((c) => c.habitId))
  return inOrder(habits.filter((h) => !h.archived && h.date <= today)).slice(0, 12).map((h) => ({
    n: h.name.trim().slice(0, 40), w: h.days, ...(h.kind === 'quit' ? { q: true as const } : {}), ...(done.has(h.id) ? { d: true as const } : {}),
  }))
}

/** Which of the days before this one were sealed, the last one at the end. Twenty weeks, as many as the widget has room for. */
export function pastFor(entries: Entry[], day: DayKey): string {
  const sealed = new Set(entries.filter(isStamped).map((e) => e.date))
  return Array.from({ length: 140 }, (_, i) => (sealed.has(addDays(day, i - 140)) ? '1' : '0')).join('').replace(/^0+/, '')
}

export interface WidgetWatch { day: DayKey; /** When they were brought in. */ at: string; items: { n: string; t: string; /** How much of the target. */ p?: number; ok?: true; /** The last seven days, between their lowest and highest. */ w: (number | null)[] }[] }

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const two = (n: number) => Math.round(n * 100) / 100

/** The numbers chosen for today, at most three, in the order they were put. Older than yesterday, they say nothing about now. */
export function watchFor(settings: Settings, days: RecordOf<'watch'>[], today: DayKey): WidgetWatch | null {
  const chosen = settings.metrics.filter((m) => m.today)
  const last = days.filter((d) => d.date <= today && d.date >= addDays(today, -1) && chosen.some((m) => d.values[m.id] !== undefined)).sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  if (!last || !sharesWatch()) return null
  const by = new Map(days.map((d) => [d.date, d.values]))
  return {
    day: last.date, at: clock.format(new Date(last.updatedAt)).replace(':', '.'),
    items: chosen.filter((m) => last.values[m.id] !== undefined).slice(0, 3).map((m) => {
      const value = last.values[m.id]!
      const week = Array.from({ length: 7 }, (_, i) => by.get(addDays(last.date, i - 6))?.[m.id] ?? null)
      const known = week.filter((v) => v !== null), low = Math.min(...known), high = Math.max(...known)
      return {
        n: m.name.slice(0, 40), t: show(m, value).slice(0, 40),
        ...(m.target && m.aim === 'least' ? { p: two(Math.min(1, value / m.target)) } : {}),
        ...(reached(m, value) ? { ok: true as const } : {}),
        w: week.map((v) => (v === null ? null : high > low ? two((v - low) / (high - low)) : 0.5)),
      }
    }),
  }
}

/** What the widget needs to read the shortcut by itself: the numbers wanted, and the days it already has. */
export interface WidgetHealth { m: { id: string; n: string; /** Its line in the shortcut. */ h: string; u?: string; g?: number; most?: true }[]; /** When the newest was read. */ s: number; r: Record<DayKey, Record<string, number>> }
export function healthFor(settings: Settings, days: RecordOf<'watch'>[], today: DayKey): WidgetHealth | null {
  const chosen = settings.metrics.filter((m) => m.today).slice(0, 8)
  if (!sharesWatch() || !chosen.length) return null
  const recent = days.filter((d) => d.date <= today && d.date >= addDays(today, -7))
  return {
    m: chosen.map((m) => ({ id: m.id, n: m.name.slice(0, 40), h: headingOf(m), ...(m.unit ? { u: m.unit } : {}), ...(m.target ? { g: m.target } : {}), ...(m.aim === 'most' ? { most: true as const } : {}) })),
    s: Math.max(0, ...recent.map((d) => Date.parse(d.updatedAt))),
    r: Object.fromEntries(recent.map((d) => [d.date, Object.fromEntries(chosen.flatMap((m) => (d.values[m.id] === undefined ? [] : [[m.id, d.values[m.id]!]])))])),
  }
}

/** The few lines the home screen widget shows. Nothing else leaves Proof. */
export function widgetNews(
  goal: Goal, day: DayKey, entry: EntryFields | null, count: number, next?: EntryFields | null, times = reminderTimes(),
  /** The goal tomorrow belongs to, when it is known. */ nextGoal: Goal | null = goal,
  watch: WidgetWatch | null = null,
  { past = '', habits = null, health = null }: { past?: string; habits?: WidgetHabit[] | null; health?: WidgetHealth | null } = {},
): string {
  const e = entry ?? emptyEntry
  const tomorrow = next?.action.trim().slice(0, 200) ?? ''
  const anew = nextGoal && nextGoal.id !== goal.id ? { start: nextGoal.startDate, who: whoIs(nextGoal) } : null
  return JSON.stringify({
    v: 1, day, start: goal.startDate, count,
    who: whoIs(goal),
    action: e.action.trim().slice(0, 200),
    sealed: isStamped(e),
    written: e.did === 'no',
    ...(tomorrow || anew ? { next: { day: addDays(day, 1), action: tomorrow, ...anew } } : {}),
    ...(times ? { remind: times } : {}),
    ...(watch ? { watch } : {}),
    ...(past ? { past } : {}),
    ...(habits ? { habits } : {}),
    ...(health ? { health } : {}),
  })
    // Only plain letters and numbers inside, so it reads the same however often the address is decoded.
    .replace(/[^\x20-\x7e]|[%+&#?]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

type News = { day: DayKey; action: string; sealed: boolean; written: boolean; next?: { day: DayKey; action: string; start?: DayKey; who?: string }; watch?: WidgetWatch; past?: string; habits?: WidgetHabit[]; health?: Partial<WidgetHealth> }

/** True when the widget already says this by itself, as on a morning whose step was chosen the evening before. */
export function saysAlready(last: string, news: string): boolean {
  if (last === news) return true
  try {
    const a = JSON.parse(last) as News, b = JSON.parse(news) as News
    // Which numbers are wanted matters here. The numbers themselves are compared as they are shown.
    for (const n of [a, b]) if (n.health) n.health = { m: n.health.m }
    if (JSON.stringify(a) === JSON.stringify(b)) return true
    if (a.next?.day !== b.day || b.sealed || b.written || b.next) return false
    const { next, ...before } = a
    // Numbers grown old are left out by the widget too.
    if (!b.watch) delete before.watch
    // It moves the days along and clears the ticks by itself. Its count of seals tells of any other change.
    delete before.past
    delete b.past
    if (before.habits) before.habits = before.habits.map(({ d: _, ...h }) => h)
    const { start, who } = next
    return JSON.stringify({
      ...before, day: next.day, action: next.action, sealed: false, written: false, ...(start ? { start, who, count: 0 } : {}),
    }) === JSON.stringify(b)
  } catch { return false }
}

/** Opens Scriptable on this phone and hands it the news. */
export const widgetLink = (news: string) => `scriptable:///run/Proof?d=${encodeURIComponent(news)}`

/** What the widget was last told, or null when it has never been set up. */
export const lastNews = () => read(SENT)
const tell = (news: string | null) => {
  write(SENT, news)
  window.dispatchEvent(new Event(TOLD))
}
export const keepNews = (news: string) => tell(news)
export const forgetNews = () => tell(null)
/** Lets an open page know at once that the widget was told something elsewhere. */
export function onNews(changed: () => void): () => void {
  window.addEventListener(TOLD, changed)
  return () => window.removeEventListener(TOLD, changed)
}

export const keepCode = () => write(CODE, CODE_VERSION)
/** Whether the newest script was copied from here. */
export const hasNewestCode = () => read(CODE) === CODE_VERSION
