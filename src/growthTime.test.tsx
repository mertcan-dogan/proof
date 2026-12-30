import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { getAllData, getGoals, saveEntry, saveRecord } from './lib/db'
import { readBackup, toBackup } from './lib/backup'
import { journalDay } from './lib/dates'
import { setClock, type, tab, press, kept, plantHabit } from './growthHelp'

describe('the year at a glance', () => {
  it('counts what was done on each day, and only in that year', async () => {
    const { goals: [g] } = await getAllData()
    await saveEntry('2027-01-04', g!.id, { did: 'yes', proof: 'Bir' })
    render(<App />)
    await tab('Geçmiş')
    await press('Bir bakışta yılın')
    expect(await screen.findByText('2027 yılında 1 gün kendin için bir şey yaptın.')).toBeTruthy()
    expect((screen.getByLabelText('Önceki yıl') as HTMLButtonElement).disabled).toBe(true)
    await press(/Geri/)
    expect(await screen.findByLabelText('Günlüğünde ara')).toBeTruthy()
  })
})

describe('doing habits one by one, and quiet questions', () => {
  it('walks through the habits, and a skipped one stays open', async () => {
    render(<App />)
    await plantHabit()
    const [h] = await kept('habit')
    await saveRecord({ ...h!, id: 'b', name: 'Yürüyüş', order: 1 }, {})
    fireEvent(window, new Event('focus'))
    await tab('Bugün')
    await press('Sırayla yap')
    expect(await screen.findByRole('heading', { name: 'Kitap okumak' })).toBeTruthy()
    await press(/^Küçük hâlini yaptım/)
    expect(await screen.findByRole('heading', { name: 'Yürüyüş' })).toBeTruthy()
    await press('Yaptım') // The second half of a double tap.
    expect(await screen.findByRole('heading', { name: 'Yürüyüş' })).toBeTruthy()
    setClock('2027-01-05T09:01:00Z')
    await press('Şimdilik geç')
    expect(await screen.findByRole('heading', { name: '1 alışkanlık tamam' })).toBeTruthy()
    await waitFor(async () => expect((await kept('check')).map((c) => [c.habitId, c.size])).toEqual([[h!.id, 'tiny']]))
  })

  it('shows the next stop of a course on the following day', async () => {
    await saveRecord({ type: 'course', id: 'c', date: '2027-01-04', createdAt: 'x', updatedAt: 'x', course: 'erteleme', days: [{ date: '2027-01-04', text: 'a' }], endedAt: null } as never, {})
    render(<App />)
    await press(/Sıradaki durak: İlk iki dakika/)
    expect(await screen.findByRole('heading', { name: 'İlk iki dakika' })).toBeTruthy()
  })
})

