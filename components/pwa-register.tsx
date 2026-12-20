'use client'

import { useEffect } from 'react'

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Enregistre le service worker (production uniquement) et lui confie les fichiers déjà chargés. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return

    const register = async () => {
      try {
        await navigator.serviceWorker.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` })
        const registration = await navigator.serviceWorker.ready
        const urls = performance
          .getEntriesByType('resource')
          .map((entry) => entry.name)
          .filter((name) => name.startsWith(window.location.origin))
        registration.active?.postMessage({ type: 'CACHE_URLS', urls: [window.location.href, ...urls] })
      } catch {
        // Pas de service worker : l'app reste un site normal.
      }
    }

    if (document.readyState === 'complete') void register()
    else window.addEventListener('load', register, { once: true })
    return () => window.removeEventListener('load', register)
  }, [])

  return null
}
