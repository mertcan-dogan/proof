import { expect, it } from 'vitest'
import { fitWords, wrap } from './paint'

const letters = (t: string) => t.length
it('breaks a sentence into even lines without losing a word', () => {
  expect(wrap('Ben her gün yazan biriyim.', 27, 20, letters)).toEqual(['Ben her gün', 'yazan biriyim.'])
  expect(wrap('  Başla ', 27, 20, letters)).toEqual(['Başla'])
  expect(wrap('', 27, 20, letters)).toEqual([])
  expect(wrap('Çokuzunbirkelimeburadasığmaz evet', 27, 10, letters)).toEqual(['Çokuzunbirkelimeburadasığmaz', 'evet'])
})

it('makes long sentences smaller before anything is cut', () => {
  const at = (size: number) => (t: string) => t.length * size * 0.5
  expect(fitWords('Ben her gün yazan biriyim.', 316, 156, at)).toMatchObject({ size: 27, cut: false })
  const long = 'her sabah erkenden kalkıp korksa da denemekten çekinmeyen '.repeat(3).trim()
  const fitted = fitWords(long, 316, 156, at)
  expect(fitted.cut).toBe(false)
  expect(fitted.lines.join(' ')).toBe(long)
  const word = fitWords('a'.repeat(100), 316, 156, at)
  expect(word.lines.every((l) => at(word.size)(l) <= 316)).toBe(true)
  expect(word.lines.join('')).toBe('a'.repeat(100))
  expect(fitWords('kelime '.repeat(200), 316, 156, at)).toMatchObject({ cut: true })
})
