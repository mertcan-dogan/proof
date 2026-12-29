import { useNav } from '../lib/nav'
import type { Entry, Goal } from '../lib/types'
import { Stamp, onInk } from './Stamp'
import { Button } from './ui'

/** The end of the 28 days: what was gathered, then a way to look back and on. */
export function FinishCard({ goal, stamps, lastDay, written, onFinalReview }: { goal: Goal; stamps: Entry[]; lastDay: boolean; /** The last day has been closed too. */ written: boolean; onFinalReview: () => void }) {
  const { open } = useNav()
  const story = stamps.length >= 3
  return (
    <section className="rounded-2xl p-6 text-center shadow-card" style={onInk(Math.max(0, Math.floor((stamps.length - 1) / 7)))}>
      {story && (
        <ul aria-hidden className="mx-auto mb-4 flex max-w-72 flex-wrap justify-center gap-1">
          {stamps.map((e, i) => (
            <li key={e.date} className="size-8 animate-grow" style={{ animationDelay: `${i * 45}ms` }}><Stamp number={i} className="size-full" /></li>
          ))}
        </ul>
      )}
      <h2 className="font-serif text-3xl leading-tight">{lastDay ? 'Bugün 28 gününün son günü' : '28 günün tamam'}</h2>
      <p className="mt-2 mb-4 text-soft">
        {story ? `Bu yolda ${stamps.length} gün adım attın. ` : ''}
        {lastDay ? written ? 'Son günü de yazdın. Şimdi dönüp bakabilirsin.' : 'Bugünü de yazabilir, sonra dönüp bakabilirsin.' : 'Hazır olduğunda yeni bir hedefe başlayabilirsin.'}
      </p>
      {story && <Button wide onClick={() => open('story', goal.id)}>Hikâyeni izle</Button>}
      <Button kind="quiet" onClick={onFinalReview}>Son değerlendirmeyi aç</Button>
    </section>
  )
}
