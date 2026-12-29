import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Safety } from './Safety'

it('shows a way on, and a way to a backup, when a page breaks', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Bad = () => { throw new Error('no') }
  render(<Safety><Bad /></Safety>)
  expect(screen.getByRole('button', { name: 'Proof’u yeniden aç' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Yedeğimi kaydet' })).toBeTruthy()
})
