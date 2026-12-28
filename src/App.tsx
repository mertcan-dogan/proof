import { useCallback, useEffect, useState } from 'react'
import { getGoals, requestPersistentStorage } from './lib/db'
import { activeGoal, earliestStart, pastGoals } from './lib/goals'
import type { Goal } from './lib/types'
import { BackupPage } from './screens/BackupPage'
import { History } from './screens/History'
import { Progress } from './screens/Progress'
import { Setup } from './screens/Setup'
import { Today } from './screens/Today'
import { Week } from './screens/Week'
import { Calendar, Look, Pencil, Seal } from './components/icons'
import { Button } from './components/ui'

type Load = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; goals: Goal[] }

const tabs = [
  { id: 'today', label: 'Bugün', Icon: Pencil },
  { id: 'history', label: 'Geçmiş', Icon: Calendar },
  { id: 'week', label: 'Hafta', Icon: Look },
  { id: 'progress', label: 'İlerleme', Icon: Seal },
] as const
type Tab = (typeof tabs)[number]['id']

export function App() {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [form, setForm] = useState<'edit' | 'new' | 'backup' | null>(null)
  // "visit" changes on every tap, so tapping the open tab returns to its start.
  const [at, setAt] = useState<{ tab: Tab; visit: number }>({ tab: 'today', visit: 0 })
  const go = (tab: Tab) => setAt((a) => ({ tab, visit: a.visit + 1 }))

  const refresh = useCallback(() => {
    return getGoals().then(
      (goals) => setLoad({ state: 'ready', goals }),
      () => setLoad({ state: 'failed' }),
    )
  }, [])
  useEffect(() => void refresh(), [refresh])
  useEffect(() => {
    // An installed app may be granted protection it was refused in the browser.
    if (window.matchMedia?.('(display-mode: standalone)').matches) void requestPersistentStorage()
  }, [])
  useEffect(() => {
    // Newer browsers return a promise here, which an effect must not return.
    void window.scrollTo(0, 0)
  }, [form, at])

  if (load.state === 'loading') return null

  const goals = load.state === 'ready' ? load.goals : []
  const goal = activeGoal(goals)
  const showTabs = goal !== null && !form
  const firstStart = goals.map((g) => g.startDate).sort()[0]!

  return (
    <>
      <main className="mx-auto max-w-xl px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[calc(8rem+env(safe-area-inset-bottom))]">
        {load.state === 'failed' ? (
          <div className="space-y-6 pt-12">
            <h1 className="font-serif text-3xl">Günlüğün açılamadı</h1>
            <p>
              Hiçbir şey silinmedi. Açık olan diğer Proof pencerelerini kapatıp tekrar dene. Gizli
              sekmedeysen Proof’u normal bir pencerede aç.
            </p>
            <Button onClick={() => void refresh()}>Tekrar dene</Button>
          </div>
        ) : form === 'backup' ? (
          <BackupPage
            onBack={() => setForm(null)}
            onReplaced={() => {
              go('today')
              void refresh().then(() => setForm(null))
            }}
          />
        ) : !goal || form ? (
          <Setup
            goal={form === 'new' ? null : goal}
            previous={form === 'new' ? goal : null}
            earliest={earliestStart(form === 'new' ? goals : pastGoals(goals))}
            onDone={() => {
              if (form !== 'edit') go('today')
              void refresh().then(() => setForm(null))
            }}
            onCancel={() => setForm(null)}
            onRestore={() => setForm('backup')}
          />
        ) : at.tab === 'today' ? (
          <Today
            key={at.visit}
            goals={goals}
            onEditGoal={() => setForm('edit')}
            onReview={() => go('week')}
            onFinalReview={() => go('progress')}
            onBackup={() => setForm('backup')}
          />
        ) : at.tab === 'week' ? (
          <Week
            key={at.visit}
            goal={goal}
            firstStart={firstStart}
            onGoalChange={() => void refresh()}
          />
        ) : at.tab === 'progress' ? (
          <Progress key={at.visit} goal={goal} goals={goals} onNewGoal={() => setForm('new')} onBackup={() => setForm('backup')} />
        ) : (
          <History key={at.visit} startDate={firstStart} onOpenToday={() => go('today')} />
        )}
      </main>

      {showTabs && (
        <nav
          aria-label="Sayfalar"
          className="fixed inset-x-0 bottom-0 border-t border-rule bg-raised pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto flex max-w-xl px-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={at.tab === t.id ? 'page' : undefined}
                onClick={() => go(t.id)}
                className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-sm ${at.tab === t.id ? 'font-medium text-pen' : 'text-soft'}`}
              >
                <t.Icon />
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}
