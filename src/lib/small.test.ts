import { expect, it } from 'vitest'
import { isSmall, smaller, whole } from './small'

it('makes a step smaller and whole again', () => {
  expect(smaller('Listeyi çıkar.')).toBe('Listeyi çıkar (iki dakikası yeter)')
  expect(whole(smaller('Bir paragraf yaz'))).toBe('Bir paragraf yaz')
  expect(smaller(smaller('Yaz'))).toBe(smaller('Yaz'))
  expect(whole('Yaz, yalnızca iki dakika')).toBe('Yaz')
  for (const step of ['İki dakika yürü', '2 dk nefes', smaller('Yaz')]) expect(isSmall(step)).toBe(true)
  for (const step of ['On iki dakika koş', '2 dakika koş, 3 dakika yürü, iki kez', '2 dakika, 5 kez', 'Bir saat yürü', '12 dakika koş', 'Bir paragraf yaz']) expect(isSmall(step)).toBe(false)
})
