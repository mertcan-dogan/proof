import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { toBackup } from './lib/backup'
import { createGoal, getActiveGoal, getEntry, getAllData, getFinalReview, getGoals, getLastBackup, getReview, getSetupDraft, saveSetupDraft, saveEntry } from './lib/db'

const goal = {
  identity: 'yazan', wish: 'Bir öykü bitirmek', outcome: 'Paylaşmak', obstacle: 'Mükemmeliyetçilik',
  plan: { ifText: 'donup kalırsam', thenText: 'tek bir kötü cümle yazacağım' }, startDate: '2027-01-04',
}

const setClock = (iso: string) => vi.setSystemTime(new Date(iso))
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
  localStorage.clear()
  // Only the clock is faked; the database still needs real timers.
  vi.useFakeTimers({ toFake: ['Date'] })
  setClock('2027-01-05T09:00:00Z')
  window.matchMedia ??= () => ({ matches: false }) as MediaQueryList
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
})
afterEach(() => {
  vi.useRealTimers()
})

describe('setup', () => {
  it('asks one question at a time, survives being closed, then saves', async () => {
    const user = userEvent.setup()
    const next = () => user.click(screen.getByRole('button', { name: 'Devam' }))
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Devam' }))
    expect(screen.getByText('Cümleyi tamamla, örneğin “yazan”.')).toBeTruthy()

    type('Ben her gün ___ biriyim.', 'Ben her gün yazan biriyim.')
    await next()
    type('Dilek', goal.wish)
    await waitFor(async () => expect((await getSetupDraft())?.wish).toBe(goal.wish))
    cleanup()

    // Reopens on the page that was left, with what was written there.
    render(<App />)
    expect(await screen.findByDisplayValue(goal.wish)).toBeTruthy()
    await next()
    type('Sonuç', goal.outcome)
    await next()
    type('Engel', goal.obstacle)
    await next()
    type('Eğer', 'Eğer donup kalırsam,')
    await next()
    expect(screen.getByText('O anda yapacağın küçük şeyi yaz.')).toBeTruthy()
    type('O zaman', 'O zaman tek bir kötü cümle yazacağım.')
    await next()
    // Beginning today asks for the first step; another day can still be picked.
    expect(screen.getByLabelText('Bugünkü ilk adımım')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Başka bir gün başla' }))
    type('Başlangıç tarihi', goal.startDate)
    expect(screen.getByText('28 gün sürer. Son günün: 31 Ocak Pazar.')).toBeTruthy()
    expect(await getGoals()).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: '28 günüme başla' }))

    expect(await screen.findByText('Eğer donup kalırsam, o zaman tek bir kötü cümle yazacağım.')).toBeTruthy()
    expect(screen.getByText('Ben her gün yazan biriyim.')).toBeTruthy()
    expect(screen.getByText('28 günün 2. günü')).toBeTruthy()
  })

  it('confirms before replacing a goal', async () => {
    const user = userEvent.setup()
    await createGoal(goal)
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Hedefi düzenle' }))
    type('Dilek', 'İki öykü bitirmek')
    await user.click(screen.getByRole('button', { name: 'Değişiklikleri kaydet' }))
    expect((await getActiveGoal())?.wish).toBe('Bir öykü bitirmek')
    await user.click(screen.getAllByRole('button', { name: 'Değişiklikleri kaydet' }).at(-1)!)
    expect(await screen.findByText('İki öykü bitirmek')).toBeTruthy()
    expect((await getActiveGoal())?.wish).toBe('İki öykü bitirmek')
  })
})

