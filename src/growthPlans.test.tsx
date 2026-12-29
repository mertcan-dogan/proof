import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { getAllData, getGoals, saveEntry, saveRecord, saveReview } from './lib/db'
import { readableJournal } from './lib/readable'
import { type AnyRecord } from './lib/records'
import { goal, setClock, type, slide, tab, press, kept, plantHabit } from './growthHelp'

describe('one week leading to the next', () => {
  it('brings back what the last review wanted to change', async () => {
    await saveReview('2027-01-04', 'x', { change: 'Telefonu mutfakta bırakmak' })
    setClock('2027-01-11T08:00:00Z')
    render(<App />)
    expect(await screen.findByText(/Geçen hafta değiştirmek istediğin: Telefonu mutfakta/)).toBeTruthy()
    await tab('Geçmiş')
    await press('Hafta')
    await press('Sonraki hafta')
    expect(await screen.findByText('Telefonu mutfakta bırakmak')).toBeTruthy()
  })

  it('ends the 28 days with a finish, not a note', async () => {
    const id = (await getGoals())[0]!.id
    for (const d of ['04', '05', '06']) await saveEntry(`2027-01-${d}`, id, { did: 'yes' })
    setClock('2027-02-01T08:00:00Z')
    render(<App />)
    expect(await screen.findByRole('heading', { name: '28 günün tamam' })).toBeTruthy()
    expect(await screen.findByText(/3 gün adım attın/)).toBeTruthy()
    await press('Hikâyeni izle')
    expect(await screen.findByRole('heading', { name: 'Bu hedefin hikâyesi' })).toBeTruthy()
  })
})

