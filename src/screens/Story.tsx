import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Unreadable } from '../components/DayFields'
import { Immersive } from '../components/Immersive'
import { Plant } from '../components/Plant'
import { Stamp } from '../components/Stamp'
import { Button } from '../components/ui'
import { formatDay } from '../lib/dates'
import { stages, tally } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { storyOf } from '../lib/story'
import type { Goal } from '../lib/types'
import { useEntries } from '../lib/useEntries'
import { useToday } from '../lib/useToday'
import { finalQuestions } from './Final'

const one = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

/** The 28 days told back one picture at a time. */
export function StoryPage({ goals, id }: { goals: Goal[]; id?: string }) {
  const store = useStore()
  const { back, swap } = useNav()
  const today = useToday()
  const { entries, failed, load } = useEntries()
  const [at, setAt] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    void window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [at])
  if (failed) return <Unreadable retry={load} />
  const goal = goals.find((g) => g.id === id)
  if (!entries || !goal) return null
  const s = storyOf(goal, entries, store.all, today)

  const looked = finalQuestions.map(([key, label]) => [label, goal.finalReview?.[key].trim() ?? ''] as const).filter(([, text]) => text)

  const slides: { title: string; body: ReactNode }[] = [
    {
      title: s.over ? 'Bu hedefin hikâyesi' : 'Hikâyen şimdiye kadar',
      body: (
        <>
          <p className="text-soft">{formatDay(s.first)} günü şunu diledin</p>
          <p className="mt-2 font-serif text-3xl leading-snug break-words">{goal.wish}</p>
          <p className="mt-8 text-soft">Ve şunu seçtin</p>
          <p className="mt-2 font-serif text-3xl leading-snug break-words text-pen">Ben her gün {goal.identity} biriyim.</p>
        </>
      ),
    },
    ...(s.stamps.length ? [{
      title: `${s.stamps.length} gün adım attın`,
      body: (
        <>
          <ul aria-hidden className="grid grid-cols-7 gap-1">{s.stamps.map((e, i) => <li key={e.date} className="animate-press" style={{ animationDelay: `${i * 45}ms` }}><Stamp number={i} className="w-full" /></li>)}</ul>
          {s.returns > 0 && <p className="mt-6 font-serif text-xl">Ara verdikten sonra {s.returns} kez geri döndün. Dönebilmek başlı başına bir beceri.</p>}
        </>
      ),
    }] : []),
    ...(s.habits.length ? [{
      title: 'Bahçende neler büyüdü',
      body: (
        <ul className="space-y-6">
          {s.habits.slice(0, 3).map(({ habit, times: n, before, now }) => (
            <li key={habit.id} className="flex items-center gap-5">
              <Plant kind={habit.plant} stage={now} close className="paper-colours size-24 shrink-0 animate-grow rounded-2xl p-2" />
              <div className="min-w-0">
                <p className="font-serif text-2xl leading-tight break-words">{habit.name}</p>
                <p className="text-soft">{tally(habit, n)}</p>
                <p className="text-leaf-ink">{now > before ? `Önce ${stages[before]!.name.toLocaleLowerCase('tr')}, şimdi ${stages[now]!.name.toLocaleLowerCase('tr')}` : stages[now]!.name}</p>
              </div>
            </li>
          ))}
        </ul>
      ),
    }] : []),
    ...(s.missions.length ? [{
      title: 'Karakterini güçlendirdin',
      body: (
        <div className="space-y-6">
          {s.missions.slice(0, 2).map((m) => (
            <div key={m.trait}>
              <h2 className="font-serif text-2xl text-pen">{m.trait}, {m.texts.length} görev</h2>
              <ul className="mt-2 space-y-2 font-serif text-lg">{m.texts.slice(0, 4).map((t, i) => <li key={i} className="break-words">{t.note || t.text}{t.note && <span className="block font-sans text-sm text-soft">{t.text}</span>}</li>)}</ul>
            </div>
          ))}
        </div>
      ),
    }] : []),
    ...(s.plans + s.thoughts + s.minutes > 0 || s.mood !== null ? [{
      title: s.plans + s.thoughts + s.minutes > 0 ? 'Zihnine de emek verdin' : 'Bu günlerde ruh hâlin',
      body: (
        <dl className="space-y-6">
          {([
            [s.plans, 'kez engele karşı planını uyguladın'], [s.thoughts, 'düşünce tarttın ya da sınadın'], [s.minutes, 'dakika odaklandın'],
          ] as const).filter(([n]) => n > 0).map(([n, label]) => (
            <div key={label} className="flex items-baseline gap-4"><dt className="order-2 text-lg">{label}</dt><dd className="font-serif text-6xl text-pen">{n}</dd></div>
          ))}
          {s.mood !== null && <div className="flex items-baseline gap-4"><dt className="order-2 text-lg">ortalama ruh hâlin, 5 üzerinden</dt><dd className="font-serif text-6xl text-pen">{one.format(s.mood)}</dd></div>}
        </dl>
      ),
    }] : []),
    ...(s.proofs.length ? [{
      title: 'Kendi sözlerinle',
      body: (
        <ul className="space-y-7">
          {s.proofs.toReversed().map((p) => (
            <li key={p.id}><p className="text-soft">{formatDay(p.date)}</p><p className="font-serif text-2xl leading-snug break-words whitespace-pre-wrap">{p.text}</p></li>
          ))}
        </ul>
      ),
    }] : []),
    ...(looked.length ? [{
      title: 'Dönüp baktığında',
      body: (
        <dl className="space-y-7">
          {looked.map(([label, text]) => <div key={label}><dt className="text-soft">{label}</dt><dd className="font-serif text-2xl leading-snug break-words whitespace-pre-wrap">{text}</dd></div>)}
        </dl>
      ),
    }] : []),
    {
      title: s.proofCount ? `${s.proofCount} kanıtın var` : 'Hikâyen yeni başlıyor',
      body: (
        <>
          <p className="font-serif text-4xl leading-tight break-words text-pen">Ben her gün {goal.identity} biriyim.</p>
          <p className="mt-6 text-lg">{s.proofCount ? 'Bu artık yalnızca bir cümle değil. Altında senin yaptıkların var.' : 'İlk kanıtını yazdığında burası dolmaya başlar.'}</p>
        </>
      ),
    },
  ]
  const slide = slides[Math.min(at, slides.length - 1)]!
  const last = at >= slides.length - 1
  const toFinal = s.over && goal.status === 'active' && !goal.finalReview?.reached

  return (
    <Immersive key={at} ink={at}>
      <div role="progressbar" aria-label="Hikâye" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={at + 1} className="flex gap-1.5">
        {slides.map((s, i) => <span key={s.title} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= at ? 'bg-pen' : 'bg-rule'}`} />)}
      </div>
      <div className="flex justify-end"><Button kind="quiet" onClick={back}>Kapat</Button></div>
      <div className="flex flex-1 animate-rise flex-col justify-center py-6">
        <h1 ref={heading} tabIndex={-1} className="mb-8 font-serif text-4xl leading-tight break-words outline-none">{slide.title}</h1>
        {slide.body}
      </div>
      <div className="flex gap-3">
        {at > 0 && <Button kind="quiet" onClick={() => setAt(at - 1)}>Geri</Button>}
        <div className="flex-1"><Button wide onClick={() => (!last ? setAt(at + 1) : toFinal ? swap('final') : back())}>{!last ? 'Sonraki' : toFinal ? 'Dileğin ne oldu?' : 'Bitir'}</Button></div>
      </div>
    </Immersive>
  )
}
