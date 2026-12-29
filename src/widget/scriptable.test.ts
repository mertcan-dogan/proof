import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyEntry, type Goal } from '../lib/types'
import type { RecordOf } from '../lib/records'
import { settingsOf } from '../lib/watch'
import { saysAlready, shareWatch, watchFor, widgetLink, widgetNews, type Times } from '../lib/widget'
import code from './scriptable.js?raw'

/** Stands in for the Scriptable app: remembers what is written, and collects the words on the widget. */
const phone = new Map<string, string>()
/** Reminders waiting on the phone, some of them from other scripts. */
let waiting: { identifier: string; title: string; body: string; at: Date }[] = []
let refused = false
class Notice {
  identifier = ''; title = ''; body = ''; at = new Date(0)
  setTriggerDate(at: Date) { this.at = at }
  async schedule() {
    if (refused) throw new Error('not allowed')
    waiting = [...waiting.filter((n) => n.identifier !== this.identifier), this]
  }
  static async allPending() { return waiting }
  static async removePending(ids: string[]) { waiting = waiting.filter((n) => !ids.includes(n.identifier)) }
}
class Any { constructor(...a: unknown[]) { Object.assign(this, { a }) } }
const anything = (texts: string[]): never => new Proxy({}, {
  // Not something to wait for.
  get: (_, key) => key === 'then' ? undefined : key === 'addText' ? (t: string) => (texts.push(t), anything(texts)) : () => anything(texts),
  set: () => true,
}) as never
async function run(at: string, { link, family = 'medium', decoded = true, parameter = '' }: { link?: string; family?: string; decoded?: boolean; parameter?: string } = {}) {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(at) })
  const texts: string[] = []
  const raw = link?.split('?d=')[1]
  const make = function () { return anything(texts) }
  const parts = {
    FileManager: { local: () => ({
      documentsDirectory: () => '/d', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => phone.has(p),
      readString: (p: string) => phone.get(p), writeString: (p: string, t: string) => phone.set(p, t),
    }) },
    args: { widgetParameter: parameter, queryParameters: raw ? { d: decoded ? decodeURIComponent(raw) : raw } : {} },
    config: { runsInWidget: !link, widgetFamily: family }, Script: { setWidget: () => {}, complete: () => {} },
    Color: Object.assign(function () {}, { dynamic: () => ({}) }), Notification: Notice, ListWidget: make, DrawContext: make, Path: make, Point: Any, Size: Any, Rect: Any, LinearGradient: Any, Device: { screenSize: () => ({ width: 390 }) },
    Font: Object.assign(function () {}, Object.fromEntries(['systemFont', 'boldSystemFont', 'mediumSystemFont', 'semiboldSystemFont'].map((n) => [n, () => ({})]))),
  }
  await new Function(...Object.keys(parts), `return (async () => {${code}})()`)(...Object.values(parts))
  return texts
}
const goal = { identity: 'yazan', startDate: '2027-01-04' } as Goal
const news = (day: string, entry: Partial<typeof emptyEntry>, count = 0, next = '', times: Times | null = null) =>
  widgetLink(widgetNews(goal, day, { ...emptyEntry, ...entry }, count, { ...emptyEntry, action: next }, times))