describe('today', () => {
  beforeEach(async () => {
    await createGoal(goal)
  })

  it('autosaves morning and evening, presses a stamp, and shows the day after reopening', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('Bugünkü tek adımım'), 'Write a line')
    await user.click(screen.getByRole('button', { name: 'Akşam' }))
    expect(screen.getByText('Write a line')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^Kısmen/ }))
    await user.type(screen.getByLabelText('Bugün bunu şöyle kanıtladım'), 'opening the file')
    await user.click(screen.getByRole('button', { name: 'Devam' }))
    expect(screen.queryByText('Planını uyguladın mı?')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Evet' }))
    await user.click(screen.getByRole('button', { name: 'Uyguladım' }))
    await user.click(screen.getByRole('button', { name: '5 üzerinden 4' }))
    await user.click(screen.getByRole('button', { name: 'Mührümü bas' }))
    expect(screen.getByRole('heading', { name: 'Bugün yazan biriydin.' })).toBeTruthy()
    expect(screen.getByText(/^Bu 1\. mührün/)).toBeTruthy()
    await screen.findByText('Kaydedildi')
    cleanup()

    expect(await getEntry('2027-01-05')).toMatchObject({
      action: 'Write a line', did: 'partly', proof: 'opening the file', obstacleShowed: true, usedPlan: true, mood: 4,
    })
    setClock('2027-01-05T19:00:00Z')
    render(<App />)
    // Touching a line changes just that answer.
    await user.click(await screen.findByRole('button', { name: /^Kanıtım/ }))
    expect(screen.getByDisplayValue('opening the file')).toBeTruthy()
    type('Bugün bunu şöyle kanıtladım', 'one line')
    await user.click(screen.getByRole('button', { name: 'Tamam' }))
    expect(screen.getByRole('button', { name: /^Kanıtım/ }).textContent).toContain('one line')
    await waitFor(async () => expect((await getEntry('2027-01-05'))?.proof).toBe('one line'))
  })

  it('can be marked done in the daytime, reusing an earlier step', async () => {
    const user = userEvent.setup()
    const id = (await getActiveGoal())!.id
    await saveEntry('2027-01-04', id, { action: 'Bir paragraf', did: 'yes' })
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Bugün de bu' }))
    await user.click(screen.getByRole('button', { name: 'Yaptım!' }))
    expect(screen.getByRole('heading', { name: 'Kanıtın ne?' })).toBeTruthy()
    await waitFor(async () => expect(await getEntry('2027-01-05')).toMatchObject({ action: 'Bir paragraf', did: 'yes' }))
    // One question, then the stamp. The mood waits for the evening.
    await user.click(screen.getByRole('button', { name: 'Mührümü bas' }))
    expect(screen.getByText(/^Bu 2\. mührün/)).toBeTruthy()
    expect(screen.queryByText('Bugün nasıl hissediyorsun?')).toBeNull()
    cleanup()
    setClock('2027-01-05T20:00:00Z')
    render(<App />)
    await user.click(await screen.findByRole('button', { name: '5 üzerinden 4' }))
    await waitFor(async () => expect((await getEntry('2027-01-05'))?.mood).toBe(4))
  })

  it('asks everything when the step is ticked in the evening', async () => {
    const user = userEvent.setup()
    setClock('2027-01-05T20:00:00Z')
    await saveEntry('2027-01-05', (await getActiveGoal())!.id, { action: 'Bir paragraf' })
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Sabah' }))
    await user.click(await screen.findByRole('button', { name: 'Yaptım!' }))
    expect(screen.getByRole('heading', { name: 'Kanıtın ne?' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Devam' }))
    expect(screen.getByRole('heading', { name: 'Engel ortaya çıktı mı?' })).toBeTruthy()
  })

  it('lets tomorrow be chosen in the evening, so the morning only begins', async () => {
    const user = userEvent.setup()
    const g = (await getActiveGoal())!
    await saveEntry('2027-01-05', g.id, { action: 'Bir paragraf yaz', whenWhere: 'Masada', did: 'yes' })
    setClock('2027-01-05T20:00:00Z')
    render(<App />)
    expect(await screen.findByText('Yarının adımı ne olsun?')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Bir paragraf yaz' }))
    expect(await screen.findByText('Yarının adımı hazır')).toBeTruthy()
    await waitFor(async () => expect(await getEntry('2027-01-06')).toMatchObject({ action: 'Bir paragraf yaz', whenWhere: 'Masada', did: null, goalId: g.id }))
    cleanup()

    setClock('2027-01-06T08:00:00Z')
    render(<App />)
    expect(await screen.findByRole('button', { name: 'Yaptım!' })).toBeTruthy()
    expect(screen.getByText('28 günün 3. günü')).toBeTruthy()
  })

  it('asks for no step after the last of the 28 days', async () => {
    const g = (await getActiveGoal())!
    await saveEntry('2027-01-31', g.id, { action: 'Yaz', did: 'yes' })
    setClock('2027-01-31T20:00:00Z')
    render(<App />)
    expect(await screen.findByText('Bugün yazan biriydin.')).toBeTruthy()
    expect(screen.queryByText('Yarının adımı ne olsun?')).toBeNull()
  })

  it('never turns a line from a "Hayır" evening into a stamp or a proof', async () => {
    const user = userEvent.setup()
    setClock('2027-01-06T20:00:00Z')
    const id = (await getActiveGoal())!.id
    await saveEntry('2027-01-05', id, { did: 'yes', proof: 'Bir cümle yazdım' })
    await saveEntry('2027-01-06', id, { did: 'no', proof: 'Yine başaramadım' })
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Bugün de buradaydın.' })).toBeTruthy()
    expect(screen.queryByText(/mührün/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Zorlanıyorum' }))
    await user.click(await screen.findByRole('button', { name: /Kendime inanmıyorum/ }))
    expect(await screen.findByText('Bir cümle yazdım')).toBeTruthy()
    // It is still on Today, which waits behind this page, and nowhere else.
    expect(screen.getAllByText('Yine başaramadım').every((el) => el.closest('[hidden]'))).toBe(true)
  })

  it('closes a day without a step kindly, and without a stamp', async () => {
    const user = userEvent.setup()
    setClock('2027-01-05T19:00:00Z')
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /^Hayır/ }))
    await user.click(screen.getByRole('button', { name: 'Günü kapat' }))
    expect(screen.getByRole('heading', { name: 'Bugün de buradaydın.' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Mühür sayfan' })).toBeTruthy()
  })

  it('finishes the 60 seconds by the clock, even if the phone slept', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByLabelText('Bugünkü tek adımım'), 'Yaz')
    await user.click(screen.getByRole('button', { name: 'Adımım bu' }))
    await user.click(screen.getByRole('button', { name: '60 saniyeyi başlat' }))
    setClock('2027-01-05T09:00:30Z')
    expect(await screen.findByText(/zor gelen kısım/)).toBeTruthy()
    expect(screen.getByRole('timer').textContent).toBe('30')
    setClock('2027-01-05T09:02:00Z')
    expect(await screen.findByRole('button', { name: 'Bir daha prova et' })).toBeTruthy()
    await waitFor(async () => expect((await getEntry('2027-01-05'))?.pictured).toBe(true))
  })

  it('does not create an entry just by looking', async () => {
    render(<App />)
    await screen.findByLabelText('Bugünkü tek adımım')
    expect(await getEntry('2027-01-05')).toBeNull()
  })

  it('opens the evening of the day before at 12:30am', async () => {
    setClock('2027-01-06T00:30:00Z')
    render(<App />)
    expect(await screen.findByRole('heading', { name: '5 Ocak Salı' })).toBeTruthy()
    expect(await screen.findByText('Bugün adımını attın mı?')).toBeTruthy()
  })

  it('stays on the open day past 3am, then moves on after a long break', async () => {
    setClock('2027-01-06T02:55:00Z')
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /^Evet/ }))
    fireEvent.input(await screen.findByLabelText('Bugün bunu şöyle kanıtladım'), { target: { value: 'x' } })
    setClock('2027-01-06T03:05:00Z')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(screen.getByText(/Hâlâ 5 Ocak Salı/)).toBeTruthy()
    type('Bugün bunu şöyle kanıtladım', 'finishing late')
    await screen.findByText('Kaydedildi')
    expect((await getEntry('2027-01-05'))?.proof).toBe('finishing late')
    expect(await getEntry('2027-01-06')).toBeNull()

    setClock('2027-01-06T08:00:00Z')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(await screen.findByRole('heading', { name: '6 Ocak Çarşamba' })).toBeTruthy()
    expect((await screen.findByLabelText<HTMLTextAreaElement>('Bugünkü tek adımım')).value).toBe('')
  })
})