describe('coming back after a break', () => {
  it('welcomes back, keeps everything, and can start the count again', async () => {
    const id = (await getGoals())[0]!.id
    await saveEntry('2027-01-04', id, { did: 'yes', proof: 'Bir satır' })
    setClock('2027-01-18T09:00:00Z')
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Tekrar hoş geldin' })).toBeTruthy()
    expect(screen.getByText(/^1 mührün yerinde duruyor/)).toBeTruthy()
    expect(screen.queryByText(/yedeği yok/)).toBeNull()
    await press('28 günümü bugünden başlat')
    await press('Bugünden başlat')
    expect(await screen.findByText('28 günün 1. günü')).toBeTruthy()
    expect(screen.getByText(/^1 mührün yerinde duruyor/)).toBeTruthy()
    expect((await getGoals())[0]).toMatchObject({ id, startDate: '2027-01-18' })
  })

  it('shows one suggestion at a time', async () => {
    const id = (await getGoals())[0]!.id
    for (const d of ['12', '13', '14']) await saveEntry(`2027-01-${d}`, id, { did: 'yes' })
    setClock('2027-01-15T09:00:00Z')
    render(<App />)
    expect(await screen.findByText(/yedeği yok/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Şimdi değil' })).toHaveLength(1)
    await press('Şimdi değil')
    expect(await screen.findByText('Yarın sana hatırlatayım mı?')).toBeTruthy()
    expect(screen.queryByText(/yedeği yok/)).toBeNull()
  })
})

describe('the end of a goal and the first step of the next', () => {
  const answer = async (label: string, value: string) => { type(label, value); await press('Devam') }

  it('goes again with the same wish, asking only for a new plan', async () => {
    const before = (await getGoals())[0]!
    setClock('2027-02-02T09:00:00Z')
    render(<App />)
    await press('Son değerlendirmeyi aç')
    await userEvent.click(await screen.findByRole('radio', { name: 'Henüz değil' }))
    await press('Aynı dilekle 28 gün daha')
    expect(await screen.findByRole('heading', { name: 'O an gelince ne yapacaksın?' })).toBeTruthy()
    await answer('O zaman', 'pencereyi açacağım')
    type('Bugünkü ilk adımım', 'Bir cümle')
    await press('28 günüme başla')
    await press('Yeni hedefe geç')
    expect(await screen.findByText('Bir cümle')).toBeTruthy()
    const all = await getGoals()
    expect(all.find((g) => g.status === 'active')).toMatchObject({ wish: before.wish, startDate: '2027-02-02', plan: { thenText: 'pencereyi açacağım' } })
    expect(all.find((g) => g.id === before.id)).toMatchObject({ status: 'archived', finalReview: { reached: 'no' } })
  })

  it('turns what the review wants to change into next week\u2019s target', async () => {
    setClock('2027-01-10T09:00:00Z')
    render(<App />)
    await tab('Geçmiş')
    await press('Hafta')
    await screen.findByLabelText('Gelecek hafta neyi farklı yapacaksın?')
    type('Gelecek hafta neyi farklı yapacaksın?', 'Sabah yazmak')
    await press('Gelecek haftanın hedefi yap')
    await waitFor(async () => expect((await kept('target'))[0]).toMatchObject({ date: '2027-01-11', text: 'Sabah yazmak', done: false }))
    expect(screen.getByText('Gelecek haftanın hedefi hazır.')).toBeTruthy()
  })
})

describe('getting around', () => {
  it('closes one page at a time when the phone’s own back is used', async () => {
    render(<App />)
    await tab('Gelişim')
    await press('Bir özellik seç')
    await press(/^Cesaret/)
    expect(await screen.findByRole('heading', { level: 1, name: 'Cesaret' })).toBeTruthy()
    history.back()
    expect(await screen.findByRole('heading', { level: 1, name: 'Karakter' })).toBeTruthy()
    await press('‹ Geri')
    expect(await screen.findByRole('heading', { level: 1, name: 'Gelişim' })).toBeTruthy()
    await press('Bir özellik seç')
    await tab('Bugün')
    expect(await screen.findByLabelText('Bugünkü tek adımım')).toBeTruthy()
    await waitFor(() => expect(history.state?.pages ?? 0).toBe(0))
    // Forward to a page that is no longer open, then a new one: one tap still closes it.
    history.forward()
    await waitFor(() => expect(history.state).not.toBeNull())
    await press('Zorlanıyorum')
    await press('‹ Geri')
    expect(await screen.findByLabelText('Bugünkü tek adımım')).toBeTruthy()
  })
})

describe('swiping back from a form', () => {
  it('asks before unsaved changes to the goal are lost', async () => {
    render(<App />)
    await userEvent.click(await screen.findByText('Hedefim ve planım'))
    await press('Hedefi düzenle')
    type('Dilek', 'Bambaşka bir şey')
    history.back()
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect((screen.getByLabelText('Dilek') as HTMLTextAreaElement).value).toBe('Bambaşka bir şey')
  }, 10_000)
})

describe('swiping back from what lies on top', () => {
  it('closes a question or a form first, and the page after that', async () => {
    render(<App />)
    await tab('Gelişim')
    await press(/^Eğer, o zaman/)
    await press('Yeni plan')
    type('Eğer', 'yorulursam')
    history.back()
    expect(await screen.findByRole('button', { name: 'Yarım kalan plana devam et' })).toBeTruthy()
    history.back()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Yarım kalan plana devam et' })).toBeNull())
    expect(screen.getByRole('heading', { name: 'Gelişim' })).toBeTruthy()
  }, 10_000)
})

describe('a hard day', () => {
  it('makes the step smaller for one day only', async () => {
    const { id } = (await getAllData()).goals[0]!
    await saveEntry('2027-01-04', id, { action: 'Bir paragraf yaz' })
    setClock('2027-01-04T09:00:00Z')
    render(<App />)
    await press('Biraz küçült')
    expect(await screen.findByText('Bugün iki dakikası yeter.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'İki dakikayı başlat' })).toBeTruthy()
    await waitFor(async () => expect((await getAllData()).entries[0]!.action).toMatch(/\(iki dakikası yeter\)$/))
    cleanup()
    setClock('2027-01-05T09:00:00Z')
    render(<App />)
    await press('Bugün de bu')
    await waitFor(async () => expect((await getAllData()).entries[1]!.action).toBe('Bir paragraf yaz'))
  })
})

describe('a rule of your own', () => {
  it('is only taken away after asking', async () => {
    await saveRecord({ type: 'profile', id: 'profile', date: '2027-01-05', createdAt: '2027-01-05T09:00:00.000Z', updatedAt: '2027-01-05T09:00:00.000Z', vision: '', values: [], rules: ['Yatakta telefon yok', 'Erken kalk'], note: '' }, {})
    render(<App />)
    await tab('Gelişim')
    await press(/^Yönümü düşünmek istiyorum/)
    if (!screen.queryByText('Kurallarım')) await press(/^Olmak istediğim kişi/)
    await press('Kuralı kaldır: Yatakta telefon yok')
    await press('Vazgeç')
    expect((await kept('profile'))[0]!.rules).toHaveLength(2)
    await press('Kuralı kaldır: Yatakta telefon yok')
    await press('Kuralı sil')
    await waitFor(async () => expect((await kept('profile'))[0]!.rules).toEqual(['Erken kalk']))
  })
})

describe('an evening that was missed', () => {
  it('can be closed the next morning, or left empty for good', async () => {
    const { goals: [g] } = await getAllData()
    await saveEntry('2027-01-05', g!.id, { action: 'Bir paragraf yaz' })
    setClock('2027-01-06T09:00:00Z')
    render(<App />)
    await press('Yaptım')
    type('Dün bunu şöyle kanıtladım', 'Üç cümle')
    await press('Dünün mührünü bas')
    expect(screen.queryByText('Dünün akşamı boş kaldı')).toBeNull()
    // It stays answered when the other half of the day is looked at.
    await press('Akşam')
    await press('Sabah')
    expect(await screen.findByText('Dünün mührü tamam.')).toBeTruthy()
    expect(screen.queryByText('Dünün akşamı boş kaldı')).toBeNull()
    await waitFor(async () => expect((await getAllData()).entries[0]).toMatchObject({ date: '2027-01-05', did: 'yes', proof: 'Üç cümle' }))
    // Yesterday's step is offered as something done.
    expect(await screen.findByText('Dünkü adımın')).toBeTruthy()
    cleanup()
    await saveEntry('2027-01-06', g!.id, { action: 'Bir sayfa' })
    setClock('2027-01-07T09:00:00Z')
    render(<App />)
    await press('Boş kalsın')
    cleanup()
    render(<App />)
    expect(await screen.findByText('Son seçtiğin adım')).toBeTruthy()
    expect(screen.queryByText('Dünün akşamı boş kaldı')).toBeNull()
  })
})

it('goes back in the compass without losing a score', async () => {
  render(<App />)
  await press('Gelişim')
  await press(/^Pusula/)
  for (const n of ['5', '6', '7']) await press(n)
  await screen.findByText('4 / 10')
  await press('Öncekine dön')
  await press('Öncekine dön')
  expect((await screen.findByRole('button', { name: '6' })).getAttribute('aria-pressed')).toBe('true')
  await waitFor(async () => expect((await getAllData()).records.find((r) => r.type === 'compass')).toMatchObject({ scores: { saglik: 5, zihin: 6, aile: 7 } }))
  await press('8')
  await screen.findByText('3 / 10')
  await press('7')
  await screen.findByText('4 / 10')
  await waitFor(async () => expect((await getAllData()).records.find((r) => r.type === 'compass')).toMatchObject({ scores: { saglik: 5, zihin: 8, aile: 7 } }))
})

/** Dates as the iPhone writes them. */
const phoneDate = (day: string, clock: string) => `${new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${day}T00:00:00Z`))} at ${clock}`

it('keeps what the watch sent, shows it on today and lets it be arranged', async () => {
  const today = journalDay()
  await saveRecord({ id: 'h1', type: 'habit', date: today, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), name: 'Yürüyüş', kind: 'build', tiny: '', anchor: '', days: [0, 1, 2, 3, 4, 5, 6], when: 'any', plant: 0, order: 0, archived: false } as never, {})
  render(<App />)
  await press('İlerleme')
  await press(/^Saatin/)
  await press('Geleni yapıştır')
  const paste = async (text: string) => { fireEvent.change(await screen.findByLabelText('Buraya basılı tut ve yapıştır'), { target: { value: text } }); await press('Ekle') }
  await paste('kedi')
  expect(await screen.findByText(/kısayoldan gelmemiş/)).toBeTruthy()
  await paste(`ADIM\n8234\nADIM GÜNÜ\n${phoneDate(today, '00:15')}\nUYKU\nCore\nUYKU SÜRESİ\n7:05:00\nUYKU GÜNÜ\n${phoneDate(today, '01:30')}`)
  expect(await screen.findByText('1 günün bilgisi alındı.')).toBeTruthy()
  await waitFor(async () => expect((await getAllData()).records.find((r) => r.type === 'watch')).toMatchObject({ id: `watch:${today}`, date: today, values: { steps: 8234, sleep: 425 } }))
  await press('Düzenle')
  fireEvent.change((await screen.findAllByLabelText(/^Hedefim/))[0]!, { target: { value: '8.000' } })
  fireEvent.change(await screen.findByLabelText('Hedefe ulaşınca işaretlemeyi öner'), { target: { value: 'h1' } })
  await press('Bugün')
  expect(await screen.findByText('8.234')).toBeTruthy()
  expect(screen.getByText('7 sa 5 dk')).toBeTruthy()
  expect(screen.getByText('Hedefinde')).toBeTruthy()
  await press('“Yürüyüş” alışkanlığını işaretle')
  await waitFor(async () => expect((await getAllData()).records.some((r) => r.type === 'check' && r.habitId === 'h1')).toBe(true))
  expect(screen.queryByText('“Yürüyüş” alışkanlığını işaretle')).toBeNull()
  // And all of it survives a backup.
  const data = await getAllData()
  expect(readBackup(JSON.stringify(toBackup(data))).records).toHaveLength(data.records.length)
})

it('takes a corrected night, keeps a full one over a part, and is still there after a long break', async () => {
  setClock('2027-01-08T12:00:00Z')
  const nights = (...minutes: number[]) => `UYKU\n${minutes.map(() => 'Core').join('\n')}\nUYKU SÜRESİ\n${minutes.map((m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:00`).join('\n')}\nUYKU GÜNÜ\n${minutes.map((_, i) => phoneDate(`2027-01-0${i + 6}`, '02:30')).join('\n')}`
  const app = render(<App />)
  await press('İlerleme')
  await press(/^Saatin/)
  const paste = async (text: string) => { if (!screen.queryByLabelText('Buraya basılı tut ve yapıştır')) await press('Geleni yapıştır'); fireEvent.change(await screen.findByLabelText('Buraya basılı tut ve yapıştır'), { target: { value: text } }); await press('Ekle') }
  const slept = async () => (await kept('watch')).sort((a, b) => a.date.localeCompare(b.date)).map((w) => w.values.sleep)
  await paste(nights(480, 470, 460))
  await waitFor(async () => expect(await slept()).toEqual([480, 470, 460]))
  await paste(nights(200, 475, 420))
  await waitFor(async () => expect(await slept()).toEqual([480, 475, 420]))
  await press('Geçmiş')
  await press('Hafta')
  expect(await screen.findByText('Saatinden, günlük ortalama')).toBeTruthy()
  expect(screen.getByText('7 sa 38 dk (3 gün)')).toBeTruthy()
  app.unmount()
  setClock('2027-01-20T12:00:00Z')
  window.history.replaceState(null, '')
  render(<App />)
  await press('İlerleme')
  await press(/^Saatin/)
  expect(await screen.findByText('Son 7 günde yeni sayı gelmedi.')).toBeTruthy()
  expect(screen.getByText('7 sa')).toBeTruthy()
})

it('shows a day chosen in a chart, also one without a number, and opens it whole', async () => {
  setClock('2027-01-08T12:00:00Z')
  const { goals: [g] } = await getAllData()
  await saveEntry('2027-01-07', g!.id, { action: 'Bir sayfa yaz', did: 'yes', proof: 'Bir', mood: 4 })
  const app = render(<App />)
  await press('İlerleme')
  await press(/^Saatin/)
  await press('Geleni yapıştır')
  fireEvent.change(await screen.findByLabelText('Buraya basılı tut ve yapıştır'), { target: { value: `ADIM\n4100\n6200\n7300\nADIM GÜNÜ\n${['04', '05', '07'].map((d) => phoneDate(`2027-01-${d}`, '00:15')).join('\n')}` } })
  await press('Ekle')
  // As a keyboard or VoiceOver does it, with no place: the newest day.
  fireEvent.click(await screen.findByRole('button', { name: /^Adım, son 7 gün.*Gün seç$/ }), { detail: 0 })
  const day = await screen.findByRole('region', { name: 'Seçtiğin gün' })
  for (const said of ['7 Ocak', 'Perşembe', '7.300', '4/5', 'Basıldı', 'Bir sayfa yaz']) await waitFor(() => expect(day.textContent).toContain(said))
  await press('Önceki gün')
  expect(day.textContent).toContain('Adım için o gün sayı yok.')
  expect(screen.queryByText('Günün tamamını aç')).toBeNull()
  await press('Önceki gün')
  expect(day.textContent).toContain('6.200')
  // A finger on the chart chooses the nearest day.
  const chart = screen.getByRole('button', { name: /^Adım, son 7 gün/ })
  chart.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 110 }) as DOMRect
  fireEvent.click(chart, { detail: 1, clientX: 5, clientY: 50 })
  expect(day.textContent).toContain('4.100')
  expect((screen.getByLabelText('Önceki gün') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(chart, { detail: 1, clientX: 235, clientY: 50 })
  await press('Günün tamamını aç')
  expect(await screen.findByRole('heading', { name: '7 Ocak Perşembe' })).toBeTruthy()
  app.unmount()
})