afterEach(() => { phone.clear(); waiting = []; refused = false; vi.useRealTimers() })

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
  it('shows the step chosen the evening before, then forgets it a day later', async () => {
    await run('2027-01-05T21:00:00Z', { link: news('2027-01-05', { action: 'Yaz', did: 'yes' }, 1, 'Bir sayfa oku') })
    expect(await run('2027-01-06T02:00:00Z')).toContain('Bugün ilk mührünü bastın')
    expect(await run('2027-01-06T08:00:00Z')).toEqual(['3. gün', 'Bugünkü adımın', 'Bir sayfa oku'])
    expect(await run('2027-01-07T08:00:00Z')).toContain('Bugünkü küçük adımın ne?')
  })
  it('reminds with each day’s own step, and only while the 28 days run', async () => {
    const times = { morning: '08:00', evening: '21:00' }
    waiting = [{ identifier: 'başka', title: '', body: '', at: new Date() }, { identifier: 'proof-evening-1', title: '', body: '', at: new Date() }]
    await run('2027-01-05T18:00:00Z', { link: news('2027-01-05', { action: 'Yaz' }, 0, 'Bir sayfa oku', times) })
    const said = () => waiting.filter((n) => n.identifier.startsWith('proof-')).map((n) => `${n.title}: ${n.body}`)
    expect(waiting.some((n) => n.identifier === 'başka')).toBe(true)
    expect(said().slice(0, 4)).toEqual(['Mühür vakti: Yaz', 'Bugünkü adımın: Bir sayfa oku', 'Mühür vakti: Bir sayfa oku', 'Günaydın: Bugünkü küçük adımın ne?'])
    expect(said()).toHaveLength(13)
    // Sealed: this evening stays quiet.
    await run('2027-01-05T19:00:00Z', { link: news('2027-01-05', { action: 'Yaz', did: 'yes' }, 1, 'Bir sayfa oku', times) })
    expect(said()[0]).toBe('Bugünkü adımın: Bir sayfa oku')
    // The last day is 31 January.
    await run('2027-01-31T07:00:00Z')
    expect(said()).toEqual(['Günaydın: Bugünkü küçük adımın ne?', 'Mühür vakti: Bugün nasıl geçti?'])
    await run('2027-01-31T07:00:00Z', { link: news('2027-01-31', {}) })
    expect(waiting.map((n) => n.identifier)).toEqual(['başka'])
  })
  it('still draws the widget when notifications are refused', async () => {
    refused = true
    expect(await run('2027-01-05T09:00:00Z', { link: news('2027-01-05', { action: 'Yaz' }, 0, '', { morning: '', evening: '21:00' }) })).toContain('Yaz')
    expect(await run('2027-01-05T09:00:00Z')).toContain('Yaz')
  })
  it('knows when the widget has already turned the page by itself', () => {
    const say = (day: string, action: string, next = '', did: 'yes' | null = null, count = 1) =>
      widgetNews(goal, day, { ...emptyEntry, action, did }, count, { ...emptyEntry, action: next }, null)
    const evening = say('2027-01-05', 'Yaz', 'Oku', 'yes')
    expect(saysAlready(evening, say('2027-01-06', 'Oku'))).toBe(true)
    expect(saysAlready(evening, say('2027-01-06', 'Başka'))).toBe(false)
    expect(saysAlready(evening, say('2027-01-06', 'Oku', '', 'yes', 2))).toBe(false)
    expect(saysAlready(evening, say('2027-01-07', 'Oku'))).toBe(false)
  })
  it('begins a new goal by itself, with its own days, seals and reminders', async () => {
    const next = { id: 'b', identity: 'yürüyen', startDate: '2027-02-01' } as Goal
    const link = (action: string) => widgetNews({ ...goal, id: 'a' }, '2027-01-31', { ...emptyEntry, did: 'yes' }, 20, { ...emptyEntry, action }, { morning: '08:00', evening: '' }, next)
    await run('2027-01-31T21:00:00Z', { link: widgetLink(link('Kapıya çık')) })
    expect(waiting.map((n) => n.body)[0]).toBe('Kapıya çık')
    expect(waiting).toHaveLength(6)
    const morning = await run('2027-02-01T09:00:00Z')
    expect(morning).toEqual(['1. gün', 'Bugünkü adımın', 'Kapıya çık'])
    const today = widgetNews(next, '2027-02-01', { ...emptyEntry, action: 'Kapıya çık' }, 0, null, { morning: '08:00', evening: '' })
    expect(saysAlready(link('Kapıya çık'), today)).toBe(true)
    await run('2027-01-31T21:00:00Z', { link: widgetLink(link('')) })
    expect(await run('2027-02-01T09:00:00Z')).toContain('Ben her gün yürüyen biriyim.')
  })

  const seen = (date: string, values: Record<string, number>) => ({ id: `watch:${date}`, type: 'watch', date, createdAt: `${date}T18:50:00Z`, updatedAt: `${date}T18:50:00Z`, values }) as RecordOf<'watch'>
  const days = [seen('2027-01-04', { steps: 4000, sleep: 420 }), seen('2027-01-05', { steps: 6000, sleep: 455, pulse: 52 })]
  const settings = settingsOf()
  settings.metrics = settings.metrics.map((m) => (m.id === 'steps' ? { ...m, target: 8000 } : m))
  const told = (day: string, entry: Partial<typeof emptyEntry>, next = '') =>
    widgetNews(goal, day, { ...emptyEntry, ...entry }, 1, { ...emptyEntry, action: next }, null, goal, watchFor(settings, days, day))

  it('is told the chosen numbers, unless they are kept off it or have grown old', () => {
    expect(watchFor(settings, days, '2027-01-05')).toEqual({ day: '2027-01-05', at: '18.50', items: [
      { n: 'Adım', t: '6.000', p: 0.75, w: [null, null, null, null, null, 0, 1] }, { n: 'Uyku', t: '7 sa 35 dk', w: [null, null, null, null, null, 0, 1] },
      { n: 'Dinlenme nabzı', t: '52', w: [null, null, null, null, null, null, 0.5] },
    ] })
    expect(watchFor(settings, days, '2027-01-06')?.day).toBe('2027-01-05')
    expect(watchFor(settings, days, '2027-01-07')).toBeNull()
    expect(watchFor({ ...settings, metrics: settings.metrics.map((m) => ({ ...m, today: m.id === 'sleep' })) }, days, '2027-01-05')?.items.map((m) => m.n)).toEqual(['Uyku'])
    shareWatch(false)
    expect(watchFor(settings, days, '2027-01-05')).toBeNull()
    shareWatch(true)
  })
  it('shows the numbers beside the step, says when they are from, and lets them go', async () => {
    await run('2027-01-05T19:00:00Z', { link: widgetLink(told('2027-01-05', { action: 'Yaz' })) })
    for (const family of ['medium', 'large']) expect(await run('2027-01-05T19:00:00Z', { family })).toEqual(expect.arrayContaining(['Yaz', '6.000', '7 sa 35 dk', '52', 'bugün 18.50']))
    expect(await run('2027-01-05T19:00:00Z', { family: 'small' })).toEqual(['1 mühür', '2. gün', 'Mühür vakti', 'Yaz', 'Adım', '6.000', 'Uyku', '7 sa 35 dk'])
    expect(await run('2027-01-06T09:00:00Z')).toContain('dün')
    expect(await run('2027-01-07T09:00:00Z')).not.toContain('6.000')
  })
  it('gives the watch a widget of its own when asked, in every size', async () => {
    expect(await run('2027-01-05T19:00:00Z', { parameter: 'saat', family: 'small' })).toEqual([expect.stringContaining('Proof’ta saatinin sayılarını getir')])
    await run('2027-01-05T19:00:00Z', { link: widgetLink(told('2027-01-05', { action: 'Yaz' })) })
    for (const family of ['small', 'medium', 'accessoryRectangular', 'accessoryCircular']) {
      const said = await run('2027-01-05T19:00:00Z', { parameter: ' Saat', family })
      expect(said).toContain('6.000')
      expect(said).not.toContain('Yaz')
    }
    expect(await run('2027-01-05T19:00:00Z', { parameter: 'saat', family: 'accessoryInline' })).toEqual(['Adım 6.000'])
    expect(await run('2027-01-08T19:00:00Z', { parameter: 'saat' })).toContain('3 gün önce')
  })
  it('asks for an update when a number changes, not when a day has simply passed', () => {
    const evening = told('2027-01-05', { action: 'Yaz', did: 'yes' }, 'Oku')
    const morning = widgetNews(goal, '2027-01-06', { ...emptyEntry, action: 'Oku' }, 1, null, null, goal, watchFor(settings, days, '2027-01-06'))
    expect(saysAlready(evening, morning)).toBe(true)
    const more = watchFor(settings, [...days, seen('2027-01-06', { steps: 900 })], '2027-01-06')
    expect(saysAlready(evening, widgetNews(goal, '2027-01-06', { ...emptyEntry, action: 'Oku' }, 1, null, null, goal, more))).toBe(false)
  })
})
