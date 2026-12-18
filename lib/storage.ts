// ── Rappel de sauvegarde (par appareil, hors AppState : non synchronisé) ──
const LAST_EXPORT_KEY = 'fittracker:last-export'
const SNOOZE_KEY = 'fittracker:export-snooze'
const DAY_MS = 86_400_000

function readNumber(key: string): number | null {
  try {
    const n = Number(window.localStorage.getItem(key))
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

function writeNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // Stockage bloqué : le rappel s'affichera simplement à nouveau.
  }
}

/** Date (ms) du dernier export de sauvegarde sur cet appareil, ou null. */
export const getLastExportAt = (): number | null => readNumber(LAST_EXPORT_KEY)

export const markExported = (): void => writeNumber(LAST_EXPORT_KEY, Date.now())

/** Le rappel reste masqué jusqu'à cette date (ms). 0 = pas de report. */
export const getSnoozeUntil = (): number => readNumber(SNOOZE_KEY) ?? 0

export function snoozeExportReminder(days: number): void {
  writeNumber(SNOOZE_KEY, Date.now() + days * DAY_MS)
}

/** Demande au navigateur de ne pas effacer les données du site. Sans effet s'il refuse ou ne sait pas faire. */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) return
    if (await navigator.storage.persisted?.()) return
    await navigator.storage.persist()
  } catch {
    // Non supporté : l'export reste la protection.
  }
}
