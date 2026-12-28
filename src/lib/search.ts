import type { Entry } from './types'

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
