import { useCallback, useState } from 'react'
import { SaveStatus, Unreadable } from '../components/DayFields'
import { Card, Page } from '../components/Page'
import { Button, Choice, Confirm, Field, Fold } from '../components/ui'
import { goalEnd, journalDay } from '../lib/dates'
import { getFinalReview, getSetupDraft, saveFinalReview, saveSetupDraft } from '../lib/db'
import { FIRST_STEP, SETUP_STEP } from './Setup'
import { clearDraft } from '../lib/useDraft'
import { useNav } from '../lib/nav'
import { emptyFinalReview, type FinalReviewFields, type Goal } from '../lib/types'
import { useAutosave } from '../lib/useAutosave'

export const finalQuestions = [
  ['changed', 'Bu hedefte ne değişti?'],
  ['proudest', 'En çok hangi kanıtımla gurur duyuyorum?'],
  ['carry', 'Bir sonraki hedefime ne taşıyacağım?'],
] as const

export const reachedNames = { yes: 'Oldu', partly: 'Kısmen', no: 'Henüz değil' } as const

const replies = {
  yes: 'Bunu sen yaptın. Tadını çıkar, sonra sıradakini seç.',
  partly: 'Bir kısmı artık senin. Kalanı için kendine 28 gün daha verebilirsin.',
  no: 'Şimdi neyin zor olduğunu daha iyi biliyorsun. Planını buna göre değiştirebilirsin.',
} as const

/** The end of the 28 days on one page: what became of the wish, then where to go next. */
export function FinalPage({ goal, onNewGoal, onGoalChange }: { goal: Goal; onNewGoal: () => void; onGoalChange: () => void }) {
  const { open } = useNav()
  const [asking, setAsking] = useState<'again' | 'fresh' | null>(null)
  const { value, change, status, retry } = useAutosave<FinalReviewFields>(
    emptyFinalReview,
    useCallback(() => getFinalReview(goal.id), [goal.id]),
    useCallback((changes: Partial<FinalReviewFields>) => saveFinalReview(goal.id, changes).then(() => { if ('reached' in changes) onGoalChange() }), [goal.id, onGoalChange]),
  )
  if (status === 'unreadable') return <Page title="Son değerlendirme"><Unreadable retry={retry} /></Page>
  if (!value) return null

  // The same goal again, with everything filled in but what to do when it gets hard.
  const again = async (sure?: boolean) => {
    setAsking(null)
    const draft = await getSetupDraft().catch(() => null)
    // Begun before and left half way: carry on with it.
    if (draft && draft.wish === goal.wish) return onNewGoal()
    if (!sure && draft?.wish.trim()) return setAsking('again')
    const today = journalDay(), free = goalEnd(goal.startDate)
    clearDraft(SETUP_STEP)
    clearDraft(FIRST_STEP)
    const { identity, wish, outcome, obstacle } = goal
    await saveSetupDraft({
      identity, wish, outcome, obstacle, plan: { ifText: goal.plan.ifText, thenText: '' }, startDate: free > today ? free : today,
    }).catch(() => {})
    onNewGoal()
  }
  const fresh = async (sure?: boolean) => {
    setAsking(null)
    const draft = await getSetupDraft().catch(() => null)
    // "The same wish" was chosen first; a new goal begins on an empty page.
    if (draft && draft.wish === goal.wish) {
      if (!sure && draft.plan.thenText.trim()) return setAsking('fresh')
      clearDraft(FIRST_STEP)
      await saveSetupDraft({ ...draft, wish: '', outcome: '', obstacle: '', plan: { ifText: '', thenText: '' } }).catch(() => {})
    }
    onNewGoal()
  }
  const reached = value.reached ?? null
  const [first, ...rest] = finalQuestions

  return (
    <Page title="Son değerlendirme">
      <Card>
        <p className="text-soft">Başlarken şunu diledin</p>
        <p className="mt-1 mb-5 font-serif text-2xl leading-snug break-words">{goal.wish}</p>
        <Choice
          stacked label="Dileğin ne oldu?" value={reached} onChange={(r) => change({ reached: r })}
          options={(['yes', 'partly', 'no'] as const).map((r) => ({ value: r, label: reachedNames[r] }))}
        />
        {reached && <p className="mt-4 animate-rise">{replies[reached]}</p>}
      </Card>
      <Field label={first[1]} lines={2} value={value[first[0]]} onChange={(text) => change({ [first[0]]: text })} />
      <Fold label="Biraz daha yaz" open={rest.some(([key]) => !!value[key].trim())}>
          {rest.map(([key, label]) => (
            <Field key={key} label={label} lines={2} value={value[key]} onChange={(text) => change({ [key]: text })} />
          ))}
      </Fold>
      <SaveStatus status={status} retry={retry} />
      <Card tone="wash">
        <h2 className="font-serif text-2xl">Sırada ne var?</h2>
        <p className="mt-1 mb-4">Bu hedefin ve kanıtların arşivde kalır.</p>
        {reached === 'partly' || reached === 'no' ? (
          <>
            <Button wide onClick={() => void again()}>Aynı dilekle 28 gün daha</Button>
            <p className="mt-2 text-center"><Button kind="quiet" onClick={() => void fresh()}>Yeni hedef belirle</Button></p>
          </>
        ) : <Button wide onClick={() => void fresh()}>Yeni hedef belirle</Button>}
      </Card>
      <p className="text-center"><Button kind="quiet" onClick={() => open('story', goal.id)}>Bu hedefin hikâyesini izle</Button></p>
      {asking === 'fresh' && (
        <Confirm title="Boş bir sayfayla başlansın mı?" confirmLabel="Yeni hedefe başla" cancelLabel="Vazgeç" onCancel={() => setAsking(null)} onConfirm={() => void fresh(true)}>
          Aynı dilekle devam etmek için yazmaya başladığın plan silinir.
        </Confirm>
      )}
      {asking === 'again' && (
        <Confirm title="Yarım kalan hedef silinsin mi?" confirmLabel="Aynı dilekle devam et" cancelLabel="Vazgeç" onCancel={() => setAsking(null)} onConfirm={() => void again(true)}>
          Yeni hedef sayfasında yazmaya başladığın bir metin var. Aynı dilekle devam edersen onun yerine geçer.
        </Confirm>
      )}
    </Page>
  )
}
