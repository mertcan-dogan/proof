import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { readBackup, toBackup } from './lib/backup'
import { createGoal, getAllData, getRecords, replaceAllData, saveEntry, saveRecord } from './lib/db'
import { readableJournal } from './lib/readable'
import { ofKind, type AnyRecord, type Kind } from './lib/records'

const goal = {
  identity: 'yazan', wish: 'Bir öykü bitirmek', outcome: 'Paylaşmak', obstacle: 'Mükemmeliyetçilik',
  plan: { ifText: 'donup kalırsam', thenText: 'tek bir kötü cümle yazacağım' }, startDate: '2027-01-04',
}
const setClock = (iso: string) => vi.setSystemTime(new Date(iso))
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const slide = (label: RegExp, value: number) => fireEvent.change(screen.getByRole('slider', { name: label }), { target: { value } })
const tab = async (name: string) =>
  userEvent.click(within(await screen.findByRole('navigation', { name: 'Sayfalar' })).getByRole('button', { name }))
const press = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const kept = async <K extends Kind>(kind: K) => ofKind(await getRecords(), kind)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setClock('2027-01-05T09:00:00Z')
  window.matchMedia ??= () => ({ matches: false }) as MediaQueryList
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  await createGoal(goal)
})
afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

async function plantHabit() {
  await tab('Alışkanlık')
  await press('İlk tohumu ek')
  type('Hangi alışkanlığı ekmek istiyorsun?', 'Kitap okumak')
  await press('Devam')
  type('En küçük hâli', 'Bir sayfa')
  await press('Devam')
  type('Günün hangi anında?', 'Kahvemi içerken')
  await press('Devam')
  await press('Tohumu ek')
  await screen.findByRole('heading', { name: 'Kitap okumak' })
}

describe('habits', () => {
  it('plants a habit, ticks it from Today, and keeps it after reopening', async () => {
    render(<App />)
    await plantHabit()
    await tab('Bugün')
    await press('Kitap okumak: yaptım')
    expect(await screen.findByText('Filiz')).toBeTruthy() // It grew.
    await press('Küçük hâli: Bir sayfa')
    await waitFor(async () => expect((await kept('check'))[0]).toMatchObject({ date: '2027-01-05', size: 'tiny' }))
    cleanup()
    render(<App />)
    const tick = await screen.findByRole('button', { name: 'Kitap okumak: yaptım' })
    expect(tick.getAttribute('aria-pressed')).toBe('true')
    await userEvent.click(tick)
    await waitFor(async () => expect(await kept('check')).toHaveLength(0))
  })

  it('marks a forgotten day, and deletes only after asking', async () => {
    render(<App />)
    await plantHabit()
    setClock('2027-01-07T09:00:00Z')
    await tab('Alışkanlık')
    await press(/^Kitap okumak\s*Tohum/)
    await press('5 Ocak Salı: işaret yok')
    expect(await screen.findByText('1 kez yaptın')).toBeTruthy()
    await press('Sil')
    await press('Vazgeç')
    expect(await kept('habit')).toHaveLength(1)
    await press('Sil')
    await press('Alışkanlığı sil')
    await waitFor(async () => expect((await getRecords()).filter((r) => r.type !== 'seen')).toHaveLength(0))
  })
})

describe('character', () => {
  it('picks a trait, does a mission, and closes a chapter after ten', async () => {
    render(<App />)
    await tab('Gelişim')
    await press('Bir özellik seç')
    await press(/^Cesaret/)
    slide(/Bugün kendini/, 4)
    await press('İlk görevimi göster')
    await press(/^Kolay/)
    await press('Yaptım!')
    type('Ne oldu? Ne fark ettin?', 'Sesim titredi ama konuştum')
    await press('Görevi tamamla')
    expect(await screen.findByText('Cesaret için bir kanıt daha')).toBeTruthy()
    await waitFor(async () => expect((await kept('mission'))[0]).toMatchObject({ done: true, note: 'Sesim titredi ama konuştum' }))
    const [focus] = await kept('focus')
    cleanup()

    const now = new Date().toISOString()
    for (let i = 0; i < 9; i++) {
      const m = { type: 'mission', id: `m${i}`, date: '2027-01-05', createdAt: now, updatedAt: now, focusId: focus!.id, trait: 'cesaret', text: `g${i}`, level: 1, done: true, note: '' } as AnyRecord
      await saveRecord(m, m)
    }
    render(<App />)
    await press(/Cesaret bölümünü tamamla/)
    slide(/Şimdi kendini/, 6)
    type('Kendinle ilgili ne öğrendin?', 'Korku geçmeden de olurmuş')
    await press('Bölümü kapat')
    expect(await screen.findByText('Korku geçmeden de olurmuş')).toBeTruthy()
    await waitFor(async () => expect((await kept('focus'))[0]).toMatchObject({ before: 4, after: 6 }))
  })
})

