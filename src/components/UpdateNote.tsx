import { useEffect, useRef, useState } from 'react'
import { Button } from './ui'

/** If the phone never confirms the switch, reload anyway after this long. */
const GIVE_UP_WAITING = 4000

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

    const watch = (r: ServiceWorkerRegistration) => {
      // With nothing active yet, this is the first install, not an update.
      const check = () => { if (live && r.waiting && r.active) setReady(true) }
      check()
      const follow = () => r.installing?.addEventListener('statechange', check)
      follow()
      r.addEventListener('updatefound', follow)
    }
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(
      (r) => {
        registration.current = r
        if (live) watch(r)
      },
      () => {},
    )

    // Installed apps can stay open for days, so look again on each return.
    const look = () => {
      if (document.visibilityState === 'visible') registration.current?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', look)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', look)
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
