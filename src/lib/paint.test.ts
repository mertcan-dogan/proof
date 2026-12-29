import { expect, it } from 'vitest'
import { wrap } from './paint'

const letters = (t: string) => t.length
it('breaks a sentence into even lines without losing a word', () => {
  expect(wrap('Ben her gün yazan biriyim.', 27, 20, letters)).toEqual(['Ben her gün', 'yazan biriyim.'])
  expect(wrap('  Başla ', 27, 20, letters)).toEqual(['Başla'])
  expect(wrap('', 27, 20, letters)).toEqual([])
  expect(wrap('Çokuzunbirkelimeburadasığmaz evet', 27, 10, letters)).toEqual(['Çokuzunbirkelimeburadasığmaz', 'evet'])
})