describe('history', () => {
  beforeEach(async () => {
    setClock('2027-01-08T09:00:00Z')
    const { id } = await createGoal(goal)
    await saveEntry('2027-01-04', id, { did: 'yes', proof: 'Sabah YÜRÜYÜŞ yaptım' })
    await saveEntry('2027-01-05', id, { did: 'partly' })
    await saveEntry('2027-01-06', id, { did: 'no' })
    await saveEntry('2027-01-07', id, { action: 'x' })
    await saveEntry('2027-01-07', id, { action: '' })
  })
  const openHistory = async () => {
    render(<App />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Geçmiş' }))
    await screen.findByRole('heading', { name: 'Ocak 2027' })
  }

  it('labels each day, treats emptied days as no entry, and locks the future', async () => {
    await openHistory()
    for (const name of ['4 Ocak Pazartesi: Evet', '5 Ocak Salı: Kısmen', '6 Ocak Çarşamba: Hayır', '7 Ocak Perşembe: Kayıt yok']) {
      expect(screen.getByRole('button', { name })).toBeTruthy()
    }
    const tomorrow = screen.getByRole<HTMLButtonElement>('button', { name: /^9 Ocak/ })
    expect(tomorrow.disabled).toBe(true)
  })

  it('edits a past day and recolours it', async () => {
    const user = userEvent.setup()
    await openHistory()
    await user.click(screen.getByRole('button', { name: /^6 Ocak/ }))
    await user.click(await screen.findByRole('radio', { name: 'Kısmen' }))
    type('O gün bunu şöyle kanıtladım', 'Biraz okudum')
    await user.click(screen.getByRole('button', { name: '‹ Geri' }))
    expect(await screen.findByRole('button', { name: '6 Ocak Çarşamba: Kısmen' })).toBeTruthy()
    expect(await getEntry('2027-01-06')).toMatchObject({ did: 'partly', proof: 'Biraz okudum' })
  })

  it('deletes a day only after confirming', async () => {
    const user = userEvent.setup()
    await openHistory()
    await user.click(screen.getByRole('button', { name: /^4 Ocak/ }))
    await user.click(await screen.findByRole('button', { name: 'Bu günü sil' }))
    await user.click(screen.getByRole('button', { name: 'Vazgeç' }))
    expect(await getEntry('2027-01-04')).not.toBeNull()
    await user.click(screen.getByRole('button', { name: 'Bu günü sil' }))
    await user.click(screen.getByRole('button', { name: 'Günü sil' }))
    expect(await screen.findByRole('button', { name: '4 Ocak Pazartesi: Kayıt yok' })).toBeTruthy()
    expect(await getEntry('2027-01-04')).toBeNull()
    expect(await getEntry('2027-01-05')).not.toBeNull()
  })

  it('searches, opens a result, and keeps the search on return', async () => {
    const user = userEvent.setup()
    await openHistory()
    await user.type(screen.getByLabelText('Günlüğünde ara'), 'yuruyus')
    expect(await screen.findByText('1 gün bulundu')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /4 Ocak 2027 Pazartesi/ }))
    expect(await screen.findByDisplayValue('Sabah YÜRÜYÜŞ yaptım')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '‹ Geri' }))
    expect(await screen.findByText('1 gün bulundu')).toBeTruthy()
  })

  it('opens the Today page when today is tapped', async () => {
    await openHistory()
    await userEvent.setup().click(screen.getByRole('button', { name: /^8 Ocak/ }))
    expect(await screen.findByText('28 günün 5. günü')).toBeTruthy()
  })
})

