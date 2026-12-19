import { getExercise } from './data'
import { parseNumber } from './format'
import type { SessionLog } from './types'

export interface SetRecord {
  weight: number
  reps: number
  /** Date locale AAAA-MM-JJ. */
  date: string
}

export interface OneRepMaxRecord extends SetRecord {
  /** 1RM estimé (kg). */
  value: number
}

export interface ExerciseStats {
  /** Série la plus lourde (à égalité : le plus de reps, puis la plus ancienne). */
  heaviest: SetRecord
  oneRepMax: OneRepMaxRecord
  /** Meilleur poids pour chaque nombre de reps exact, du plus petit au plus grand nombre de reps. */
  repMax: SetRecord[]
  /** Meilleure série de chaque séance, dans l'ordre chronologique. */
  perSession: SetRecord[]
}

/** Formule d'Epley. Peu fiable au-delà de ~12 reps. */
export function estimateOneRepMax(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30)
}

const isBetter = (a: SetRecord, b: SetRecord | undefined) =>
  !b || a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps)

/** Séries validées d'un exercice avec poids et reps > 0. */
function validSets(session: SessionLog, exerciseId: string): SetRecord[] {
  const log = session.exercises[exerciseId]
  if (!log) return []
  return log.sets
    .filter((s) => s.done)
    .map((s) => ({
      weight: parseNumber(s.weight),
      reps: Math.round(parseNumber(s.reps)),
      date: session.date,
    }))
    .filter((s) => s.weight > 0 && s.reps > 0)
}

/** Exercices de musculation ayant au moins une série exploitable, triés par nom. */
export function exercisesWithRecords(
  sessions: Record<string, SessionLog>,
): { id: string; name: string }[] {
  const ids = new Set<string>()
  for (const session of Object.values(sessions)) {
    for (const id of Object.keys(session.exercises)) {
      if (ids.has(id) || getExercise(id)?.kind !== 'strength') continue
      if (validSets(session, id).length > 0) ids.add(id)
    }
  }
  return [...ids]
    .map((id) => ({ id, name: getExercise(id)?.name ?? id }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

export function buildExerciseStats(
  sessions: Record<string, SessionLog>,
  exerciseId: string,
): ExerciseStats | null {
  const ordered = Object.values(sessions).sort(
    (a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt,
  )

  let heaviest: SetRecord | undefined
  let oneRepMax: OneRepMaxRecord | undefined
  const repMax = new Map<number, SetRecord>()
  const perSession: SetRecord[] = []

  for (const session of ordered) {
    let top: SetRecord | undefined
    for (const set of validSets(session, exerciseId)) {
      if (isBetter(set, heaviest)) heaviest = set
      if (isBetter(set, repMax.get(set.reps))) repMax.set(set.reps, set)
      if (isBetter(set, top)) top = set
      const value = estimateOneRepMax(set.weight, set.reps)
      if (!oneRepMax || value > oneRepMax.value) oneRepMax = { ...set, value }
    }
    if (top) perSession.push(top)
  }

  if (!heaviest || !oneRepMax) return null
  return {
    heaviest,
    oneRepMax,
    repMax: [...repMax.values()].sort((a, b) => a.reps - b.reps),
    perSession,
  }
}

/** `other` a eu lieu avant `session` (même jour : départ plus tôt). */
const isEarlier = (other: SessionLog, session: SessionLog) =>
  other.id !== session.id &&
  (other.date < session.date || (other.date === session.date && other.startedAt < session.startedAt))

/**
 * Index de la série de `session` qui bat le meilleur résultat des séances antérieures (même exercice), ou -1.
 * Une seule série par exercice : la meilleure de la séance. Pas de record tant qu'il n'y a pas d'historique.
 */
export function findRecordSetIndex(
  sessions: Record<string, SessionLog>,
  session: SessionLog,
  exerciseId: string,
): number {
  const log = session.exercises[exerciseId]
  if (!log) return -1

  let previous: SetRecord | undefined
  for (const other of Object.values(sessions)) {
    if (!isEarlier(other, session)) continue
    for (const set of validSets(other, exerciseId)) {
      if (isBetter(set, previous)) previous = set
    }
  }
  if (!previous) return -1

  let best: SetRecord | undefined
  let bestIndex = -1
  for (let i = 0; i < log.sets.length; i++) {
    const s = log.sets[i]
    if (!s.done) continue
    const candidate: SetRecord = {
      weight: parseNumber(s.weight),
      reps: Math.round(parseNumber(s.reps)),
      date: session.date,
    }
    if (candidate.weight <= 0 || candidate.reps <= 0) continue
    if (isBetter(candidate, best)) {
      best = candidate
      bestIndex = i
    }
  }
  return best && isBetter(best, previous) ? bestIndex : -1
}
