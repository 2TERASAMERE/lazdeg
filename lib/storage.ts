import { COACH_NAME, NEW_USER_NAME, STORAGE_KEY, USER_NAME } from './config'
import { DEFAULT_ASSIGNMENTS, DEFAULT_EXERCISES } from './data'
import type { AppState, Exercise, Profile, Program } from './types'

/**
 * Sauvegarde locale (localStorage). C'est la copie de travail de l'app : elle fonctionne hors connexion.
 * La synchronisation avec le cloud (lib/sync.ts) fusionne ensuite cet état avec celui des autres appareils.
 */

/** Profil d'un nouvel utilisateur. updatedAt = 0 : il perd toujours face à un profil saisi ou migré. */
export function createDefaultProfile(): Profile {
  return { userName: NEW_USER_NAME, coachName: '', updatedAt: 0 }
}

export function createDefaultState(): AppState {
  return {
    version: 1,
    exercises: DEFAULT_EXERCISES.map((e) => ({ ...e })),
    customPrograms: [],
    assignments: [...DEFAULT_ASSIGNMENTS],
    assignmentsUpdatedAt: 0,
    profile: createDefaultProfile(),
    sessions: {},
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function isExercise(v: unknown): v is Exercise {
  return isObject(v) && typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.settings)
}

function isProgram(v: unknown): v is Program {
  return isObject(v) && typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.items)
}

/** Valide un objet inconnu (sauvegarde locale, cloud ou fichier importé) et complète les champs manquants. */
export function normalizeState(input: unknown): AppState | null {
  if (!isObject(input) || input.version !== 1) return null
  const base = createDefaultState()

  const exercises = (Array.isArray(input.exercises) ? input.exercises.filter(isExercise) : []).map((e) => ({
    ...e,
    updatedAt: e.updatedAt ?? 0,
  }))
  // Exercices d'origine ajoutés plus tard dans le code : on les complète s'ils sont inconnus.
  const known = new Set(exercises.map((e) => e.id))
  for (const d of DEFAULT_EXERCISES) if (!known.has(d.id)) exercises.push({ ...d })

  const customPrograms = (
    Array.isArray(input.customPrograms) ? input.customPrograms.filter(isProgram) : []
  ).map((p) => ({ ...p, updatedAt: p.updatedAt ?? 0 }))

  const assignments =
    Array.isArray(input.assignments) && input.assignments.length === 7
      ? (input.assignments as (string | null)[])
      : base.assignments
  // Ancienne sauvegarde sans date : si le planning a été changé, on le considère comme récent.
  const assignmentsUpdatedAt =
    typeof input.assignmentsUpdatedAt === 'number'
      ? input.assignmentsUpdatedAt
      : JSON.stringify(assignments) === JSON.stringify(base.assignments)
        ? 0
        : Date.now()

  // Ancienne sauvegarde sans profil : on garde le prénom et le coach d'origine.
  // updatedAt = 1 (constant) : gagne face à un profil par défaut (0) d'un autre appareil, sans bruit de synchro.
  const rawProfile = isObject(input.profile) ? input.profile : null
  const profile: Profile = rawProfile
    ? {
        userName: text(rawProfile.userName) || base.profile.userName,
        coachName: text(rawProfile.coachName),
        updatedAt: typeof rawProfile.updatedAt === 'number' ? rawProfile.updatedAt : 0,
      }
    : { userName: USER_NAME, coachName: COACH_NAME, updatedAt: 1 }

  const sessions = isObject(input.sessions) ? (input.sessions as AppState['sessions']) : base.sessions

  return { version: 1, exercises, customPrograms, assignments, assignmentsUpdatedAt, profile, sessions }
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createDefaultState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultState()
    return normalizeState(JSON.parse(raw)) ?? createDefaultState()
  } catch {
    return createDefaultState()
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Stockage plein ou bloqué (navigation privée) : l'app continue sans sauvegarde.
  }
}

/** Texte JSON de la sauvegarde, pour l'export. */
export function exportState(state: AppState): string {
  return JSON.stringify(state, null, 2)
}

/** Lit un fichier de sauvegarde. Renvoie null s'il est invalide. */
export function parseImportedState(text: string): AppState | null {
  try {
    return normalizeState(JSON.parse(text))
  } catch {
    return null
  }
}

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
