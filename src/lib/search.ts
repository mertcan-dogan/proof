import type { PageName } from './nav'
import type { AnyRecord } from './records'
import { lastDayOf } from './goals'
import type { Entry, Goal, Review } from './types'

/**
 * Turkish-aware and forgiving: "ISPARTA", "ısparta" and "isparta" all match,
 * and so do "yürüyüş" and "yuruyus".
 */
function fold(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

const searched = [
  ['action', 'Adım'],
  ['whenWhere', 'Ne zaman ve nerede'],
  ['proof', 'Kanıt'],
  ['notes', 'Notlar'],
] as const

export interface Piece { text: string; hit: boolean }
export interface Match { label: string; pieces: Piece[] }
export interface Result { entry: Entry; matches: Match[] }

/** Splits text into matching and other pieces, keeping the original letters. */
export function markMatches(original: string, words: string[]): Piece[] {
  const letters = Array.from(original.normalize('NFC'))
  let folded = ''
  const origin: number[] = []
  letters.forEach((letter, i) => {
    const f = fold(letter)
    folded += f
    for (let k = 0; k < f.length; k++) origin.push(i)
  })
  const hits = new Set<number>()
  for (const word of words) {
    for (let at = folded.indexOf(word); at !== -1; at = folded.indexOf(word, at + word.length)) {
      for (let k = at; k < at + word.length; k++) hits.add(origin[k]!)
    }
  }
  const pieces: Piece[] = []
  letters.forEach((letter, i) => {
    const hit = hits.has(i)
    const last = pieces.at(-1)
    if (last && last.hit === hit) last.text += letter
    else pieces.push({ text: letter, hit })
  })
  return pieces
}

const LEAD = 40
const LENGTH = 160

/** Cuts a long note down to the part around the first match. */
function excerpt(pieces: Piece[]): Piece[] {
  const total = pieces.reduce((n, p) => n + p.text.length, 0)
  if (total <= LENGTH) return pieces
  const out = pieces.map((p) => ({ ...p }))
  const first = out[0]!
  if (!first.hit && first.text.length > LEAD) first.text = `…${first.text.slice(-LEAD)}`
  let room = LENGTH
  const kept: Piece[] = []
  for (const p of out) {
    if (p.text.length > room) {
      kept.push({ ...p, text: `${p.text.slice(0, room)}…` })
      break
    }
    kept.push(p)
    room -= p.text.length
  }
  return kept
}

export interface Note { id: string; date: string; label: string; text: string; page: PageName; target?: string }
export interface NoteResult extends Note { pieces: Piece[] }

/** Everything written outside the daily pages. A sealed letter stays out until it is opened. */
export function notesFrom(records: AnyRecord[], goals: Goal[] = [], reviews: Review[] = []): Note[] {
  const notes: Note[] = []
  const add = (r: AnyRecord, label: string, page: PageName, target: string | undefined, ...texts: string[]) =>
    notes.push({ id: r.id, date: r.date, label, text: texts.map((t) => t.trim()).filter(Boolean).join('\n'), page, target })
  for (const r of records) {
    switch (r.type) {
      case 'habit': add(r, 'Alışkanlık', 'habit', r.id, r.name, r.tiny, r.anchor); break
      case 'mission': if (r.done) add(r, 'Karakter görevi', 'trait', r.trait, r.text, r.note); break
      case 'thought': add(r, 'Tartılan düşünce', 'thought', r.id, r.situation, r.thought, r.supports, r.against, r.balanced, r.step); break
      case 'experiment': add(r, 'Düşünce deneyi', 'experiment', r.id, r.belief, r.prediction, r.test, r.result, r.learned); break
      case 'belief': add(r, 'Yeni hikâye', 'belief', r.id, r.old, r.fresh, ...r.evidence.map((e) => e.text)); break
      case 'letter': if (r.opened || !r.sealed) add(r, 'Mektup', 'letter', r.id, r.text); break
      case 'answer': add(r, 'Günün sorusu', 'questions', undefined, r.question, r.text); break
      case 'course': r.days.forEach((d, i) => { if (d.text.trim()) notes.push({ id: `${r.id}-${i}`, date: d.date, label: 'Yolculuk', text: d.text.trim(), page: 'course', target: r.course }) }); break
      case 'compass': add(r, 'Pusula', 'compass', undefined, r.step); break
      case 'focus': add(r, 'Karakter', 'trait', r.trait, r.why, r.learned); break
      case 'profile': add(r, 'Olmak istediğim kişi', 'profile', undefined, r.vision, ...r.values, ...r.rules, r.note); break
      case 'plan': add(r, 'Eğer, o zaman', 'plans', undefined, r.ifText, r.thenText); break
      case 'decision': add(r, 'Karar', 'decision', r.id, r.question, r.options, r.choice, r.why, r.cost, r.expect, r.result, r.learned); break
      case 'good': add(r, 'Üç iyi şey', 'good', undefined, ...r.items); break
      case 'dream': add(r, 'Sıradaki hedef', 'dreams', undefined, r.text, r.why); break
      case 'target': add(r, 'Haftanın hedefi', 'week', r.date, r.text); break
    }
  }
  for (const g of goals) {
    const f = g.finalReview
    if (f) notes.push({ id: `final-${g.id}`, date: lastDayOf(g), label: 'Son değerlendirme', text: [f.changed, f.proudest, f.carry].map((t) => t.trim()).filter(Boolean).join('\n'), ...(g.status === 'active' ? { page: 'final' as const } : { page: 'story' as const, target: g.id }) })
  }
  for (const r of reviews) notes.push({ id: `week-${r.week}`, date: r.week, label: 'Haftaya bakış', text: [r.moved, r.blocked, r.change].map((t) => t.trim()).filter(Boolean).join('\n'), page: 'week', target: r.week })
  return notes
}

export function searchNotes(notes: Note[], query: string): NoteResult[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return notes
    .filter((n) => words.every((w) => fold(n.text).includes(w)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((n) => ({ ...n, pieces: excerpt(markMatches(n.text, words)) }))
}

/** Entries containing every word, newest first. */
export function searchEntries(entries: Entry[], query: string): Result[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return entries
    .filter((e) => {
      const all = fold(searched.map(([key]) => e[key]).join('\n'))
      return words.every((w) => all.includes(w))
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((entry) => ({
      entry,
      matches: searched
        .map(([key, label]) => ({ label, pieces: markMatches(entry[key], words) }))
        .filter((m) => m.pieces.some((p) => p.hit))
        .map((m) => ({ ...m, pieces: excerpt(m.pieces) })),
    }))
}
