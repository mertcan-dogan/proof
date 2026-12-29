/**
 * Every journal day is a plain "YYYY-MM-DD" label, never a moment in time.
 * Clocks are only consulted once, to decide which label "now" belongs to.
 * That keeps clock changes from ever shifting or duplicating a day.
 */
export type DayKey = string

export const TIME_ZONE = 'Europe/London'
/** Before this hour, "today" is still the day that just ended. */
export const DAY_STARTS_AT = 3
export const EVENING_STARTS_AT = 17
export const GOAL_DAYS = 28

const DAY_MS = 86_400_000

const londonClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

function londonNow(now: Date): { day: DayKey; hour: number } {
  const parts: Record<string, string> = {}
  for (const p of londonClock.formatToParts(now)) parts[p.type] = p.value
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

function toUtc(day: DayKey): number {
  return Date.parse(`${day}T00:00:00Z`)
}

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const ms = toUtc(value)
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value
}

export function addDays(day: DayKey, count: number): DayKey {
  // Built by hand: over years of habits this runs tens of thousands of times.
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8) + count))
  const two = (n: number) => (n < 10 ? `0${n}` : n)
  return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`
}

export function daysBetween(from: DayKey, to: DayKey): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS)
}

/** The journal day a moment belongs to. */
export function journalDay(now: Date = new Date()): DayKey {
  const { day, hour } = londonNow(now)
  return hour < DAY_STARTS_AT ? addDays(day, -1) : day
}

/** The hour of the day, 0 to 23, in the journal's own time. */
export const hourOf = (now: Date = new Date()) => londonNow(now).hour

export type Phase = 'morning' | 'evening'

export function phaseFor(now: Date = new Date()): Phase {
  const { hour } = londonNow(now)
  return hour >= EVENING_STARTS_AT || hour < DAY_STARTS_AT ? 'evening' : 'morning'
}

export function goalEnd(start: DayKey): DayKey {
  return addDays(start, GOAL_DAYS)
}

/** 1 on the start date, 28 on the last day. Can be below 1 or above 28. */
export function goalDayNumber(start: DayKey, day: DayKey): number {
  return daysBetween(start, day) + 1
}

const longDay = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** "4 Ocak Pazartesi" */
export function formatDay(day: DayKey): string {
  return longDay.format(new Date(toUtc(day)))
}

/** "4 Ocak" and "Pazartesi", for where one line has no room for both. */
export function dayParts(day: DayKey): { date: string; weekday: string } {
  const parts = longDay.formatToParts(new Date(toUtc(day)))
  const of = (type: string) => parts.find((p) => p.type === type)!.value
  return { date: `${of('day')} ${of('month')}`, weekday: of('weekday') }
}

const fullDay = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
})

/** "4 Ocak 2027 Pazartesi" */
export function formatFullDay(day: DayKey): string {
  return fullDay.format(new Date(toUtc(day)))
}

// Weeks, named by their Monday

export function weekOf(day: DayKey): DayKey {
  return addDays(day, -weekday(day))
}

/** 0 for Monday. */
export const weekday = (day: DayKey) => (new Date(toUtc(day)).getUTCDay() + 6) % 7

export function isSunday(day: DayKey): boolean {
  return addDays(weekOf(day), 6) === day
}

const shortDay = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long' })

/** "4–10 Ocak" or "28 Aralık – 3 Ocak" */
export function formatWeek(monday: DayKey): string {
  const sunday = addDays(monday, 6)
  const end = shortDay.format(new Date(toUtc(sunday)))
  return monthOf(monday) === monthOf(sunday)
    ? `${Number(monday.slice(8))}–${end}`
    : `${shortDay.format(new Date(toUtc(monday)))} – ${end}`
}

// Months, as "YYYY-MM"

export type MonthKey = string

export function monthOf(day: DayKey): MonthKey {
  return day.slice(0, 7)
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(y, m - 1 + count, 1)).toISOString().slice(0, 7)
}

/** The days of a month, led by blanks so the first column is Monday. */
export function monthGrid(month: MonthKey): (DayKey | null)[] {
  const first = `${month}-01`
  const blanks = (new Date(toUtc(first)).getUTCDay() + 6) % 7
  const length = daysBetween(first, `${addMonths(month, 1)}-01`)
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ]
}

const monthName = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', month: 'long', year: 'numeric' })

/** "Ocak 2027" */
export function formatMonth(month: MonthKey): string {
  return monthName.format(new Date(toUtc(`${month}-01`)))
}
