import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CelebrateProvider, useCelebrate } from './components/Celebrate'
import { Calendar, Pencil, Rise, Seal, Sprout } from './components/icons'
import { Button } from './components/ui'
import { getGoals, requestPersistentStorage } from './lib/db'
import { activeGoal, earliestStart, pastGoals } from './lib/goals'
import { layers, NavContext, type Nav, type Page } from './lib/nav'
import { StoreProvider } from './lib/store'
import type { Goal } from './lib/types'
import { BackupPage } from './screens/BackupPage'
import { BadgesPage, Watcher, InsightsPage } from './screens/Badges'
import { BeliefPage, Beliefs } from './screens/Beliefs'
import { BreathPage, FocusPage, HardPage } from './screens/Calm'
import { MissionPage, TraitPage, Traits } from './screens/Character'
import { CoursePage, Courses } from './screens/Courses'
import { DecisionPage, Decisions } from './screens/Decisions'
import { Dreams } from './screens/Dreams'
import { ExperimentPage, Experiments } from './screens/Experiments'
import { Grow } from './screens/Grow'
import { Guide } from './screens/Guide'
import { HabitForm } from './screens/HabitForm'
import { HabitPage } from './screens/HabitPage'
import { Habits } from './screens/Habits'
import { History } from './screens/History'
import { LetterPage, Letters } from './screens/Letters'
import { PastDay } from './screens/PastDay'
import { Plans } from './screens/Plans'
import { Progress } from './screens/Progress'
import { WallpaperPage } from './screens/Wallpaper'
import { WatchPage } from './screens/WatchPage'
import { WidgetPage } from './screens/WidgetPage'
import { ReminderPage } from './screens/Reminder'
import { CompassPage, GoodPage, ProfilePage, QuestionsPage } from './screens/Self'
import { Setup } from './screens/Setup'
import { ThoughtPage, Thoughts } from './screens/Thoughts'
import { FinalPage } from './screens/Final'
import { RoutinePage } from './screens/Routine'
import { StoryPage } from './screens/Story'
import { Today } from './screens/Today'
import { Week } from './screens/Week'
import { YearPage } from './screens/Year'

type Load = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; goals: Goal[] }

const tabs = [
  { id: 'today', label: 'Bugün', Icon: Pencil },
  { id: 'habits', label: 'Alışkanlık', Icon: Sprout },
  { id: 'grow', label: 'Gelişim', Icon: Rise },
  { id: 'history', label: 'Geçmiş', Icon: Calendar },
  { id: 'progress', label: 'İlerleme', Icon: Seal },
] as const
type Tab = (typeof tabs)[number]['id']
type At = { tab: Tab; visit: number; /** Opens on a week: true for the one to look back on, or its Monday. */ week?: boolean | string }

function CantOpen({ retry }: { retry: () => void }) {
  return (
    <div className="space-y-6 pt-12">
      <h1 className="font-serif text-3xl">Günlüğün açılamadı</h1>
      <p>
        Hiçbir şey silinmedi. Açık olan diğer Proof pencerelerini kapatıp tekrar dene. Gizli
        sekmedeysen Proof’u normal bir pencerede aç.
      </p>
      <Button onClick={retry}>Tekrar dene</Button>
    </div>
  )
}

const Shell = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto max-w-xl px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[calc(8rem+env(safe-area-inset-bottom))]">
    {children}
  </main>
)

/** One store for every screen, so a change still waiting to be saved survives moving between them. */
export function App() {
  // Changes when a backup replaces everything, so all of it is read again.
  const [journal, setJournal] = useState(0)
  const [news, setNews] = useState('')
  const reopen = (what = '') => {
    setNews(what)
    setJournal((n) => n + 1)
  }
  return (
    <StoreProvider key={journal} onUnreadable={<Shell><CantOpen retry={() => reopen()} /></Shell>}>
      <Journal news={news} onReplaced={reopen} />
    </StoreProvider>
  )
}

