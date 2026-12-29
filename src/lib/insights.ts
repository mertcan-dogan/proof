import { trapOf } from '../content/traps'
import { weekday, addDays, type DayKey } from './dates'
import { type Check, type Habit } from './habits'
import { ofKind, type AnyRecord } from './records'
import type { Entry } from './types'

export interface Insight { id: string; title: string; text: string }

const one = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const DAYS = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar']

/** Days needed on each side before two groups are compared. */
const ENOUGH = 5

/** Mood by day, oldest first, with null where none was noted. */
export function moodDays(entries: Entry[], today: DayKey, length: number): (number | null)[] {
  const moods = new Map(entries.map((e) => [e.date, e.mood]))
  return Array.from({ length }, (_, i) => moods.get(addDays(today, i - length + 1)) ?? null)
}

/**
 * Patterns in the user's own notes. Each one needs enough days to mean
 * something, and is worded as "seen together", never as cause.
 */
export function insightsFor(entries: Entry[], records: AnyRecord[]): Insight[] {
  const found: Insight[] = []
  const withMood = entries.filter((e) => e.mood !== null)

  const compare = (id: string, on: Entry[], off: Entry[], say: (more: boolean) => string) => {
    if (on.length < ENOUGH || off.length < ENOUGH) return
    const a = mean(on.map((e) => e.mood!)), b = mean(off.map((e) => e.mood!))
    if (Math.abs(a - b) < 0.4) return
    found.push({ id, title: say(a > b), text: `O günler ortalaman ${one.format(a)}, diğer günler ${one.format(b)}. (${on.length} ve ${off.length} gün)` })
  }

  compare('step', withMood.filter((e) => e.did === 'yes' || e.did === 'partly'), withMood.filter((e) => e.did === 'no'),
    (more) => `Adım attığın günler ruh hâlin genellikle ${more ? 'daha iyi' : 'daha düşük'}`)

  const checks = ofKind(records, 'check') as Check[]
  for (const h of ofKind(records, 'habit') as Habit[]) {
    if (h.archived) continue
    const done = new Set(checks.filter((c) => c.habitId === h.id).map((c) => c.date))
    const days = withMood.filter((e) => e.date >= h.date)
    compare(`habit-${h.id}`, days.filter((e) => done.has(e.date)), days.filter((e) => !done.has(e.date)),
      (more) => `${h.kind === 'quit' ? `“${h.name}” alışkanlığından uzak durduğun günler` : `“${h.name}” alışkanlığını yaptığın günler`} ruh hâlin genellikle ${more ? 'daha iyi' : 'daha düşük'}`)
  }

  const answered = entries.filter((e) => e.did !== null)
  if (answered.length >= 21) {
    const rates = DAYS.map((name, i) => {
      const days = answered.filter((e) => weekday(e.date) === i)
      return { name, n: days.length, rate: days.length ? days.filter((e) => e.did !== 'no').length / days.length : 0 }
    }).filter((r) => r.n >= 4).sort((a, b) => b.rate - a.rate)
    const last = rates.at(-1), next = rates.at(-2)
    // Only when one day clearly stands apart from all the others.
    if (last && next && next.rate - last.rate >= 0.25) {
      found.push({ id: 'weekday', title: `Adım atmak en çok ${last.name} günleri zor geliyor`, text: `O gün için daha küçük bir adım seçebilirsin.` })
    }
  }

  const obstacle = entries.filter((e) => e.obstacleShowed && e.did !== null && e.usedPlan !== null)
  const used = obstacle.filter((e) => e.usedPlan), not = obstacle.filter((e) => !e.usedPlan)
  if (used.length >= 3 && not.length >= 3) {
    const rate = (xs: Entry[]) => Math.round((xs.filter((e) => e.did !== 'no').length / xs.length) * 100)
    if (rate(used) - rate(not) >= 15) {
      found.push({ id: 'plan', title: 'Planını uyguladığın günler adım atman daha sık', text: `Engel çıktığında planla %${rate(used)}, plansız %${rate(not)}.` })
    }
  }

  const thoughts = ofKind(records, 'thought').filter((t) => t.done)
  const counts = new Map<string, number>()
  for (const t of thoughts) for (const id of t.traps) counts.set(id, (counts.get(id) ?? 0) + 1)
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]
  const trap = top && trapOf(top[0])
  if (trap && top[1] >= 3) found.push({ id: 'trap', title: `Sık düştüğün tuzak: ${trap.name}`, text: trap.ask })

  const eased = thoughts.filter((t) => t.before !== null && t.after !== null)
  if (eased.length >= 3) {
    const drop = Math.round(mean(eased.map((t) => t.before! - t.after!)))
    if (drop >= 10) found.push({ id: 'eased', title: 'Tartınca düşüncelerin hafifliyor', text: `Zorlayan düşünceye inancın ortalama ${drop} puan azaldı. (${eased.length} kayıt)` })
  }

  const tests = ofKind(records, 'experiment').filter((e) => e.done && e.verdict)
  if (tests.length >= 3) {
    const better = tests.filter((e) => e.verdict === 'better').length
    if (better / tests.length > 0.5) found.push({ id: 'tests', title: 'Tahminlerin çoğu zaman gerçekte olandan daha karamsar', text: `${tests.length} deneyin ${better} tanesi korktuğundan daha iyi geçti.` })
  }

  const helped = new Map<string, number>()
  for (const m of ofKind(records, 'moment')) if (m.helped) helped.set(m.tool, (helped.get(m.tool) ?? 0) + 1)
  const tool = [...helped].sort((a, b) => b[1] - a[1])[0]
  const names: Record<string, string> = {
    nefes: 'Uzun nefes', istek: 'Dalgayı izlemek', kaygi: 'Üç basamakla sakinleşmek', birakmak: 'Vazgeçmeden önce bakmak', suphe: 'Kanıtlarına bakmak', kizgin: 'Üç yumuşak cümle', aksadi: 'Küçük dönüş',
  }
  if (tool && tool[1] >= 3 && names[tool[0]]) found.push({ id: 'tool', title: `Zor anlarda en çok işine yarayan: ${names[tool[0]]}`, text: `${tool[1]} kez iyi geldiğini söyledin.` })

  return found
}
