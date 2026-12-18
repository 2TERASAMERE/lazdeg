'use client'

import { useEffect } from 'react'

/**
 * Garde l'écran allumé tant que l'app est visible (Wake Lock API).
 * Le navigateur libère le verrou quand l'app passe en arrière-plan : on le redemande au retour.
 * Si l'API n'existe pas (vieux iOS, économie d'énergie), on ne fait rien.
 */
export function useWakeLock(enabled = true) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false

    const acquire = async () => {
      if (cancelled || lock || document.visibilityState !== 'visible') return
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void sentinel.release()
          return
        }
        lock = sentinel
        sentinel.addEventListener('release', () => {
          if (lock === sentinel) lock = null
        })
      } catch {
        // Refusé (économie d'énergie, etc.) : on réessaiera au prochain retour ou au prochain toucher.
      }
    }

    void acquire()
    document.addEventListener('visibilitychange', acquire)
    document.addEventListener('pointerdown', acquire, { passive: true })
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', acquire)
      document.removeEventListener('pointerdown', acquire)
      void lock?.release()
      lock = null
    }
  }, [enabled])
}
