import { useEffect, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

/**
 * Registers the service worker, which makes the app work offline. A new version reloads
 * the page, so it is applied only while `canUpdate` is true.
 */
export function useAppUpdate(canUpdate: boolean) {
  const [isUpdateReady, setIsUpdateReady] = useState(false)
  const [isReloadNeeded, setIsReloadNeeded] = useState(false)
  const applyUpdate = useRef<() => Promise<void>>(undefined)

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined

    applyUpdate.current = registerSW({
      onNeedRefresh: () => setIsUpdateReady(true),
      // The update can also have been applied by another tab.
      onNeedReload: () => setIsReloadNeeded(true),
      onRegisteredSW: (_, newRegistration) => (registration = newRegistration),
    })

    // An installed app can stay open for days, but browsers look for updates only on page loads.
    function checkForUpdate() {
      // Fails without a connection; the next check follows when the app is opened again.
      if (document.visibilityState === 'visible') registration?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', checkForUpdate)
    return () => document.removeEventListener('visibilitychange', checkForUpdate)
  }, [])

  useEffect(() => {
    if (isUpdateReady && canUpdate) void applyUpdate.current?.()
  }, [isUpdateReady, canUpdate])

  useEffect(() => {
    if (isReloadNeeded && canUpdate) location.reload()
  }, [isReloadNeeded, canUpdate])
}
