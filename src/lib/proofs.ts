import { traitOf } from '../content/traits'
import { addDays, journalDay, type DayKey } from './dates'
import { ofKind, type AnyRecord } from './records'
import { proofOf } from './stamps'
import type { Entry } from './types'

export interface Proof { id: string; date: DayKey; text: string; /** Where it came from, or null for the evening page. */ from: string | null; /** Something understood, not something done. */ lesson?: true; /** The part in the user's own words, when the rest is the app's. */ own?: string; /** The character trait it belongs to. */ trait?: string }

/** A target carries the Monday of its week; it was reached on the day it was last touched, or when its week ended. */
const tickedOn = (t: { date: DayKey; updatedAt: string }) => {
  const day = journalDay(new Date(t.updatedAt)), end = addDays(t.date, 6)
  return day < t.date ? t.date : day > end ? end : day
}

/** Everything the user has done and written down, from every part of the app, newest first. */
export function allProofs(entries: Entry[], records: AnyRecord[]): Proof[] {
  // A lesson also kept as proof of a new story is still one thing.
  const lessons = new Set(ofKind(records, 'experiment').filter((e) => e.done).map((e) => e.learned.trim()))
  return [
    ...entries.filter(proofOf).map((e) => ({ id: e.date, date: e.date, text: proofOf(e), from: null })),
    ...ofKind(records, 'mission').filter((m) => m.done).map((m) => ({
      id: m.id, date: m.date, text: m.note.trim() ? `${m.text}\n${m.note.trim()}` : m.text, from: traitOf(m.trait)?.name ?? 'Karakter', own: m.note.trim(), ...(traitOf(m.trait) && { trait: m.trait }),
    })),
    ...ofKind(records, 'belief').flatMap((b) => b.evidence.map((e, i) => ({ id: `${b.id}-${i}`, date: e.date, text: e.text, from: b.fresh })).filter((p) => !lessons.has(p.text))),
    ...ofKind(records, 'experiment').filter((e) => e.done && e.learned.trim()).map((e) => ({ id: e.id, date: e.date, text: e.learned.trim(), from: 'Deneyden öğrendiğim', lesson: true as const })),
    ...ofKind(records, 'decision').filter((d) => d.done && d.learned.trim()).map((d) => ({ id: d.id, date: d.lookedOn ?? d.date, text: d.learned.trim(), from: 'Karardan öğrendiğim', lesson: true as const })),
    // The first stop of this walk asks for three proofs in writing.
    ...ofKind(records, 'course').filter((c) => c.course === 'ozguven' && c.days[0]?.text.trim()).map((c) => ({ id: `${c.id}-0`, date: c.days[0]!.date, text: c.days[0]!.text.trim(), from: 'Elindeki kanıtlar' })),
    ...ofKind(records, 'target').filter((t) => t.done).map((t) => ({ id: t.id, date: tickedOn(t), text: t.text, from: 'Haftanın hedefi' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * One thing already done, to read just before today's step. Things that took
 * courage or taught something come first, and each day shows another.
 */
export function proofForToday(entries: Entry[], records: AnyRecord[], day: DayKey): { text: string; own?: string; date: DayKey; ago: string | null; lesson: boolean } | null {
  const all = allProofs(entries, records).filter((p) => p.date < day && !p.id.startsWith('target:'))
  if (all.length < 3) return null
  for (const [days, ago] of [[365, 'Bir yıl önce bugün'], [180, 'Altı ay önce'], [90, 'Üç ay önce'], [28, 'Dört hafta önce bugün']] as const) {
    const then = all.find((p) => p.date === addDays(day, -days))
    if (then) return { text: then.text, own: then.own, date: then.date, ago, lesson: !!then.lesson }
  }
  const brave = all.filter((p) => p.from && (p.text.includes('\n') || p.lesson))
  const pool = brave.length >= 5 ? brave : all
  const turn = Math.floor(Date.parse(day) / 86_400_000)
  const pick = pool[turn % pool.length]!
  return { text: pick.text, own: pick.own, date: pick.date, ago: null, lesson: !!pick.lesson }
}

/** A few proofs to look at again. Each turn shows the next ones, spread over time. */
export function somePastProofs(proofs: Proof[], turn: number, count = 3): Proof[] {
  if (proofs.length <= count) return proofs
  const step = Math.floor(proofs.length / count)
  return Array.from({ length: count }, (_, i) => proofs[(i * step + turn) % proofs.length]!)
}