describe('thinking tools', () => {
  it('weighs a thought, surviving being closed half way', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Düşünceyi tart/)
    await press('Bir düşünceyi tart')
    type('Olay', 'Mesajıma cevap gelmedi')
    await press('Devam')
    type('Düşünce', 'Bana kızgın')
    slide(/ne kadar inanıyorsun/, 80)
    await waitFor(async () => expect((await kept('thought'))[0]).toMatchObject({ thought: 'Bana kızgın', before: 80, done: false }))
    cleanup()

    render(<App />)
    await tab('Gelişim')
    await press(/^Düşünceyi tart/)
    await press(/Yarım kaldı/)
    expect(await screen.findByRole('heading', { name: 'Kanıtlar ne diyor?' })).toBeTruthy()
    await press(/Geri/)
    await press('Zihin okuma')
    await press('Devam')
    expect(screen.getByText(/Bunu bana söyledi mi/)).toBeTruthy()
    type('Desteklemeyen ya da başka açıklamalar', 'Bugün sınavı vardı')
    await press('Devam')
    type('Dengeli düşünce', 'Meşgul olabilir')
    slide(/şimdi ne kadar/, 30)
    await press('Devam')
    await press('Tartmayı bitir')
    expect(await screen.findByText('İlk düşüncenin ağırlığı azaldı.')).toBeTruthy()
    await waitFor(async () => expect((await kept('thought'))[0]).toMatchObject({ done: true, traps: ['zihin'], after: 30 }))
    expect(await kept('thought')).toHaveLength(1)
  })

  it('runs an experiment and asks for the result when it is due', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Düşünce deneyi/)
    await press('Yeni deney')
    type('İnancım', 'Soru sorarsam gülerler')
    await press('Devam')
    type('Tahminim', 'Herkes gülecek')
    slide(/emin/, 70)
    await press('Devam')
    type('Yapacağım deney', 'Bir soru soracağım')
    await press('Yarın')
    await press('Deneyi başlat')
    await screen.findByText(/Sonuç bekliyor/)
    await tab('Bugün')
    expect(screen.queryByText('Deneyinin sonucu ne oldu?')).toBeNull()
    cleanup()
    setClock('2027-01-06T09:00:00Z')
    render(<App />)
    await screen.findByText('Deneyinin sonucu ne oldu?')
    await press('Sonucu yaz')
    await press('Denedim, sonucu yaz')
    type('Olan', 'Kimse gülmedi')
    await press('Devam')
    await userEvent.click(screen.getByRole('radio', { name: 'Korktuğumdan iyi' }))
    await press('Devam')
    await press('Deneyi bitir')
    await waitFor(async () => expect((await kept('experiment'))[0]).toMatchObject({ done: true, verdict: 'better' }))
  })

  it('gathers evidence for a new story', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Eski hikâye/)
    await press('Yeni bir hikâye başlat')
    await press('Ben hep yarım bırakırım')
    await press('Devam')
    await press('Ara versem de geri dönerim')
    slide(/ne kadar inanıyorsun/, 4)
    await press('Devam')
    await press('Kanıt toplamaya başla')
    type('Bugün bunu gösteren ne oldu?', 'Deftere geri döndüm')
    await press('Kanıtı ekle')
    expect(await screen.findByText('Deftere geri döndüm')).toBeTruthy()
    await waitFor(async () => expect((await kept('belief'))[0]!.evidence).toEqual([{ date: '2027-01-05', text: 'Deftere geri döndüm' }]))
  })
})

