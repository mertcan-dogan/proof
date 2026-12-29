import { isStamped } from './stamps'
import type { DayKey } from './dates'
import type { EntryFields, Goal } from './types'

const SENT = 'proof-widget'

/** The few lines the home screen widget shows. Nothing else leaves Proof. */
export function widgetNews(goal: Goal, day: DayKey, entry: EntryFields | null, count: number): string {
  return JSON.stringify({
    v: 1, day, start: goal.startDate, count,
    who: goal.identity.trim() ? `Ben her gün ${goal.identity.trim()} biriyim.` : '',
    action: entry?.action.trim().slice(0, 200) ?? '',
    sealed: !!entry && isStamped(entry),
    written: entry?.did === 'no',
  })
    // Only plain letters and numbers inside, so it reads the same however often the address is decoded.
    .replace(/[^\x20-\x7e]|[%+&#?]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

/** Opens Scriptable on this phone and hands it the news. */
export const widgetLink = (news: string) => `scriptable:///run/Proof?d=${encodeURIComponent(news)}`

/** What the widget was last told, or null when it has never been set up. */
export function lastNews(): string | null {
  try { return localStorage.getItem(SENT) } catch { return null }
}
export function keepNews(news: string) {
  try { localStorage.setItem(SENT, news) } catch { /* The link is simply offered again. */ }
}
export function forgetNews() {
  try { localStorage.removeItem(SENT) } catch { /* Nothing was kept. */ }
}
