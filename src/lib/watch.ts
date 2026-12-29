/** The iPhone shortcut that reads Apple Health goes by this name. */
export const SHORTCUT = 'Proof Saat'
export const runShortcut = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}`

const parts = ['ADIM', 'ADIM GÜNÜ', 'NABIZ', 'NABIZ GÜNÜ', 'UYKU', 'UYKU SÜRESİ'] as const
type Part = (typeof parts)[number]

/** What goes in the shortcut's Text action. The values are put under each line there. */
export const template = `PROOF SAAT\n${parts.map((p) => `${p}\n\n`).join('')}`

export interface WatchNews {
  steps: { day: string; value: number | null; raw: string }[]
  pulse: { day: string; value: number | null; raw: string }[]
  sleep: { stage: string; minutes: number | null; raw: string }[]
  /** Minutes really asleep, or null when a length could not be read. */
  asleep: number | null
}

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

const awake = /awake|in bed|uyanık|yatakta/i

/** Reads what the shortcut copied. Null when it is some other text. */
export function readWatch(text: string): WatchNews | null {
  const found = new Map<Part, string[]>()
  let part: Part | null = null
  for (const line of text.split(/\r?\n/).map((l) => l.trim())) {
    const name = parts.find((p) => p === line.toLocaleUpperCase('tr').replace(/:$/, ''))
    if (name) found.set((part = name), [])
    else if (line && part) found.get(part)!.push(line)
  }
  if (!found.size) return null
  const of = (p: Part) => found.get(p) ?? []
  const byDay = (values: Part, days: Part) => of(values).map((raw, i) => ({ day: of(days)[i] ?? '', value: readNumber(raw), raw }))
  const sleep = of('UYKU').map((stage, i) => {
    const raw = of('UYKU SÜRESİ')[i] ?? ''
    return { stage, minutes: readLength(raw), raw }
  })
  const slept = sleep.filter((s) => !awake.test(s.stage))
  return {
    steps: byDay('ADIM', 'ADIM GÜNÜ'), pulse: byDay('NABIZ', 'NABIZ GÜNÜ'), sleep,
    asleep: slept.length && slept.every((s) => s.minutes !== null) ? Math.round(slept.reduce((n, s) => n + s.minutes!, 0)) : null,
  }
}
