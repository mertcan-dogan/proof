import { expect, it } from 'vitest'
import { traits } from '../content/traits'
import { currentFocus, dealMissions, type Focus, type Mission } from './growth'

const mission = (text: string) => ({ trait: 'cesaret', text }) as Mission

it('deals one mission of each level and does not repeat finished ones until all are used', () => {
  const [easy] = traits[0]!.missions
  expect(dealMissions('cesaret', [], 0).map((m) => m.level)).toEqual([1, 2, 3])
  expect(dealMissions('cesaret', [], 0)[0]!.text).toBe(easy[0])
  expect(dealMissions('cesaret', [], 1)[0]!.text).toBe(easy[1])
  expect(dealMissions('cesaret', easy.slice(0, -1).map(mission), 7)[0]!.text).toBe(easy.at(-1))
  expect(easy).toContain(dealMissions('cesaret', easy.map(mission), 2)[0]!.text)
  expect(dealMissions('yok', [], 0)).toEqual([])
})

it('works on the open chapter touched last', () => {
  const f = (id: string, updatedAt: string, endedAt: string | null = null) => ({ id, updatedAt, endedAt }) as Focus
  expect(currentFocus([])).toBeNull()
  expect(currentFocus([f('a', '2027-01-01'), f('b', '2027-01-03'), f('c', '2027-01-05', '2027-01-05')])?.id).toBe('b')
})