describe('direction', () => {
  it('keeps a letter shut until its day', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Geleceğe mektup/)
    await press('Mektup yaz')
    type('Mektubun', 'Umarım yazmaya devam ediyorsundur')
    await press('28 gün')
    await press('Mühürle')
    await userEvent.click(screen.getAllByRole('button', { name: 'Mühürle' }).at(-1)!)
    await screen.findByText('Merak etmek de güzeldir.')
    expect(screen.queryByText(/Umarım/)).toBeNull()
    cleanup()
    setClock('2027-02-02T09:00:00Z')
    render(<App />)
    await press('Mektubu gör')
    await press('Mührü aç')
    expect(await screen.findByText('Umarım yazmaya devam ediyorsundur')).toBeTruthy()
  })

  it('walks one stop of a course a day', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Yolculuklar/)
    await press(/^Ertelemeyi çözmek/)
    type('Hangi iş, hangi duygu?', 'Vergi, sıkıntı')
    await press('Durağı tamamla')
    expect(await screen.findByRole('heading', { name: 'Bugünlük bu kadar yeter' })).toBeTruthy()
    await waitFor(async () => expect((await kept('course'))[0]).toMatchObject({ course: 'erteleme', endedAt: null }))
  })

  it('shows every page without breaking', async () => {
    render(<App />)
    for (const [name, heading] of [
      ['Pusula', 'Sağlık ve enerji'], ['Olmak istediğim kişi', 'Olmak istediğim kişi'], ['Günün sorusu', 'Günün sorusu'],
      ['Odak süresi', 'Odak süresi'], ['Uzun nefes', 'Uzun nefes'], ['Zor bir an', 'Zor bir an mı?'],
    ]) {
      await tab('Gelişim')
      await press(new RegExp(`^${name}`))
      expect(await screen.findByRole('heading', { name: heading })).toBeTruthy()
    }
    for (const hard of ['Başlayamıyorum', 'Vazgeçesim var', 'Güçlü bir istek', 'Kaygılıyım', 'Kendime kızgınım', 'Ara verdim']) {
      await tab('Bugün')
      await press('Zorlanıyorum')
      await press(new RegExp(`^${hard}`))
      expect(await screen.findByRole('heading', { level: 1, name: new RegExp(`^${hard}`) })).toBeTruthy()
    }
    for (const [name, heading] of [['Rozetler', 'Rozetler'], ['İpuçları', 'İpuçları'], ['Hatırlatıcı', 'Hatırlatıcı']]) {
      await tab('İlerleme')
      await press(new RegExp(`^${name}`))
      expect(await screen.findByRole('heading', { name: heading })).toBeTruthy()
    }
  })
})

describe('badges', () => {
  it('announces a badge once', async () => {
    const { id } = (await getAllData()).goals[0]!
    await saveEntry('2027-01-04', id, { did: 'yes' })
    render(<App />)
    expect(await screen.findByText('Rozet: İlk mühür', {}, { timeout: 3000 })).toBeTruthy()
    await waitFor(async () => expect((await kept('seen'))[0]?.badges).toEqual(['muhur-1']))
    cleanup()
    render(<App />)
    await screen.findByLabelText('Bugünkü tek adımım')
    await new Promise((r) => setTimeout(r, 1300))
    expect(screen.queryByText('Rozet: İlk mühür')).toBeNull()
  })
})

describe('backing up records', () => {
  it('brings every kind back exactly, and still reads the first format', async () => {
    render(<App />)
    await plantHabit()
    await tab('Bugün')
    await press('Kitap okumak: yaptım')
    await waitFor(async () => expect(await kept('check')).toHaveLength(1))
    cleanup()
    const original = await getAllData()
    const file = toBackup(original)
    const back = readBackup(JSON.stringify(file))
    await replaceAllData({ goals: [], entries: [], reviews: [], records: [] }, '2027-01-01T00:00:00Z')
    expect(await getRecords()).toEqual([])
    await replaceAllData(back, back.exportedAt)
    expect(await getAllData()).toEqual(original)

    const { records: _, ...first } = { ...file, format: 1 }
    expect(readBackup(JSON.stringify(first)).records).toEqual([])
  })
})

