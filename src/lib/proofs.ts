import { traitOf } from '../content/traits'
import { addDays, type DayKey } from './dates'
import { ofKind, type AnyRecord } from './records'
import { proofOf } from './stamps'
import type { Entry } from './types'

export interface Proof { id: string; date: DayKey; text: string; /** Where it came from, or null for the evening page. */ from: string | null }

/** Everything the user has done and written down, from every part of the app, newest first. */
export function allProofs(entries: Entry[], records: AnyRecord[]): Proof[] {
  return [
    ...entries.filter(proofOf).map((e) => ({ id: e.date, date: e.date, text: proofOf(e), from: null })),
    ...ofKind(records, 'mission').filter((m) => m.done).map((m) => ({
      id: m.id, date: m.date, text: m.note.trim() ? `${m.text}\n${m.note.trim()}` : m.text, from: traitOf(m.trait)?.name ?? 'Karakter',
    })),
    ...ofKind(records, 'belief').flatMap((b) => b.evidence.map((e, i) => ({ id: `${b.id}-${i}`, date: e.date, text: e.text, from: b.fresh }))),
    ...ofKind(records, 'experiment').filter((e) => e.done && e.learned.trim()).map((e) => ({ id: e.id, date: e.date, text: e.learned.trim(), from: 'Deneyden öğrendiğim' })),
    ...ofKind(records, 'decision').filter((d) => d.done && d.learned.trim()).map((d) => ({ id: d.id, date: d.lookedOn ?? d.date, text: d.learned.trim(), from: 'Karardan öğrendiğim' })),
    ...ofKind(records, 'target').filter((t) => t.done).map((t) => ({ id: t.id, date: t.date, text: t.text, from: 'Haftanın hedefi' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * One thing already done, to read just before today's step. Things that took
 * courage or taught something come first, and each day shows another.
 */
export function proofForToday(entries: Entry[], records: AnyRecord[], day: DayKey): { text: string; date: DayKey; ago: string | null } | null {
  const all = allProofs(entries, records).filter((p) => p.date < day && !p.id.startsWith('target:'))
  if (all.length < 3) return null
  for (const [days, ago] of [[365, 'Bir yıl önce bugün'], [180, 'Altı ay önce'], [90, 'Üç ay önce'], [28, 'Dört hafta önce bugün']] as const) {
    const then = all.find((p) => p.date === addDays(day, -days))
    if (then) return { text: then.text, date: then.date, ago }
  }
  const brave = all.filter((p) => p.from && (p.text.includes('\n') || p.from.startsWith('Deney')))
  const pool = brave.length >= 5 ? brave : all
  const turn = Math.floor(Date.parse(day) / 86_400_000)
  const pick = pool[turn % pool.length]!
  return { text: pick.text, date: pick.date, ago: null }
}

/** A few proofs to look at again. Each turn shows the next ones, spread over time. */
export function somePastProofs(proofs: Proof[], turn: number, count = 3): Proof[] {
  if (proofs.length <= count) return proofs
  const step = Math.floor(proofs.length / count)
  return Array.from({ length: count }, (_, i) => proofs[(i * step + turn) % proofs.length]!)
}
