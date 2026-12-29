import { CHAPTER, traitOf } from '../content/traits'
import type { RecordOf } from './records'

export type Focus = RecordOf<'focus'>
export type Mission = RecordOf<'mission'>

/** The trait being worked on now: the open chapter touched last. */
export const currentFocus = (all: Focus[]): Focus | null =>
  all.filter((f) => !f.endedAt).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null

export const doneMissions = (missions: Mission[], focusId: string) =>
  missions.filter((m) => m.focusId === focusId && m.done)

export const openMission = (missions: Mission[], focusId: string) =>
  missions.find((m) => m.focusId === focusId && !m.done) ?? null

export const chapterFull = (missions: Mission[], focusId: string) => doneMissions(missions, focusId).length >= CHAPTER

/** One easy, one medium and one bold mission, new ones first. "Turn" deals the next three. */
export function dealMissions(traitId: string, missions: Mission[], turn: number): { level: 1 | 2 | 3; text: string }[] {
  const trait = traitOf(traitId)
  if (!trait) return []
  const used = new Set(missions.filter((m) => m.trait === traitId).map((m) => m.text))
  return trait.missions.map((texts, i) => {
    const fresh = texts.filter((t) => !used.has(t))
    const pool = fresh.length ? fresh : texts
    return { level: (i + 1) as 1 | 2 | 3, text: pool[turn % pool.length]! }
  })
}
