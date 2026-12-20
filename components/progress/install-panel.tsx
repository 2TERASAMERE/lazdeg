'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Smartphone } from 'lucide-react'

/** Aide à l'installation sur l'écran d'accueil (iPhone et Android). */
export function InstallPanel() {
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    setInstalled(standalone)
  }, [])

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Installer l’app</h2>
          <p>Une icône sur l’écran d’accueil, en plein écran.</p>
        </div>
        {installed ? <CheckCircle2 size={20} /> : <Smartphone size={20} />}
      </div>

      {installed ? (
        <p className="data-note">App installée : tu l’utilises en plein écran.</p>
      ) : (
        <>
          <p className="data-note" style={{ marginBottom: 8 }}>
            <strong>iPhone (Safari)</strong>
          </p>
          <ul className="settings-list">
            <li>Touche Partager (carré avec une flèche).</li>
            <li>Choisis « Sur l’écran d’accueil ».</li>
            <li>Touche Ajouter, puis ouvre l’app depuis l’icône.</li>
          </ul>
          <p className="data-note" style={{ margin: '14px 0 8px' }}>
            <strong>Android (Chrome)</strong>
          </p>
          <ul className="settings-list">
            <li>Touche le menu ⋮.</li>
            <li>Choisis « Installer l’application ».</li>
          </ul>
          <p className="data-note">
            ⚠️ L’app installée a ses propres données, séparées de Safari. Avant d’installer, exporte ta
            sauvegarde (ou connecte-toi à la synchro), puis restaure-la dans l’app installée.
          </p>
        </>
      )}
    </div>
  )
}
