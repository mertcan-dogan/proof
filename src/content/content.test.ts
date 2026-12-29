import { expect, it } from 'vitest'
import { courses } from './courses'
import { questionFor, questions } from './questions'
import { traits } from './traits'
import { traps } from './traps'

const unique = (xs: string[]) => expect(new Set(xs).size).toBe(xs.length)

it('has complete content with nothing repeated', () => {
  unique(traits.map((t) => t.id))
  unique(traits.flatMap((t) => t.missions.flat()))
  unique(traps.map((t) => t.id))
  unique(questions)
  unique(courses.map((c) => c.id))
  for (const c of courses) expect(c.lessons).toHaveLength(7)
  // Enough of each level to finish a chapter without repeating one.
  for (const t of traits) expect(t.missions.map((m) => m.length)).toEqual([5, 5, 4])
})

it('asks every question once before repeating', () => {
  const days = questions.map((_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))
  unique(days.map(questionFor))
})
