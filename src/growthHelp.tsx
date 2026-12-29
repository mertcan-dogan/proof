/** Shared by the growth tests. Importing it also sets up a fresh journal before each test. */
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, vi } from 'vitest'
import { createGoal, getRecords } from './lib/db'
import { ofKind, type Kind } from './lib/records'

export const goal = {
  identity: 'yazan', wish: 'Bir öykü bitirmek', outcome: 'Paylaşmak', obstacle: 'Mükemmeliyetçilik',
  plan: { ifText: 'donup kalırsam', thenText: 'tek bir kötü cümle yazacağım' }, startDate: '2027-01-04',
}
export const setClock = (iso: string) => vi.setSystemTime(new Date(iso))
export const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
export const slide = (label: RegExp, value: number) => fireEvent.change(screen.getByRole('slider', { name: label }), { target: { value } })
export const tab = async (name: string) =>
  userEvent.click(within(await screen.findByRole('navigation', { name: 'Sayfalar' })).getByRole('button', { name }))
export const press = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
export const kept = async <K extends Kind>(kind: K) => ofKind(await getRecords(), kind)

beforeEach(async () => {
  localStorage.setItem('proof-all-tools', '1')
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

export async function plantHabit() {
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
