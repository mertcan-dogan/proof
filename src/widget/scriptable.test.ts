import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyEntry, type Goal } from '../lib/types'
import { widgetLink, widgetNews } from '../lib/widget'
import code from './scriptable.js?raw'

/** Stands in for the Scriptable app: remembers what is written, and collects the words on the widget. */
const phone = new Map<string, string>()
class Any { constructor(...a: unknown[]) { Object.assign(this, { a }) } }
const anything = (texts: string[]): never => new Proxy({}, {
  // Not something to wait for.
  get: (_, key) => key === 'then' ? undefined : key === 'addText' ? (t: string) => (texts.push(t), anything(texts)) : () => anything(texts),
  set: () => true,
}) as never
async function run(at: string, { link, family = 'medium', decoded = true }: { link?: string; family?: string; decoded?: boolean } = {}) {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(at) })
  const texts: string[] = []
  const raw = link?.split('?d=')[1]
  const make = function () { return anything(texts) }
  const parts = {
    FileManager: { local: () => ({
      documentsDirectory: () => '/d', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => phone.has(p),
      readString: (p: string) => phone.get(p), writeString: (p: string, t: string) => phone.set(p, t),
    }) },
    args: { queryParameters: raw ? { d: decoded ? decodeURIComponent(raw) : raw } : {} },
    config: { runsInWidget: !link, widgetFamily: family }, Script: { setWidget: () => {}, complete: () => {} },
    Color: Object.assign(function () {}, { dynamic: () => ({}) }), ListWidget: make, DrawContext: make, Path: make, Point: Any, Size: Any, Rect: Any, LinearGradient: Any, Device: { screenSize: () => ({ width: 390 }) },
    Font: Object.assign(function () {}, Object.fromEntries(['systemFont', 'boldSystemFont', 'mediumSystemFont', 'semiboldSystemFont'].map((n) => [n, () => ({})]))),
  }
  await new Function(...Object.keys(parts), `return (async () => {${code}})()`)(...Object.values(parts))
  return texts
}
const goal = { identity: 'yazan', startDate: '2027-01-04' } as Goal
const news = (day: string, entry: Partial<typeof emptyEntry>, count = 0) => widgetLink(widgetNews(goal, day, { ...emptyEntry, ...entry }, count))
afterEach(() => { phone.clear(); vi.useRealTimers() })

describe('the home screen widget', () => {
  it('asks for the first news, then keeps it for later', async () => {
    expect(await run('2027-01-05T09:00:00Z')).toContain('Proof’ta “Widget’ı güncelle”ye dokun')
    await run('2027-01-05T09:00:00Z', { link: news('2027-01-05', { action: 'Bir paragraf yaz' }) })
    expect(await run('2027-01-05T10:00:00Z')).toEqual(['2. gün', 'Bugünkü adımın', 'Bir paragraf yaz'])
    expect(await run('2027-01-05T18:00:00Z', { family: 'small' })).toEqual(['İlk mührün', '2. gün', 'Mühür vakti', 'Bir paragraf yaz'])
  })
  it('never shows an old step as today’s, with the day ending at three', async () => {
    await run('2027-01-05T20:00:00Z', { link: news('2027-01-05', { action: 'Yaz', did: 'yes' }, 2) })
    expect(await run('2027-01-06T02:30:00Z')).toEqual(['2. gün', 'Bugün 2. mührünü bastın', 'Yaz'])
    expect(await run('2027-01-06T03:10:00Z')).toEqual(['3. gün', 'Ben her gün yazan biriyim.', 'Bugünkü küçük adımın ne?'])
    expect(await run('2027-02-20T09:00:00Z')).toContain('28 günün tamamlandı')
  })
  it('celebrates the first seal, a full row and a full page', async () => {
    for (const [count, words] of [[1, 'Bugün ilk mührünü bastın'], [7, 'Bir sıra daha doldu: 7 mühür'], [28, 'Sayfan doldu: 28 mühür'], [29, 'Bugün 29. mührünü bastın']] as const) {
      await run('2027-01-05T20:00:00Z', { link: news('2027-01-05', { action: 'Yaz', did: 'yes' }, count) })
      for (const family of ['medium', 'large']) expect(await run('2027-01-05T21:00:00Z', { family })).toContain(words)
    }
  })
  it('reads any writing, whether or not the phone has decoded the address', async () => {
    const action = 'Şiir: %50 bitir & "ğüşöç" #1 + 😀 %C5?\nson'
    for (const decoded of [true, false]) {
      await run('2027-01-05T09:00:00Z', { link: news('2027-01-05', { action }), decoded })
      expect(await run('2027-01-05T09:00:00Z')).toContain(action)
      phone.clear()
    }
  })
  it('keeps a hard day plain, and works in every size', async () => {
    await run('2027-01-05T20:00:00Z', { link: news('2027-01-05', { action: 'Yaz', did: 'no' }, 1) })
    for (const family of ['small', 'medium', 'large', 'extraLarge', 'accessoryRectangular']) expect(await run('2027-01-05T21:00:00Z', { family })).toContain('Yarın yeni bir sayfa')
    for (const family of ['accessoryCircular', 'accessoryInline']) expect((await run('2027-01-05T21:00:00Z', { family })).length).toBeGreaterThan(0)
  })
})