type Form = 'edit' | 'new' | 'backup' | null
/** What is kept in the phone's own history. */
type Step = { pages?: number; at?: number }

/** Says once that a backup has been put in place. */
function News({ text }: { text: string }) {
  const celebrate = useCelebrate()
  useEffect(() => { if (text) celebrate({ art: <span className="scale-150 text-leaf"><Seal /></span>, title: 'Günlüğün yüklendi', text }) }, [text, celebrate])
  return null
}

function Journal({ news, onReplaced }: { news: string; onReplaced: (what: string) => void }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [form, setForm] = useState<Form>(null)
  // "visit" changes on every tap, so tapping the open tab returns to its start.
  const [at, setAt] = useState<At>({ tab: 'today', visit: 0 })
  const [pages, setPages] = useState<Page[]>([])
  const scrolled = useRef<{ y: number; from: Element | null }[]>([])
  const returning = useRef(false)

  /**
   * How many pages and forms lie on the tab. The phone's own history follows it, so a swipe from
   * the edge closes one. Each step there also has a place, which tells going back from going forward.
   */
  const depth = useRef(0)
  const place = useRef(0)
  const opened = useRef<Form>(null)
  const closing = useRef(false)
  /** Goes up when the swipe asks to leave a goal being edited; the form then asks about unsaved changes. */
  const [leaving, setLeaving] = useState(0)
  const push = useCallback(() => {
    scrolled.current.push({ y: window.scrollY, from: document.activeElement })
    depth.current += 1
    place.current += 1
    window.history.pushState({ pages: depth.current, at: place.current }, '')
  }, [])
  const drop = useCallback((left: number) => {
    depth.current = left
    closing.current = false
    scrolled.current.length = Math.min(scrolled.current.length, left + 1)
    returning.current = true
    if (opened.current) {
      opened.current = null
      setForm(null)
    }
    setPages((p) => p.slice(0, left))
  }, [])
  useEffect(() => {
    // Whatever was open before a reload is not open now.
    const before = window.history.state as Step | null
    place.current = before?.at ?? 0
    if (before?.pages) window.history.replaceState({ pages: 0, at: place.current }, '')
    const went = (e: PopStateEvent) => {
      const { pages: to = 0, at = 0 } = (e.state as Step | null) ?? {}
      const backwards = at < place.current
      place.current = at
      if (backwards && depth.current) {
        const layer = closing.current ? undefined : layers.at(-1) ?? (opened.current === 'edit' ? () => setLeaving((n) => n + 1) : undefined)
        const left = layer ? depth.current : depth.current - 1
        // The swipe has used up a step that is still needed. The phone may also have gone back further
        // than one step, so the history is filled up again to what is showing.
        for (let n = Math.min(to, layer ? left - 1 : left) + 1; n <= left; n++) {
          place.current += 1
          window.history.pushState({ pages: n, at: place.current }, '')
        }
        if (layer) return layer()
        drop(left)
        if (to < left) return
      }
      // A step left over from before says something else than what is showing.
      if (to !== depth.current) window.history.replaceState({ pages: depth.current, at }, '')
    }
    window.addEventListener('popstate', went)
    return () => window.removeEventListener('popstate', went)
  }, [drop])
  /** Closes the page or form on top. The answer comes through "popstate", exactly as it does for a swipe. */
  const back = useCallback(() => {
    if (!depth.current) return
    closing.current = true
    if ((window.history.state as Step | null)?.pages === depth.current) return window.history.back()
    drop(depth.current - 1)
  }, [drop])
  const openForm = useCallback((which: 'edit' | 'new' | 'backup') => {
    if (!opened.current) push()
    opened.current = which
    setForm(which)
  }, [push])

  const go = useCallback((tab: Tab, week?: boolean | string) => {
    const under = (window.history.state as Step | null)?.pages
    depth.current = 0
    opened.current = null
    // A page may be closing at this very moment, and takes one step back by itself.
    const steps = under ? under - (closing.current ? 1 : 0) : 0
    closing.current = false
    if (steps) window.history.go(-steps)
    scrolled.current = []
    setPages([])
    setAt((a) => ({ tab, visit: a.visit + 1, week }))
  }, [])

  const showing = useRef(pages)
  showing.current = pages
  const nav = useMemo<Nav>(() => ({
    open: (name, id) => {
      if (name === 'week') return go('history', id ?? true)
      push()
      setPages((p) => [...p, { name, id }])
    },
    swap: (name, id) => {
      // The page just underneath is gone back to rather than laid on top of itself.
      const under = showing.current.at(-2)
      if (under && under.name === name && under.id === id) return back()
      setPages((p) => [...p.slice(0, -1), { name, id }])
    },
    back,
    today: () => go('today'),
  }), [go, push, back])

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
  useLayoutEffect(() => {
    // Going back returns to the same place; anything else starts at the top.
    const before = returning.current ? scrolled.current.pop() : undefined
    void window.scrollTo(0, before?.y ?? 0)
    // With a keyboard, carry on from the row that was opened.
    if (before?.from instanceof HTMLButtonElement && before.from.isConnected) before.from.focus({ preventScroll: true })
    returning.current = false
  }, [form, at, pages])

  if (load.state === 'loading') return null

  const goals = load.state === 'ready' ? load.goals : []
  const goal = activeGoal(goals)
  const showTabs = goal !== null && !form
  const firstStart = goals.map((g) => g.startDate).sort()[0]!
  const page = pages.at(-1)

  const shell = (children: ReactNode) => <Shell>{children}</Shell>

  if (load.state === 'failed') return shell(<CantOpen retry={() => void refresh()} />)
  if (form === 'backup') {
    return shell(
      <BackupPage
        onBack={back}
        onReplaced={onReplaced}
      />,
    )
  }
  if (!goal || form) {
    return shell(
      <Setup
        goal={form === 'new' ? null : goal}
        previous={form === 'new' ? goal : null}
        earliest={earliestStart(form === 'new' ? goals : pastGoals(goals))}
        onDone={() => {
          if (form !== 'edit') go('today')
          void refresh().then(() => (form === 'edit' ? back() : setForm(null)))
        }}
        leaving={leaving}
        onCancel={back}
        onRestore={() => openForm('backup')}
      />,
    )
  }

  return (
    <>
      <CelebrateProvider>
        <NavContext value={nav}>
          {shell(
            <>
              {/* The tab stays as it was underneath an open page. */}
              <div hidden={!!page} key={at.visit}>
                {at.tab === 'today' ? (
                  <Today
                    goals={goals}
                    onEditGoal={() => openForm('edit')}
                    onGoalChange={() => void refresh()}
                    onReview={() => go('history', true)}
                    onFinalReview={() => nav.open('final')}
                    onBackup={() => openForm('backup')}
                  />
                ) : at.tab === 'habits' ? <Habits /> : at.tab === 'grow' ? <Grow /> : at.tab === 'progress' ? (
                  <Progress goal={goal} goals={goals} onBackup={() => openForm('backup')} />
                ) : (
                  <Past
                    week={at.week} firstStart={firstStart} goal={goal} goals={goals}
                    onOpenToday={() => go('today')} onGoalChange={() => void refresh()}
                  />
                )}
              </div>
              {page && <div className="animate-page" key={pages.length + page.name + (page.id ?? '')}><OpenPage page={page} goal={goal} goals={goals} onNewGoal={() => openForm('new')} onGoalChange={refresh} /></div>}
            </>,
          )}
          <News text={news} />
          <Watcher goals={goals} />
        </NavContext>
      </CelebrateProvider>

      {showTabs && (
        <nav
          aria-label="Sayfalar"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-raised pb-[env(safe-area-inset-bottom)]"
        >
          <div className="mx-auto flex max-w-xl px-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={at.tab === t.id ? 'page' : undefined}
                onClick={() => go(t.id)}
                className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] ${at.tab === t.id ? 'font-medium text-pen' : 'text-soft'}`}
              >
                <span className={`grid h-7 w-14 place-items-center rounded-full transition-colors ${at.tab === t.id ? 'bg-wash' : ''}`}><t.Icon /></span>
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}

/** The calendar and the week, side by side under one tab. */
function Past({ week, firstStart, goal, goals, onOpenToday, onGoalChange }: {
  week?: boolean | string; firstStart: string; goal: Goal; goals: Goal[]; onOpenToday: () => void; onGoalChange: () => void
}) {
  const [showing, setShowing] = useState<'days' | 'week'>(week ? 'week' : 'days')
  return (
    <div>
      <h1 className="font-serif text-4xl">Geçmiş</h1>
      <div role="group" aria-label="Görünüm" className="mt-4 mb-6 flex rounded-xl bg-wash p-1">
        {([['days', 'Takvim'], ['week', 'Hafta']] as const).map(([id, label]) => (
          <button
            key={id} type="button" aria-pressed={showing === id} onClick={() => setShowing(id)}
            className={`min-h-11 flex-1 rounded-lg ${showing === id ? 'bg-raised font-medium text-pen shadow-card' : 'text-soft'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {showing === 'week'
        ? <Week from={typeof week === 'string' ? week : undefined} goal={goal} goals={goals} firstStart={firstStart} onGoalChange={onGoalChange} />
        : <History startDate={firstStart} onOpenToday={onOpenToday} />}
    </div>
  )
}

function OpenPage({ page: { name, id }, goal, goals, onNewGoal, onGoalChange }: { page: Page; goal: Goal; goals: Goal[]; onNewGoal: () => void; onGoalChange: () => void }) {
  switch (name) {
    case 'habit': return <HabitPage id={id} />
    case 'habitForm': return <HabitForm id={id} />
    case 'traits': return <Traits />
    case 'trait': return <TraitPage id={id} />
    case 'mission': return <MissionPage id={id} goal={goal} />
    case 'thoughts': return <Thoughts />
    case 'thought': return <ThoughtPage id={id} />
    case 'experiments': return <Experiments />
    case 'experiment': return <ExperimentPage id={id} />
    case 'beliefs': return <Beliefs />
    case 'belief': return <BeliefPage id={id} />
    case 'letters': return <Letters />
    case 'letter': return <LetterPage id={id} />
    case 'compass': return <CompassPage />
    case 'profile': return <ProfilePage />
    case 'courses': return <Courses />
    case 'course': return <CoursePage id={id} />
    case 'questions': return <QuestionsPage />
    case 'hard': return <HardPage id={id} goal={goal} />
    case 'breath': return <BreathPage />
    case 'focus': return <FocusPage id={id} />
    case 'day': return <PastDay day={id!} />
    case 'wallpaper': return <WallpaperPage goal={goal} />
    case 'badges': return <BadgesPage goals={goals} />
    case 'insights': return <InsightsPage />
    case 'reminder': return <ReminderPage goals={goals} />
    case 'watch': return <WatchPage />
    case 'widget': return <WidgetPage goals={goals} />
    case 'dreams': return <Dreams />
    case 'guide': return <Guide />
    case 'plans': return <Plans goal={goal} id={id} />
    case 'decisions': return <Decisions />
    case 'decision': return <DecisionPage id={id} />
    case 'good': return <GoodPage />
    case 'story': return <StoryPage goals={goals} id={id} />
    case 'final': return <FinalPage goal={goal} onNewGoal={onNewGoal} onGoalChange={onGoalChange} />
    case 'routine': return <RoutinePage id={id} />
    case 'year': return <YearPage />
    case 'week': return null
  }
}
