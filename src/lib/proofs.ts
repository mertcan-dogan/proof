import { traitOf } from '../content/traits'
import type { DayKey } from './dates'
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

/** A few proofs to look at again. Each turn shows the next ones, spread over time. */
export function somePastProofs(proofs: Proof[], turn: number, count = 3): Proof[] {
  if (proofs.length <= count) return proofs
  const step = Math.floor(proofs.length / count)
  return Array.from({ length: count }, (_, i) => proofs[(i * step + turn) % proofs.length]!)
}