describe('weekly review', () => {
  const sundayNote = /Bugün pazar/
  beforeEach(async () => {
    setClock('2027-01-10T19:00:00Z') // Sunday evening
    const { id } = await createGoal(goal)
    await saveEntry('2027-01-04', id, { did: 'yes', mood: 4, obstacleShowed: true, usedPlan: true })
    await saveEntry('2027-01-05', id, { did: 'partly', mood: 3 })
    await saveEntry('2027-01-09', id, { action: 'Bir satır' })
  })

  it('is offered on Sunday, saves answers, then stops asking', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Sabah' }))
    // Saturday's open evening is asked about first.
    await user.click(await screen.findByRole('button', { name: 'Boş kalsın' }))
    await screen.findByText(sundayNote)
    await user.click(screen.getByRole('button', { name: 'Haftama bak' }))
    expect(await screen.findByRole('heading', { name: '4–10 Ocak' })).toBeTruthy()
    expect(screen.getByText('2 gün')).toBeTruthy()
    expect(screen.getByText('3,5 / 5')).toBeTruthy()
    await user.type(await screen.findByLabelText('Ne ilerledi?'), 'İki sayfa')
    await screen.findByText('Kaydedildi')
    expect((await getReview('2027-01-04'))?.moved).toBe('İki sayfa')

    await user.click(screen.getByRole('button', { name: 'Bugün' }))
    await screen.findByText('Bugün adımını attın mı?')
    expect(screen.queryByText(sundayNote)).toBeNull()
  })

  it('is not offered on other days', async () => {
    setClock('2027-01-11T09:00:00Z')
    render(<App />)
    await screen.findByRole('button', { name: 'Bugün de bu' })
    expect(screen.queryByText(sundayNote)).toBeNull()
  })

  it('changes the plan, keeps the old one, and remembers an unfinished change', async () => {
    const user = userEvent.setup()
    render(<App />)
    const openWeek = async () => {
      await user.click(await screen.findByRole('button', { name: 'Geçmiş' }))
      await user.click(screen.getByRole('button', { name: 'Hafta' }))
    }
    await openWeek()
    await user.click(await screen.findByRole('button', { name: 'Planı değiştir' }))
    type('O zaman', 'beş dakika yürüyeceğim')
    await user.click(screen.getByRole('button', { name: 'Bugün' }))
    await openWeek()
    expect(await screen.findByDisplayValue('beş dakika yürüyeceğim')).toBeTruthy()

    type('Eğer', ' ')
    await user.click(screen.getByRole('button', { name: 'Yeni planı kaydet' }))
    expect(screen.getByText('İki boşluğu da doldur.')).toBeTruthy()
    type('Eğer', 'sıkılırsam')
    await user.click(screen.getByRole('button', { name: 'Yeni planı kaydet' }))
    expect(await screen.findByText('Eğer sıkılırsam, o zaman beş dakika yürüyeceğim.')).toBeTruthy()
    expect(screen.getByText('Eski planlarım (1)')).toBeTruthy()
    const saved = await getActiveGoal()
    expect(saved?.plan).toEqual({ ifText: 'sıkılırsam', thenText: 'beş dakika yürüyeceğim' })
    expect(saved?.oldPlans[0]).toMatchObject(goal.plan)
  })
})

