/** Nothing written is lost or lands on the wrong day, and going back closes one thing at a time. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { App } from './App'
import { getAllData, getGoals, saveEntry, saveFinalReview, saveSetupDraft } from './lib/db'
import { setClock, type, tab, press, plantHabit, goal } from './growthHelp'

const sleep = (n: number) => new Promise((r) => setTimeout(r, n))
const toLast = async () => {
  type('Dilek', 'Yeni dilek'); await press('Devam')
  type('Sonuç', 's'); await press('Devam')
  type('Engel', 'e'); await press('Devam')
  type('Eğer', 'yorulursam'); type('O zaman', 'dururum'); await press('Devam')
}
const openNew = async () => { await press('Son değerlendirmeyi aç'); await press('Yeni hedef belirle'); await screen.findByLabelText(/Ben her gün/); await press('Devam') }

const wish = async () => {
  fireEvent.click(await screen.findByText('Hedefim ve planım'))
  await press(/Dileğim gerçekleşti|gerçekleş|Dileğim/)
  await press('Yeni hedef belirle')
}
it('first step for a later day survives to the next day', async () => {
  setClock('2027-02-02T09:00:00Z')
  render(<App />)
  await openNew(); await toLast()
  await press('Başka bir gün başla')
  fireEvent.change(screen.getByLabelText('Başlangıç tarihi'), { target: { value: '2027-02-08' } })
  type('O günkü ilk adımım', 'Defteri al')
  await sleep(100)
  cleanup()
  setClock('2027-02-03T09:00:00Z')
  render(<App />)
  await press('Son değerlendirmeyi aç'); await press('Yeni hedef belirle')
  const f = await screen.findByLabelText('O günkü ilk adımım') as HTMLTextAreaElement
  await sleep(200)
  expect(f.value).toBe('Defteri al')
})

it('today\u2019s step is not carried to another first day', async () => {
  const id = (await getGoals())[0]!.id
  await saveEntry('2027-02-02', id, { action: 'BUGUN', did: 'yes' })
  setClock('2027-02-02T09:00:00Z')
  render(<App />)
  await openNew(); await toLast()
  await sleep(150)
  await press('Başka bir gün başla')
  fireEvent.change(screen.getByLabelText('Başlangıç tarihi'), { target: { value: '2027-02-08' } })
  await sleep(150)
  expect((screen.getByLabelText('O günkü ilk adımım') as HTMLTextAreaElement).value).toBe('')
})

it('swipe out of an edited habit keeps or asks', async () => {
  render(<App />)
  await plantHabit()
  await press('Düzenle')
  type('En küçük hâli', 'Yepyeni metin')
  history.back()
  await sleep(200)
  const asked = !!screen.queryByRole('dialog')
  if (!asked) { await press('Düzenle') }
  expect(asked || (screen.getByLabelText('En küçük hâli') as HTMLInputElement).value === 'Yepyeni metin').toBe(true)
})

it('two quick taps on back', async () => {
  render(<App />)
  await tab('Gelişim'); await press('Bir özellik seç'); await press(/^Cesaret/)
  const b = await screen.findByRole('button', { name: '‹ Geri' })
  fireEvent.click(b); fireEvent.click(b)
  await sleep(200)
  expect(screen.queryByRole('heading', { level: 1, name: 'Karakter' })).toBeTruthy()
})

it('back then a tab at once, later swipe closes only the layer', async () => {
  render(<App />)
  await tab('Gelişim'); await press(/^Eğer, o zaman/)
  fireEvent.click(await screen.findByRole('button', { name: '‹ Geri' }))
  fireEvent.click(screen.getByRole('button', { name: 'Gelişim' }))
  await sleep(200)
  await press(/^Eğer, o zaman/); await press('Yeni plan')
  history.back()
  await sleep(200)
  expect(screen.queryByRole('heading', { name: 'Eğer, o zaman' })).toBeTruthy()
})

it('a plan changed after a look at the form is not overwritten by the old one', async () => {
  const id = (await getGoals())[0]!.id
  await saveFinalReview(id, { reached: 'yes' })
  await saveEntry('2027-01-06', id, { action: 'ESKI' })
  await saveSetupDraft({ ...goal, wish: 'Baska', startDate: '2027-01-06' })
  render(<App />)
  await wish()
  await screen.findByDisplayValue('ESKI')
  await press('Şimdi değil'); await sleep(100)
  cleanup()
  await saveEntry('2027-01-06', id, { action: 'YENI' })
  render(<App />)
  await wish()
  await screen.findByLabelText('O günkü ilk adımım'); await sleep(200)
  await press('28 günüme başla'); await press('Yeni hedefe geç'); await sleep(400)
  expect((await getAllData()).entries.find((e) => e.date === '2027-01-06')!.action).toBe('YENI')
})

it('when the phone skips an entry on the way back, a layer still leaves one page per tap', async () => {
  render(<App />)
  await tab('Gelişim'); await press(/^Bir karar vermem gerek/); await press('Yeni karar')
  type('Karar', 'x'); await press('Devam')
  history.go(-2) // what WebKit does from an entry pushed without a tap
  await sleep(200)
  expect(screen.getByText('Yeni karar')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '‹ Geri' }))
  await sleep(200)
  expect(screen.queryByRole('heading', { level: 1, name: 'Karar defteri' })).toBeTruthy()
})
