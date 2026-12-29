import { useState } from 'react'
import { runShortcut } from '../lib/watch'
import { useRan, useWatch, type Fetched } from '../lib/useWatch'
import { Button, Field } from './ui'

const said = (f: Fetched) =>
  f === 'other' ? 'Panodaki metin kısayoldan gelmemiş. Kısayolu çalıştırıp yeniden dene.'
  : f === 'empty' ? 'Kısayol çalıştı ama içinden sayı çıkmadı.'
  : [
      f.days > 0 && `${f.days} günün bilgisi alındı.`,
      f.sleepUnclear && 'Uykunun günü belli olmadığı için o eklenmedi.',
      f.skipped.length > 0 && `Okunamayan: ${f.skipped.join(', ')}. Kısayolda bu sayının değeri ve günü aynı aramadan gelmeli.`,
    ].filter(Boolean).join(' ')

/** Two taps: run the shortcut, then bring in what it copied. */
export function WatchFetch({ quiet, onUnclear }: { quiet?: boolean; onUnclear?: (unclear: boolean) => void }) {
  const { take } = useWatch()
  const [ran, setRan] = useRan()
  const [byHand, setByHand] = useState(false)
  const [text, setText] = useState('')
  const [result, setResult] = useState<Fetched | null>(null)
  const done = (t: string) => {
    const f = take(t)
    setResult(f)
    if (typeof f === 'object') { setRan(false); setByHand(false); setText(''); onUnclear?.(f.sleepUnclear) }
  }
  const paste = () => {
    try { navigator.clipboard.readText().then((t) => (t.trim() ? done(t) : setByHand(true)), () => setByHand(true)) } catch { setByHand(true) }
  }
  const run = (
    <a href={runShortcut} onClick={() => { setRan(true); setResult(null) }} className={quiet || ran ? 'inline-flex min-h-12 items-center rounded-xl font-medium text-pen underline decoration-1 underline-offset-4' : 'flex min-h-12 w-full items-center justify-center rounded-xl bg-pen px-5 font-medium text-on-pen'}>
      {ran ? 'Yeniden çalıştır' : 'Saatimden getir'}
    </a>
  )
  return (
    <div>
      {ran ? (
        <>
          <Button wide onClick={paste}>Geleni yapıştır</Button>
          <div className="mt-1 flex justify-between gap-4">{run}<button type="button" onClick={() => { setRan(false); setByHand(false) }} className="min-h-12 text-soft">Vazgeç</button></div>
        </>
      ) : <div className="flex flex-wrap items-center justify-between gap-x-6">{run}{!quiet && <Button kind="quiet" onClick={paste}>Geleni yapıştır</Button>}</div>}
      {byHand && (
        <div className="mt-3">
          <Field label="Buraya basılı tut ve yapıştır" lines={3} value={text} onChange={setText} />
          <Button kind="quiet" disabled={!text.trim()} onClick={() => done(text)}>Ekle</Button>
        </div>
      )}
      {result && <p role="status" className="mt-1 text-soft">{said(result)}</p>}
    </div>
  )
}