describe('a setup left open overnight', () => {
  it('begins on the day the button is pressed, with its first step', async () => {
    const user = userEvent.setup()
    setClock('2027-01-05T23:00:00Z')
    await saveSetupDraft({ ...goal, startDate: '2027-01-05' })
    render(<App />)
    fireEvent.change(await screen.findByLabelText('Bugünkü ilk adımım'), { target: { value: 'Bir cümle' } })
    setClock('2027-01-06T08:00:00Z')
    await user.click(screen.getByRole('button', { name: '28 günüme başla' }))
    expect(await screen.findByText('28 günün 1. günü')).toBeTruthy()
    expect(await screen.findByText('Bir cümle')).toBeTruthy()
    expect(await getActiveGoal()).toMatchObject({ startDate: '2027-01-06' })
  })
})

describe('progress', () => {
  let id: string
  beforeEach(async () => {
    id = (await createGoal(goal)).id
    await saveEntry('2027-01-04', id, { did: 'yes', proof: 'İlk satır' })
    await saveEntry('2027-01-06', id, { did: 'yes', proof: 'İkinci satır' })
    await saveEntry('2027-01-07', id, { did: 'no', proof: '  ' })
  })
  const openProgress = async () => {
    render(<App />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'İlerleme' }))
    await screen.findByRole('heading', { name: 'Kanıtlarım' })
  }

  it('shows the day and every proof, newest first, with no final review yet', async () => {
    setClock('2027-01-30T19:00:00Z') // day 27
    await openProgress()
    expect(screen.getByText('28 günün 27. günü')).toBeTruthy()
    expect(screen.getByText('Toplam 2 kanıt topladın.')).toBeTruthy()
    expect(screen.getAllByText(/satır$/).map((e) => e.textContent)).toEqual(['İkinci satır', 'İlk satır'])
    expect(screen.queryByText('Son değerlendirme')).toBeNull()
  })

  it('reviews on day 28, starts a new goal, and archives the old one', async () => {
    const user = userEvent.setup()
    setClock('2027-01-31T19:00:00Z') // day 28, evening
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Son değerlendirmeyi aç' }))
    await user.click(await screen.findByRole('radio', { name: 'Kısmen' }))
    expect(screen.getByRole('button', { name: 'Aynı dilekle 28 gün daha' })).toBeTruthy()
    await user.type(await screen.findByLabelText('Bu hedefte ne değişti?'), 'Daha sakinim')
    await screen.findByText('Kaydedildi')
    expect(await getFinalReview(id)).toMatchObject({ changed: 'Daha sakinim', reached: 'partly' })

    await user.click(screen.getByRole('button', { name: 'Yeni hedef belirle' }))
    const next = async () => user.click(await screen.findByRole('button', { name: 'Devam' }))
    await next()
    type('Dilek', 'Yeni dilek')
    await next()
    type('Sonuç', 's')
    await next()
    type('Engel', 'yeni engel')
    await next()
    type('Eğer', 'e')
    type('O zaman', 'z')
    await next()
    const start = await screen.findByLabelText<HTMLInputElement>('Başlangıç tarihi')
    expect(start.value).toBe('2027-02-01')
    type('Başlangıç tarihi', '2027-01-31')
    await user.click(screen.getByRole('button', { name: '28 günüme başla' }))
    expect(screen.getByText(/en erken 1 Şubat Pazartesi/)).toBeTruthy()
    type('Başlangıç tarihi', '2027-02-01')
    await user.click(screen.getByRole('button', { name: '28 günüme başla' }))
    expect(await getGoals()).toHaveLength(1) // nothing changes before confirming
    await user.click(screen.getByRole('button', { name: 'Yeni hedefe geç' }))

    // The rest of tonight still belongs to the goal that is ending.
    expect(await screen.findByText('28 günün 28. günü')).toBeTruthy()
    await user.click(await screen.findByRole('button', { name: /^Kısmen/ }))
    await user.click(screen.getByRole('button', { name: 'Devam' }))
    expect(screen.getByText('Mükemmeliyetçilik')).toBeTruthy()
    await screen.findByText('Kaydedildi')
    expect((await getEntry('2027-01-31'))?.goalId).toBe(id)
    cleanup()

    setClock('2027-02-01T08:00:00Z')
    render(<App />)
    expect(await screen.findByText('28 günün 1. günü')).toBeTruthy()
    expect(await screen.findByText('Yeni dilek')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'İlerleme' }))
    expect(await screen.findByRole('heading', { name: 'Önceki hedeflerim' })).toBeTruthy()
    expect(screen.getByText('Bir öykü bitirmek')).toBeTruthy()
    expect(screen.getByText('Daha sakinim')).toBeTruthy()
    expect(screen.getByText('Toplam 2 kanıt topladın.')).toBeTruthy()
  })
})

