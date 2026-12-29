import { isStamped } from './stamps'
import { addDays, type DayKey } from './dates'
import { emptyEntry, type EntryFields, type Goal } from './types'

const SENT = 'proof-widget'
const TIMES = 'proof-reminder'
const CODE = 'proof-widget-code'
/** Goes up whenever the script can do something new, so Proof knows an older copy is on the phone. */
export const CODE_VERSION = '3'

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

/** The few lines the home screen widget shows. Nothing else leaves Proof. */
export function widgetNews(
  goal: Goal, day: DayKey, entry: EntryFields | null, count: number, next?: EntryFields | null, times = reminderTimes(),
): string {
  const e = entry ?? emptyEntry
  const tomorrow = next?.action.trim().slice(0, 200)
  return JSON.stringify({
    v: 1, day, start: goal.startDate, count,
    who: goal.identity.trim() ? `Ben her gün ${goal.identity.trim()} biriyim.` : '',
    action: e.action.trim().slice(0, 200),
    sealed: isStamped(e),
    written: e.did === 'no',
    ...(tomorrow ? { next: { day: addDays(day, 1), action: tomorrow } } : {}),
    ...(times ? { remind: times } : {}),
  })
    // Only plain letters and numbers inside, so it reads the same however often the address is decoded.
    .replace(/[^\x20-\x7e]|[%+&#?]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

type News = { day: DayKey; action: string; sealed: boolean; written: boolean; next?: { day: DayKey; action: string } }

/** True when the widget already says this by itself, as on a morning whose step was chosen the evening before. */
export function saysAlready(last: string, news: string): boolean {
  if (last === news) return true
  try {
    const a = JSON.parse(last) as News, b = JSON.parse(news) as News
    if (a.next?.day !== b.day || b.sealed || b.written || b.next) return false
    const { next, ...before } = a
    return JSON.stringify({ ...before, day: next.day, action: next.action, sealed: false, written: false }) === JSON.stringify(b)
  } catch { return false }
}

/** Opens Scriptable on this phone and hands it the news. */
export const widgetLink = (news: string) => `scriptable:///run/Proof?d=${encodeURIComponent(news)}`

/** What the widget was last told, or null when it has never been set up. */
export const lastNews = () => read(SENT)
export const keepNews = (news: string) => write(SENT, news)
export const forgetNews = () => write(SENT, null)

export const keepCode = () => write(CODE, CODE_VERSION)
/** Whether the newest script was copied from here. */
export const hasNewestCode = () => read(CODE) === CODE_VERSION
