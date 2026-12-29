import type { Fields } from './records'
import { useStore } from './store'
import { journalDay } from './dates'

/** What has already been shown or put away. */
export function useSeen() {
  const store = useStore()
  const saved = store.of('seen')[0]
  const change = (changes: Partial<Fields<'seen'>>) =>
    void (saved ? store.patch(saved, changes) : store.add('seen', { badges: [], hidden: [], ...changes }, { id: 'seen' }))
  return {
    badges: saved?.badges ?? null,
    setBadges: (badges: string[]) => change({ badges }),
    hide: (id: string, day = journalDay()) =>
      change({ hidden: [...(saved?.hidden ?? []).filter((h) => h.text !== id), { date: day, text: id }] }),
  }
}
