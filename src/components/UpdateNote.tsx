import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'

/** If the phone never confirms the switch, reload anyway after this long. */
const GIVE_UP_WAITING = 4000
/** A download that failed is tried again after this long, then after twice as long, and so on. */
const TRY_AGAIN = 15_000

/**
 * Sets up offline use, and offers a new version when one has downloaded.
 * Never reloads by itself.
 */
export function UpdateNote() {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const registration = useRef<ServiceWorkerRegistration | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let live = true

    let again = 0
    let failures = 0

    const check = () => {
      const r = registration.current
      // With nothing active yet, this is the first install, not an update.
      if (live && r?.waiting && r.active) setReady(true)
    }
    const look = () => {
      clearTimeout(again)
      check()
      if (document.visibilityState === 'visible') registration.current?.update().then(check, retry)
    }
    // A moment without a connection should not hide a new version until the next visit.
    const retry = () => {
      if (!live || failures > 5) return
      clearTimeout(again)
      again = window.setTimeout(look, TRY_AGAIN * 2 ** failures++)
    }
    const follow = () => {
      const coming = registration.current?.installing
      coming?.addEventListener('statechange', () => {
        check()
        if (coming.state === 'redundant' && !registration.current?.waiting) retry()
      })
    }
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(
      (r) => {
        registration.current = r
        if (!live) return
        check()
        follow()
        r.addEventListener('updatefound', follow)
      },
      () => {},
    )

    // Installed apps can stay open for days, so look again on each return.
    const onReturn = () => {
      failures = 0
      look()
    }
    document.addEventListener('visibilitychange', onReturn)
    window.addEventListener('online', onReturn)
    return () => {
      live = false
      clearTimeout(again)
      document.removeEventListener('visibilitychange', onReturn)
      window.removeEventListener('online', onReturn)
    }
  }, [])

  const update = () => {
    setBusy(true)
    let reloading = false
    const reload = () => {
      if (reloading) return
      reloading = true
      window.location.reload()
    }
    const next = registration.current?.waiting
    if (!next) return reload()
    // Watch the new version itself. The browser's "controller changed" signal
    // never comes in the first session after installing.
    next.addEventListener('statechange', () => {
      if (next.state === 'activated' || next.state === 'redundant') reload()
    })
    setTimeout(reload, GIVE_UP_WAITING)
    next.postMessage({ type: 'SKIP_WAITING' })
  }

  if (!ready) return null
  return (
    <div role="status" className="mx-auto max-w-xl px-5 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="rounded-2xl bg-wash p-4">
        <p className="mb-3">Proof’un yeni bir sürümü hazır. Yazdıkların olduğu gibi kalır.</p>
        <Button wide disabled={busy} onClick={update}>{busy ? 'Güncelleniyor…' : 'Şimdi güncelle'}</Button>
      </div>
    </div>
  )
}
