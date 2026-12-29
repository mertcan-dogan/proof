import { Component, useState, type ReactNode } from 'react'
import { backUpNow } from '../lib/share'
import { Button } from './ui'

/** If a page breaks, says so, and keeps the way to a backup and to a repaired version open. */
export class Safety extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  override render() {
    return this.state.broken ? <Broken /> : this.props.children
  }
}

function Broken() {
  const [note, setNote] = useState('')
  const save = () => backUpNow().then(
    (saved) => setNote(saved ? 'Yedeğin hazır.' : 'Vazgeçtin, bir şey kaydedilmedi.'),
    () => setNote('Yedek hazırlanamadı. Proof’u yeniden açıp tekrar dene.'),
  )
  return (
    <main className="mx-auto max-w-xl space-y-6 px-5 pt-[max(3rem,env(safe-area-inset-top))]">
      <h1 className="font-serif text-4xl leading-tight">Bu sayfa açılamadı</h1>
      <p className="text-soft">Bu, Proof’un bir hatası. Yazdıkların bu cihazda duruyor.</p>
      <Button wide onClick={() => window.location.reload()}>Proof’u yeniden aç</Button>
      <p className="text-center"><Button kind="quiet" onClick={() => void save()}>Yedeğimi kaydet</Button></p>
      {note && <p role="status" className="rounded-lg bg-wash p-4">{note}</p>}
    </main>
  )
}
