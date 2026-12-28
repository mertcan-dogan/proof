import 'fake-indexeddb/auto'
import { afterEach, beforeEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { resetDbForTests } from './lib/db'

beforeEach(resetDbForTests)
afterEach(cleanup)

// Newer browsers return a promise from scrollTo; behave the same way here.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo
