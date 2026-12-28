import type { IfThenPlan } from './types'

/** Drops the spaces and final full stop or comma our sentences already add. */
export const trimEnd = (s: string) => s.trim().replace(/[.,]+$/, '')

/** Removes "Eğer" and "o zaman" if they were typed again. */
export function tidyPlan(plan: IfThenPlan): IfThenPlan {
  return {
    ifText: trimEnd(plan.ifText).replace(/^eğer\s+/i, ''),
    thenText: trimEnd(plan.thenText).replace(/^o zaman\s+/i, ''),
  }
}