describe('targets, later goals and the readable copy', () => {
  it('sets one target for the week, finishes it, and shows it in the review', async () => {
    render(<App />)
    await press(/Bu haftaya tek bir hedef koy/)
    type('Bu haftanın tek hedefi', 'İlk sahneyi bitirmek')
    await press('Hedefim bu')
    await press('Bu haftanın hedefi tamam')
    await waitFor(async () => expect((await kept('target'))[0]).toMatchObject({ date: '2027-01-04', text: 'İlk sahneyi bitirmek', done: true }))
    await tab('Geçmiş')
    await press('Hafta')
    expect(await screen.findByText('Haftanın hedefi')).toBeTruthy()
    expect(screen.getAllByText('İlk sahneyi bitirmek').length).toBeGreaterThan(0)
  })

  it('keeps a goal for later', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Sıradaki hedefler/)
    type('Bir gün bunu istiyorum', 'İtalyanca konuşmak')
    await press('Listeye ekle')
    await waitFor(async () => expect(await kept('dream')).toHaveLength(1))
  })

  it('leaves sealed letters out of the readable copy', async () => {
    const at = '2027-01-05T09:00:00.000Z'
    const base = { type: 'letter' as const, date: '2027-01-05', createdAt: at, updatedAt: at, openOn: '2027-02-05', sealed: true }
    await saveEntry('2027-01-05', (await getAllData()).goals[0]!.id, { proof: 'Yarım sayfa yazdım' })
    const data = await getAllData()
    const records = [{ ...base, id: 'a', text: 'GİZLİ', opened: false }, { ...base, id: 'b', text: 'AÇIK', opened: true }] as AnyRecord[]
    const text = readableJournal({ ...data, records })
    expect(text).toContain('Kanıtım: Yarım sayfa yazdım')
    expect(text).toContain('AÇIK')
    expect(text).not.toContain('GİZLİ')
  })
})

describe('evidence and search', () => {
  it('shows past proofs in a moment of doubt and finds notes from anywhere', async () => {
    const data = await getAllData()
    await saveEntry('2027-01-04', data.goals[0]!.id, { proof: 'Yarım sayfa yazdım' })
    const at = '2027-01-04T09:00:00.000Z'
    const base = { date: '2027-01-04', createdAt: at, updatedAt: at }
    await saveRecord({ ...base, type: 'mission', id: 'm', focusId: 'f', trait: 'cesaret', text: 'İlk sözü söyle.', level: 1, done: true, note: 'Sesim titredi ama söyledim' }, {})
    await saveRecord({ ...base, type: 'letter', id: 'l', text: 'titredi gizli', openOn: '2027-03-01', sealed: true, opened: false }, {})
    render(<App />)
    await press('Zorlanıyorum')
    await press(/^Kendime inanmıyorum/)
    expect(await screen.findByText('Yarım sayfa yazdım')).toBeTruthy()
    expect(screen.getByText(/Sesim titredi/)).toBeTruthy()
    await tab('Geçmiş')
    fireEvent.change(await screen.findByLabelText('Günlüğünde ara'), { target: { value: 'titredi' } })
    expect(await screen.findByText('1 not bulundu')).toBeTruthy()
    await press(/^Karakter görevi/)
    expect(await screen.findByRole('heading', { name: 'Cesaret' })).toBeTruthy()
  })
})

describe('nothing gets lost', () => {
  it('keeps a change that could not be saved while other screens are opened', async () => {
    render(<App />)
    await plantHabit()
    await tab('Bugün')
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw new Error('full') })
    await press('Kitap okumak: yaptım')
    expect(await screen.findByText(/Son değişikliğin kaydedilmedi/)).toBeTruthy()
    put.mockRestore()
    await tab('İlerleme')
    await press('Yedekleme')
    await press('Tekrar kaydet')
    await waitFor(async () => expect(await kept('check')).toHaveLength(1))
  })

  it('keeps half-written text when going back', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Yolculuklar/)
    await press(/^Ertelemeyi/)
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Vergi' } })
    await press('‹ Geri')
    await press(/^Ertelemeyi/)
    expect((await screen.findByRole<HTMLTextAreaElement>('textbox')).value).toBe('Vergi')
    await press('Durağı tamamla')
    await waitFor(async () => expect((await kept('course'))[0]!.days).toHaveLength(1))
    expect(Object.keys(localStorage).filter((k) => k.startsWith('proof-draft'))).toEqual([])
  })

  it('notes a focus timer on the day it ended, once', async () => {
    localStorage.setItem('proof-focus', JSON.stringify({ endsAt: Date.parse('2027-01-05T09:10:00Z'), minutes: 10, label: 'Öykü' }))
    setClock('2027-01-08T09:00:00Z')
    render(<App />)
    expect(await screen.findByText('10 dakika tamam')).toBeTruthy()
    await waitFor(async () => expect((await kept('session')).map((s) => s.date)).toEqual(['2027-01-05']))
    expect(localStorage.getItem('proof-focus')).toBeNull()
  })

  it('picks up what another window wrote', async () => {
    render(<App />)
    await plantHabit()
    const [h] = await kept('habit')
    await saveRecord(h!, { name: 'Roman okumak' })
    fireEvent(window, new Event('focus'))
    expect(await screen.findByRole('heading', { name: 'Roman okumak' })).toBeTruthy()
  })
})