describe('targets, later goals and the readable copy', () => {
  it('sets one target for the week, finishes it, and shows it in the review', async () => {
    setClock('2027-01-07T09:00:00Z')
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
    await saveRecord({ ...base, type: 'mission', id: 'm', focusId: 'f', trait: 'cesaret', text: 'İlk sözü söyle.', level: 1, done: true, when: '', note: 'Sesim titredi ama söyledim' }, {})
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

describe('plans, decisions, good things and the story', () => {
  it('writes a plan, uses it from a hard moment, and edits it', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Eğer, o zaman/)
    await press('Yeni plan')
    type('Eğer', 'Eğer sinirlenirsem,')
    type('O zaman', 'su içeceğim.')
    await press('Planı kaydet')
    await waitFor(async () => expect((await kept('plan'))[0]).toMatchObject({ ifText: 'sinirlenirsem', thenText: 'su içeceğim', used: [] }))
    await tab('Bugün')
    await press('Zorlanıyorum')
    await press('Bugün uyguladım')
    await waitFor(async () => expect((await kept('plan'))[0]!.used).toEqual(['2027-01-05']))
  })

  it('keeps a half-written plan and a half-changed one', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Eğer, o zaman/)
    await press('Yeni plan')
    type('Eğer', 'yorulursam')
    await press('‹ Geri')
    await press('Yarım kalan plana devam et')
    type('O zaman', 'dinleneceğim')
    await press('Planı kaydet')
    expect(await screen.findByRole('button', { name: 'Yeni plan' })).toBeTruthy()
    await press('Düzenle')
    type('O zaman', 'uyuyacağım')
    await press('‹ Geri')
    await press('Düzenle')
    expect((screen.getByLabelText('O zaman') as HTMLTextAreaElement).value).toBe('uyuyacağım')
    await press('Planı kaydet')
    await waitFor(async () => expect((await kept('plan'))[0]).toMatchObject({ ifText: 'yorulursam', thenText: 'uyuyacağım' }))
  })

  it('brings a weighed thought back as a step, and recognises it the next time', async () => {
    const goal = (await getGoals())[0]!
    await saveEntry('2027-01-05', goal.id, { did: 'yes' })
    const at = '2027-01-05T18:00:00Z'
    await saveRecord({
      id: 't', type: 'thought', date: '2027-01-05', situation: 'İlan', thought: 'Ben zaten beceremem.', feelings: [], before: 80, traps: [], supports: '', against: '',
      balanced: 'Zor ama denenir', after: 75, step: 'İlanı yeniden aç', done: true, createdAt: at, updatedAt: at,
    }, {})
    cleanup()
    setClock('2027-01-06T09:00:00Z')
    render(<App />)
    await press('İlanı yeniden aç')
    expect((await screen.findByLabelText('Bugünkü tek adımım') as HTMLTextAreaElement).value).toBe('İlanı yeniden aç')
    await tab('Gelişim')
    await press(/Aklıma bir düşünce takıldı/)
    await press(/^Zor ama denenir/)
    await press('Bunu bir deneyle sına')
    // Only looking keeps nothing.
    expect((await screen.findByLabelText('İnancım') as HTMLTextAreaElement).value).toBe('Ben zaten beceremem.')
    expect(await kept('experiment')).toHaveLength(0)
    await press('Devam')
    type('Tahminim', 'İlk satırda takılırım')
    await waitFor(async () => expect((await kept('experiment'))[0]).toMatchObject({ belief: 'Ben zaten beceremem.', started: false }))
    await tab('Gelişim')
    await press(/Aklıma bir düşünce takıldı/)
    await press('Bir düşünceyi tart')
    type('Olay', 'Yine ilan')
    await press('Devam')
    type('Düşünce', 'ben zaten beceremem')
    expect(await screen.findByText(/O gün vardığın cümle/)).toBeTruthy()
  })

  it('offers to update the widget only once it is set up, and only when it is behind', async () => {
    const id = (await getGoals())[0]!.id
    await saveEntry('2027-01-05', id, { action: 'Bir paragraf yaz' })
    render(<App />)
    await screen.findByText('Alışkanlıkların', {}, { timeout: 500 }).catch(() => null)
    expect(screen.queryByRole('link', { name: 'Widget’ı güncelle' })).toBeNull()
    await tab('İlerleme')
    await press(/^Widget/)
    const link = await screen.findByRole('link', { name: 'Widget’ı güncelle' })
    expect(decodeURIComponent(link.getAttribute('href')!)).toMatch(/^scriptable:\/\/\/run\/Proof\?d=.*"action":"Bir paragraf yaz"/)
    link.addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(link)
    cleanup()
    render(<App />)
    await screen.findByText('Bir paragraf yaz')
    expect(screen.queryByRole('link', { name: 'Widget’ı güncelle' })).toBeNull()
    cleanup()
    await saveEntry('2027-01-05', id, { did: 'yes' })
    render(<App />)
    expect(await screen.findByRole('link', { name: 'Widget’ı güncelle' })).toBeTruthy()
  })

  it('carries an open weekly target into this week', async () => {
    const goal = (await getGoals())[0]!
    await saveEntry('2027-01-05', goal.id, { did: 'yes' })
    await saveRecord({ id: `target:${goal.id}:2027-01-04`, type: 'target', date: '2027-01-04', goalId: goal.id, text: 'Taslağın yarısı', done: false, createdAt: '', updatedAt: '' }, {})
    cleanup()
    setClock('2027-01-12T09:00:00Z')
    render(<App />)
    await tab('Geçmiş')
    await press('Hafta')
    await press('Bu haftaya taşı')
    await waitFor(async () => expect((await kept('target')).map((t) => [t.date, t.text, t.done])).toContainEqual(['2027-01-11', 'Taslağın yarısı', false]))
    expect(screen.queryByRole('button', { name: 'Bu haftaya taşı' })).toBeNull()
    await press('Aslında oldu')
    await waitFor(async () => expect((await kept('target')).find((t) => t.date === '2027-01-04')).toMatchObject({ done: true }))
  })

  it('records a decision and looks back at it', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Karar defteri/)
    await press('Yeni karar')
    type('Karar', 'Kursa yazılmalı mıyım?')
    await press('Devam')
    type('Seçimim', 'Yazılıyorum')
    await press('Devam')
    type('Beklediğim', 'Her hafta gideceğim')
    slide(/Ne kadar eminsin/, 70)
    await press('Bir hafta')
    await press('Kararı kaydet')
    await waitFor(async () => expect((await kept('decision'))[0]).toMatchObject({ made: true, due: '2027-01-12' }))
    cleanup()
    await saveEntry('2027-01-11', (await getGoals())[0]!.id, { did: 'yes' })
    setClock('2027-01-12T09:00:00Z')
    render(<App />)
    await press('Karara bak')
    await press('Bu karara dönüp bak')
    type('Olan', 'Üç kez gittim')
    await userEvent.click(await screen.findByLabelText('Beklediğim gibi'))
    await press('Devam')
    await userEvent.click(await screen.findByLabelText('Evet'))
    await press('Değerlendirmeyi bitir')
    await waitFor(async () => expect((await kept('decision'))[0]).toMatchObject({ done: true, again: true, date: '2027-01-05', lookedOn: '2027-01-12' }))
  })

  it('keeps three good things in the evening', async () => {
    setClock('2027-01-05T20:00:00Z')
    await saveEntry('2027-01-05', (await getAllData()).goals[0]!.id, { did: 'yes' })
    render(<App />)
    await press('Biraz daha yaz')
    await press('Üç iyi şey')
    type('1. iyi şey', 'Kahve')
    type('2. iyi şey', 'Yürüyüş')
    await waitFor(async () => expect((await kept('good'))[0]!.items).toEqual(['Kahve', 'Yürüyüş', '']))
  })

  it('changes the order of habits', async () => {
    render(<App />)
    await plantHabit()
    const [h] = await kept('habit')
    await saveRecord({ ...h!, id: 'b', name: 'Yürüyüş', order: 1 }, {})
    fireEvent(window, new Event('focus'))
    await tab('Alışkanlık')
    await press('Sırala')
    await press('Yürüyüş: yukarı taşı')
    await waitFor(async () => expect((await kept('habit')).sort((x, y) => x.order - y.order).map((x) => x.name)).toEqual(['Yürüyüş', 'Kitap okumak']))
  })

  it('tells the story of the 28 days to the end', async () => {
    const { goals: [g] } = await getAllData()
    for (const [day, proof] of [['04', 'Bir'], ['05', 'İki'], ['09', 'Üç']] as const) await saveEntry(`2027-01-${day}`, g!.id, { did: 'yes', proof })
    setClock('2027-01-10T09:00:00Z')
    render(<App />)
    await tab('İlerleme')
    await press(/^Hikâyen/)
    expect(await screen.findByRole('heading', { name: 'Hikâyen şimdiye kadar' })).toBeTruthy()
    await press('Sonraki')
    expect(await screen.findByRole('heading', { name: '3 gün adım attın' })).toBeTruthy()
    expect(screen.getByText(/1 kez geri döndün/)).toBeTruthy()
    await press('Sonraki')
    expect(await screen.findByRole('heading', { name: 'Kendi sözlerinle' })).toBeTruthy()
    await press('Sonraki')
    await press('Bitir')
    expect(await screen.findByRole('heading', { name: 'İlerleme' })).toBeTruthy()
  })
})
