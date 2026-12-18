import { exportState, markExported } from './storage'
import type { AppState } from './types'

/** Télécharge la sauvegarde JSON et note la date d'export (pour le bandeau de rappel). */
export function downloadBackup(state: AppState, todayIso: string): void {
  const blob = new Blob([exportState(state)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `fittracker-sauvegarde-${todayIso}.json`
  link.click()
  URL.revokeObjectURL(url)
  markExported()
}
