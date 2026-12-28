import { useEffect, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { Button } from './ui'

/** Offers a new version when one has downloaded. Never reloads by itself. */
export function UpdateNote() {
  const [ready, setReady] = useState(false)
  const update = useRef<(() => Promise<void>) | null>(null)

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined
    update.current = registerSW({
      onNeedRefresh: () => setReady(true),
      onRegisteredSW: (_url, r) => { registration = r },
    })
    // Installed apps can stay open for days, so look again on each return.
    const look = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])

  if (!ready) return null
  return (
    <div role="status" className="mx-auto max-w-xl px-6 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="rounded-lg bg-wash p-4">
        <p>Proof’un yeni bir sürümü hazır. Yazdıkların olduğu gibi kalır.</p>
        <Button kind="quiet" onClick={() => void update.current?.()}>Şimdi güncelle</Button>
      </div>
    </div>
  )
}
