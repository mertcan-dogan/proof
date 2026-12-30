import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyEntry, type Goal } from '../lib/types'
import type { RecordOf } from '../lib/records'
import { readWatch, settingsOf } from '../lib/watch'
import { habitsFor, healthFor, pastFor, saysAlready, shareHabits, shareWatch, watchFor, widgetLink, widgetNews, type Times } from '../lib/widget'
import { sealWords } from '../content/seals'
import code from './scriptable.js?raw'

/** Stands in for the Scriptable app: remembers what is written, and collects the words on the widget. */
const phone = new Map<string, string>()
/** Reminders waiting on the phone, some of them from other scripts. */
let waiting: { identifier: string; title: string; body: string; at: Date }[] = []
let refused = false
let answer = ''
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
async function run(at: string, { link, family = 'medium', decoded = true, parameter = '', shortcut, texts: many = [], siri = false }: { shortcut?: string | string[]; texts?: string[]; siri?: boolean; link?: string; family?: string; decoded?: boolean; parameter?: string } = {}) {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(at) })
  const texts: string[] = []
  const raw = link?.split('?d=')[1]
  const make = function () { return anything(texts) }
  const parts = {
    FileManager: { local: () => ({
      documentsDirectory: () => '/d', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => phone.has(p),
      readString: (p: string) => phone.get(p), writeString: (p: string, t: string) => phone.set(p, t), remove: (p: string) => phone.delete(p),
    }) },
    args: { widgetParameter: parameter, shortcutParameter: shortcut ?? null, plainTexts: many, queryParameters: raw ? { d: decoded ? decodeURIComponent(raw) : raw } : {} },
    config: { runsInWidget: !link && shortcut === undefined && !many.length && !siri, runsWithSiri: siri, widgetFamily: family }, Script: { setWidget: () => {}, complete: () => {}, setShortcutOutput: (t: string) => { answer = t } },
    Color: Object.assign(function () {}, { dynamic: () => ({}) }), Notification: Notice, ListWidget: make, DrawContext: make, Path: make, Point: Any, Size: Any, Rect: Any, LinearGradient: Any, Device: { screenSize: () => ({ width: 390 }) },
    Font: Object.assign(function () {}, Object.fromEntries(['systemFont', 'boldSystemFont', 'mediumSystemFont', 'semiboldSystemFont', 'boldRoundedSystemFont'].map((n) => [n, () => ({})]))),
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
  const habit = (id: string, name: string, more = {}) => ({ id, type: 'habit', date: '2027-01-01', createdAt: id, updatedAt: '', name, kind: 'build', tiny: '', anchor: '', days: [0, 1, 2, 3, 4, 5, 6], when: 'any', plant: 0, order: 0, archived: false, ...more }) as RecordOf<'habit'>
  const habits = [habit('a', 'Okumak'), habit('b', 'Telefon', { kind: 'quit' }), habit('c', 'Yüzmek', { days: [2] }), habit('d', 'Eski', { archived: true })]
  const check = { id: 'x', type: 'check', date: '2027-01-05', createdAt: '', updatedAt: '', habitId: 'a', size: 'full' } as RecordOf<'check'>
  const entry = (date: string, did: 'yes' | 'no') => ({ ...emptyEntry, date, did, goalId: 'g', updatedAt: '' })
  const all = (day: string, checks: RecordOf<'check'>[], next = '') => widgetNews(goal, day, { ...emptyEntry, action: 'Yaz' }, 2, { ...emptyEntry, action: next }, null, goal, watchFor(settings, days, day), {
    past: pastFor([entry('2027-01-01', 'yes'), entry('2027-01-02', 'no'), entry('2027-01-04', 'yes'), entry('2027-01-05', 'yes')], day), habits: habitsFor(habits, checks, day),
  })
  it('has designs that show other things, typed with or without Turkish letters', async () => {
    const see = (parameter: string, family = 'medium', at = '2027-01-05T19:00:00Z') => run(at, { parameter, family })
    await run('2027-01-05T19:00:00Z', { link: widgetLink(all('2027-01-05', [check])) })
    for (const name of ['alışkanlık', 'ALISKANLIK mor', 'Alışkanlık']) expect(await see(name)).toEqual([expect.stringContaining('Alışkanlıklarımı da göster')])
    shareHabits(true)
    await run('2027-01-05T19:00:00Z', { link: widgetLink(all('2027-01-05', [check])) })
    expect(await see('alışkanlık')).toEqual(['Bugünkü alışkanlıkların', '1 tamam', 'Uzak dur: Telefon', 'Okumak'])
    // The next day has its own habits, and no ticks yet.
    expect(await see('aliskanlik kömür', 'medium', '2027-01-06T09:00:00Z')).toEqual(['Bugünkü alışkanlıkların', '', 'Okumak', 'Uzak dur: Telefon', 'Yüzmek'])
    expect(await see('takvim')).toEqual(['2 mühürlü gün', 'son 20 hafta'])
    expect(await see('GÜN', 'small')).toEqual(['26 gün kaldı'])
    expect(await see('söz')).toContain(sealWords(1).line)
    expect(await see('manzara', 'large')).toEqual(expect.arrayContaining(['Yaz', '2 mühür']))
    expect(await see('halka')).toEqual(expect.arrayContaining(['Adım', '6.000', '7 sa 35 dk']))
    expect(await see('kömür')).toContain('Yaz')
    // The full page brings it all together. In the small sizes it is the first design.
    expect(await see('pano', 'extraLarge')).toEqual(expect.arrayContaining(['Yaz', 'Ben her gün yazan biriyim.', '26 gün kaldı', 'Adım %75', '6.000', '7 sa 35 dk', `“${sealWords(1).line}”`, 'Bugün 1 alışkanlık tamam']))
    expect(await see('pano', 'small')).toEqual(await see('', 'small'))
    for (const name of ['pano', 'manzara', 'gun', 'takvim', 'soz', 'halka', 'aliskanlik', 'gece']) {
      for (const family of ['small', 'medium', 'large', 'extraLarge', 'accessoryRectangular', 'accessoryCircular', 'accessoryInline']) await see(name, family)
    }
    shareHabits(false)
  })
  it('fills the full page whatever the phone calls that size', async () => {
    await run('2027-01-05T19:00:00Z', { link: widgetLink(all('2027-01-05', [])) })
    for (const parameter of ['pano', '', 'manzara', 'gun', 'takvim', 'soz', 'halka', 'aliskanlik', 'saat']) {
      const said = await run('2027-01-05T19:00:00Z', { parameter, family: 'extraLarge' })
      expect(said.length).toBeGreaterThan(0)
      for (const family of ['extraLargePortrait', 'systemExtraLargePortrait', 'unknown', '', null as unknown as string]) {
        expect(await run('2027-01-05T19:00:00Z', { parameter, family })).toEqual(said)
      }
    }
  })
  const wake = (day: string, health = healthFor(settings, days, day)) => widgetNews(goal, day, { ...emptyEntry, action: 'Yaz' }, 1, null, null, goal, watchFor(settings, days, day), { health })
  const text = `PROOF SAAT\nADIM\n5000\n9.120\nADIM GÜNÜ\n5 Jan 2027 at 00:00\n6 Jan 2027 at 00:00\nNABIZ\n51\nNABIZ GÜNÜ\n6 Jan 2027 at 00:00\nUYKU\nCore\nAwake\nREM\nUYKU SÜRESİ\n4:00:00\n10:00\n3:20:00\nUYKU GÜNÜ\n5 Jan 2027 at 23:30\n6 Jan 2027 at 03:30\n6 Jan 2027 at 03:40`
  it('takes the numbers from the shortcut by itself, and says the same as Proof would', async () => {
    await run('2027-01-05T19:00:00Z', { link: widgetLink(wake('2027-01-05')) })
    const before = await run('2027-01-05T19:00:00Z')
    expect(before).toEqual(expect.arrayContaining(['6.000', '7 sa 35 dk', '52', 'bugün 18.50']))
    expect(await run('2027-01-06T20:15:00Z', { shortcut: text })).not.toContain('Hoş geldin')
    expect(answer).toBe('Widget’a 2 günün sayıları geldi.')
    const said = await run('2027-01-06T20:20:00Z')
    expect(said).toEqual(expect.arrayContaining(['9.120', '7 sa 20 dk', '51', 'bugün 20.15']))
    // The full look back begins on the 5th, so its smaller number does not take steps away.
    expect(JSON.parse(phone.get('/d/proof-health.json')!).days['2027-01-05'].steps).toBe(6000)
    // Older news from Proof does not undo it. Newer news does.
    await run('2027-01-06T20:30:00Z', { link: widgetLink(wake('2027-01-06')) })
    expect(await run('2027-01-06T20:30:00Z')).toContain('9.120')
    const later = { ...seen('2027-01-06', { steps: 9500 }), updatedAt: '2027-01-06T21:00:00Z' }
    await run('2027-01-06T21:01:00Z', { link: widgetLink(wake('2027-01-06', healthFor(settings, [...days, later], '2027-01-06'))) })
    expect(await run('2027-01-06T21:01:00Z')).toEqual(expect.arrayContaining(['9.500', 'bugün 21.00']))
    for (const parameter of ['pano', 'halka', 'saat']) expect(await run('2027-01-06T21:01:00Z', { parameter, family: parameter === 'pano' ? 'x' : 'medium' })).toContain('9.500')
  })
  it('reads the shortcut exactly as Proof does', async () => {
    const night = (parts: string[][]) => ['UYKU', 'UYKU SÜRESİ', 'UYKU GÜNÜ'].map((h, i) => [h, ...parts.map((p) => p[i])].join('\n')).join('\n')
    const samples = [
      text, text.replaceAll('5 Jan 2027 at 00:00', 'Jan 5, 2027 at 12:00\u202fAM'), text.replaceAll('6 Jan 2027 at 00:00', '06/01/2027, 00:00'), text.replace('9.120', '9,120 count'),
      'ADIM\n1\n2\nADIM GÜNÜ\n6 Jan 2027 at 00:00', 'NABIZ\n49\n58,5\nNABIZ GÜNÜ\n6 Oca 2027 12:00\n2027-01-06T00:05:00Z', 'KİLO\n70\nADIM:\n12\nADIM GÜNÜ\n31 Feb 2027 at 10:00', 'UYKU\nCore\nUYKU SÜRESİ\n3:00:00',
      night([['Core', '6:00:00', '5 Jan 2027 at 00:05'], ['Core', '1 hr 5 min', '5 Jan 2027 at 16:00'], ['Asleep', '7:30:00', '5 Jan 2027 at 23:20'], ['Core', '8:00:00', '5 Jan 2027 at 23:00'], ['In Bed', '9:00:00', '5 Jan 2027 at 22:00']]),
      night([['Core', '4:00:00', '4 Jan 2027 at 23:30'], ['Awake', '20:00', '5 Jan 2027 at 03:30'], ['REM', '2 sa 10 dk', '5 Jan 2027 at 03:50'], ['Core', '59:59', '9 Jan 2027 at 22:00']]),
    ]
    for (const sample of samples) {
      phone.clear()
      await run('2027-01-06T19:00:00Z', { link: widgetLink(wake('2027-01-06', { ...healthFor(settings, [], '2027-01-06')!, s: 0 })) })
      await run('2027-01-06T20:00:00Z', { shortcut: sample })
      const kept = Object.fromEntries(Object.entries(JSON.parse(phone.get('/d/proof-health.json')!).days).filter(([, v]) => Object.keys(v as object).length))
      expect(kept).toEqual(readWatch(sample, settings.metrics, '2027-01-06')!.days)
    }
  })
  it('takes the text in every way Scriptable may hand it over', async () => {
    const kept: (string | undefined)[] = []
    for (const how of [{ shortcut: text }, { shortcut: [text] }, { texts: [text] }, { shortcut: [], texts: [text] }]) {
      phone.clear()
      await run('2027-01-06T19:00:00Z', { link: widgetLink(wake('2027-01-06')) })
      await run('2027-01-06T20:00:00Z', how)
      expect(answer).toContain('günün sayıları geldi')
      kept.push(phone.get('/d/proof-health.json'))
    }
    expect(new Set(kept).size).toBe(1)
  })
  it('keeps what it has when the shortcut brings nothing, and forgets it all when asked to', async () => {
    await run('2027-01-05T19:00:00Z', { shortcut: text })
    expect(answer).toContain('Önce Proof’ta')
    await run('2027-01-05T19:00:00Z', { link: widgetLink(wake('2027-01-05')) })
    for (const how of [{ shortcut: '' }, { shortcut: 'kedi' }, { siri: true }]) {
      await run('2027-01-05T20:00:00Z', how)
      expect(answer).toBe('Kısayoldan sayı gelmedi.')
    }
    expect(await run('2027-01-05T20:00:00Z')).toEqual(expect.arrayContaining(['6.000', 'bugün 18.50']))
    shareWatch(false)
    await run('2027-01-05T21:00:00Z', { link: widgetLink(widgetNews(goal, '2027-01-05', { ...emptyEntry, action: 'Yaz' }, 1, null, null, goal, watchFor(settings, days, '2027-01-05'), { health: healthFor(settings, days, '2027-01-05') })) })
    shareWatch(true)
    expect(phone.has('/d/proof-health.json')).toBe(false)
    expect(await run('2027-01-05T21:00:00Z')).not.toContain('6.000')
  })
  it('does not ask for an update only because the days behind it moved', () => {
    const tomorrow = widgetNews(goal, '2027-01-05', { ...emptyEntry, action: 'Yaz' }, 1, { ...emptyEntry, action: 'Oku' }, null, goal, watchFor(settings, days, '2027-01-05'), { health: healthFor(settings, days, '2027-01-05') })
    const then = widgetNews(goal, '2027-01-06', { ...emptyEntry, action: 'Oku' }, 1, null, null, goal, watchFor(settings, days, '2027-01-06'), { health: healthFor(settings, days, '2027-01-06') })
    expect(saysAlready(tomorrow, then)).toBe(true)
    const other = { ...settings, metrics: settings.metrics.map((m) => ({ ...m, target: null })) }
    expect(saysAlready(wake('2027-01-05'), wake('2027-01-05', healthFor(other, days, '2027-01-05')))).toBe(false)
  })
  it('has the same words for each seal as Proof', async () => {
    for (let i = 0; i < 28; i++) {
      await run('2027-01-05T19:00:00Z', { link: news('2027-01-05', { action: 'Yaz' }, i + 1) })
      expect(await run('2027-01-05T19:00:00Z', { parameter: 'soz' })).toContain(sealWords(i).line)
    }
  })
  it('moves the calendar and the habits to the next day without being told', () => {
    shareHabits(true)
    expect(pastFor([entry('2027-01-01', 'yes'), entry('2027-01-04', 'yes')], '2027-01-06')).toBe('10010')
    expect(saysAlready(all('2027-01-05', [check], 'Yaz'), all('2027-01-06', []))).toBe(true)
    expect(saysAlready(all('2027-01-05', [], 'Yaz'), all('2027-01-05', [check], 'Yaz'))).toBe(false)
    expect(saysAlready(all('2027-01-05', [], 'Yaz'), all('2027-01-06', [{ ...check, date: '2027-01-06' }]))).toBe(false)
    shareHabits(false)
  })
  it('asks for an update when a number changes, not when a day has simply passed', () => {
    const evening = told('2027-01-05', { action: 'Yaz', did: 'yes' }, 'Oku')
    const morning = widgetNews(goal, '2027-01-06', { ...emptyEntry, action: 'Oku' }, 1, null, null, goal, watchFor(settings, days, '2027-01-06'))
    expect(saysAlready(evening, morning)).toBe(true)
    const more = watchFor(settings, [...days, seen('2027-01-06', { steps: 900 })], '2027-01-06')
    expect(saysAlready(evening, widgetNews(goal, '2027-01-06', { ...emptyEntry, action: 'Oku' }, 1, null, null, goal, more))).toBe(false)
  })
})
