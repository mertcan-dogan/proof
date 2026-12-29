import { isDayKey } from './dates'

export type BackupProblem = 'not-proof' | 'newer' | 'damaged'

export class BackupError extends Error {
  constructor(readonly problem: BackupProblem) {
    super(`Backup file problem: ${problem}`)
  }
}

export const damaged = (): never => {
  throw new BackupError('damaged')
}

/** Checks one value from a file and gives it back, or refuses the whole file. */
export type Reader<T> = (v: unknown) => T
export type Loose = Record<string, unknown>

export const object: Reader<Loose> = (v) =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Loose) : damaged()
export const list: Reader<unknown[]> = (v) => (Array.isArray(v) ? v : damaged())
export const text: Reader<string> = (v) => (typeof v === 'string' ? v : damaged())
export const filled: Reader<string> = (v) => text(v) || damaged()
export const day: Reader<string> = (v) => (isDayKey(v) ? v : damaged())
export const time: Reader<string> = (v) => (Number.isNaN(Date.parse(text(v))) ? damaged() : text(v))
export const flag: Reader<boolean> = (v) => (typeof v === 'boolean' ? v : damaged())
export const between = (min: number, max: number): Reader<number> => (v) =>
  typeof v === 'number' && v >= min && v <= max ? v : damaged()
export const oneOf = <const T extends string | number>(...options: T[]): Reader<T> => (v) =>
  options.includes(v as T) ? (v as T) : damaged()
export const orNull = <T>(read: Reader<T>): Reader<T | null> => (v) => (v === null ? null : read(v))
export const listOf = <T>(read: Reader<T>): Reader<T[]> => (v) => list(v).map(read)

type Shape = Record<string, Reader<unknown>>
export type Read<S extends Shape> = { [K in keyof S]: ReturnType<S[K]> }
export const shape = <S extends Shape>(s: S): Reader<Read<S>> => (v) => {
  const o = object(v)
  return Object.fromEntries(Object.entries(s).map(([k, read]) => [k, read(o[k])])) as Read<S>
}
