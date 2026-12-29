const SMALL = ' (iki dakikası yeter)'
/** How it was written at first; still found on older days. */
const BEFORE = ', yalnızca iki dakika'

const numbers: Record<string, number> = { bir: 1, iki: 2, 'yarım': 0.5 }

/** The same step for a hard day. */
export const smaller = (step: string) => `${whole(step).replace(/[.,;:!…]+$/, '')}${SMALL}`
export const isShrunk = (step: string) => step.trim().endsWith(SMALL.trim()) || step.trim().endsWith(BEFORE)
/** Shrunk, or two minutes or less by itself. */
export const isSmall = (step: string) => {
  if (isShrunk(step)) return true
  const plain = step.toLocaleLowerCase('tr')
  const times = [...plain.matchAll(/([\p{L}\d]+)\s*(dk|dakika|saat)/gu)]
  // Several parts, or the same thing a few times over, add up to more.
  if (times.length !== 1 || times[0]![2] === 'saat' || /\b(kez|kere|defa|tekrar|set|tur)\b/.test(plain)) return false
  // "On iki dakika" is twelve, not two.
  if (/(on|yirmi|otuz|kırk|elli)\s+(bir|iki)\s*(dk|dakika)/.test(plain)) return false
  const [, n] = times[0]!
  return (numbers[n!] ?? Number(n)) <= 2
}
/** What it was before, so a hard day doesn't decide the next one. */
export const whole = (step: string) => {
  const s = step.trim()
  const end = [SMALL.trim(), BEFORE].find((e) => s.endsWith(e))
  return end ? s.slice(0, -end.length).trim() : s
}
