const SMALL = ', yalnızca iki dakika'

/** The same step for a hard day. */
export const smaller = (step: string) => `${whole(step).replace(/[.,;:!…]+$/, '')}${SMALL}`
export const isShrunk = (step: string) => step.trim().endsWith(SMALL)
/** Shrunk, or two minutes or less by itself. */
export const isSmall = (step: string) => {
  // "On iki dakika" is twelve, not two.
  const plain = step.toLocaleLowerCase('tr').replace(/(on|yirmi|otuz|kırk|elli)\s+(bir|iki)/g, '')
  return isShrunk(step) || /(^|[^\p{L}\d])(bir|iki|1|2)\s*(dk|dakika)/u.test(plain)
}
/** What it was before, so a hard day doesn't decide the next one. */
export const whole = (step: string) => {
  const s = step.trim()
  return s.endsWith(SMALL) ? s.slice(0, -SMALL.length).trim() : s
}
