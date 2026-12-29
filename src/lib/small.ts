const SMALL = ', yalnızca iki dakika'

/** The same step for a hard day. */
export const smaller = (step: string) => `${whole(step)}${SMALL}`
export const isSmall = (step: string) => step.trim().endsWith(SMALL)
/** What it was before, so a hard day doesn't decide the next one. */
export const whole = (step: string) => {
  const s = step.trim()
  return s.endsWith(SMALL) ? s.slice(0, -SMALL.length).trim() : s
}