describe('backup', () => {
  const upload = (contents: string) =>
    fireEvent.change(screen.getByLabelText('Yedek dosyası'), {
      target: { files: [new File([contents], 'proof-yedek.json')] },
    })

  it('reminds after 7 days, and stops once a backup is made', async () => {
    const user = userEvent.setup()
    await createGoal(goal)
    setClock('2027-01-13T10:00:00Z')
    render(<App />)
    await screen.findByText('Günlüğünün henüz bir yedeği yok.')
    URL.createObjectURL = () => 'blob:x'
    HTMLAnchorElement.prototype.click = vi.fn()
    await user.click(screen.getByRole('button', { name: 'Yedek al' }))
    await user.click(await screen.findByRole('button', { name: 'Yedek dosyası oluştur' }))
    await screen.findByText(/Yedeğin hazırlandı/)
    expect(await getLastBackup()).toBe('2027-01-13T10:00:00.000Z')
    await user.click(screen.getByRole('button', { name: '‹ Geri' }))
    await screen.findByLabelText('Bugünkü tek adımım')
    expect(screen.queryByText(/yedeği yok/)).toBeNull()
  })

  it('refuses a wrong file, asks before replacing, and can undo', async () => {
    const user = userEvent.setup()
    const { id } = await createGoal(goal)
    await saveEntry('2027-01-04', id, { proof: 'eski' })
    const file = JSON.stringify(toBackup(await getAllData()))
    await saveEntry('2027-01-04', id, { proof: 'yeni' })
    render(<App />)
    const open = async () => {
      await user.click(await screen.findByRole('button', { name: 'İlerleme' }))
      await user.click(await screen.findByRole('button', { name: 'Yedekleme' }))
      await screen.findByRole('heading', { name: 'Yedekten geri yükle' })
    }
    await open()
    upload('kedi')
    expect(await screen.findByText(/Bu bir Proof yedeği değil/)).toBeTruthy()
    upload(file)
    await screen.findByText(/Dosyada 1 hedef ve 1 gün yazı var/)
    await user.click(await screen.findByRole('button', { name: 'Vazgeç' }))
    expect((await getEntry('2027-01-04'))?.proof).toBe('yeni')
    upload(file)
    await user.click(await screen.findByRole('button', { name: 'Yedeği yükle' }))
    await screen.findByLabelText('Bugünkü tek adımım')
    expect((await getEntry('2027-01-04'))?.proof).toBe('eski')

    await open()
    await user.click(screen.getByRole('button', { name: 'Geri yüklemeyi geri al' }))
    await user.click(await screen.findByRole('button', { name: 'Önceki günlüğe dön' }))
    await screen.findByLabelText('Bugünkü tek adımım')
    expect((await getEntry('2027-01-04'))?.proof).toBe('yeni')
  })

  it('restores onto a new phone from the first screen', async () => {
    const user = userEvent.setup()
    const source = { goals: [{ ...goal, id: 'g', status: 'active' as const, oldPlans: [], createdAt: '2027-01-04T08:00:00Z', updatedAt: '2027-01-04T08:00:00Z' }], entries: [], reviews: [], records: [] }
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Yedeğim var, geri yükle' }))
    await screen.findByRole('heading', { name: 'Yedekten geri yükle' })
    upload(JSON.stringify(toBackup(source)))
    await user.click(await screen.findByRole('button', { name: 'Yedeği yükle' }))
    expect(await screen.findByText('Bir öykü bitirmek')).toBeTruthy()
  })
})
